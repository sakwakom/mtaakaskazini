/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Sign in first to accept this invite.', 401)

  const body = await req.json().catch(() => null)
  const token = String(body?.token ?? '').trim()
  if (!token) return jsonError('Invite token is required.')

  const res = await payload.find({
    collection: 'agent-invites',
    where: { token: { equals: token } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const invite: any = res.docs[0]
  if (!invite) return jsonError('Invite not found.', 404)
  if (invite.status !== 'pending') return jsonError(`Invite is ${invite.status}.`, 400)
  if (invite.expiresAt && new Date(invite.expiresAt).getTime() < Date.now()) {
    await payload.update({
      collection: 'agent-invites',
      id: invite.id,
      data: { status: 'expired' } as any,
      overrideAccess: true,
    })
    return jsonError('Invite has expired.', 400)
  }
  if (
    invite.invitedEmail &&
    String(invite.invitedEmail).toLowerCase() !== String(user.email ?? '').toLowerCase()
  ) {
    return jsonError('This invite was issued for a different email address.', 403)
  }

  const currentRoles: string[] = Array.isArray(user.roles) ? user.roles : [user.role || 'reader']
  const nextRoles = Array.from(new Set([...currentRoles, invite.roleToGrant]))

  await payload.update({
    collection: 'users',
    id: user.id,
    data: { roles: nextRoles } as any,
    overrideAccess: true,
  })

  const acId = idOf(invite.agentCompetition)
  if (acId) {
    const ac: any = await payload
      .findByID({ collection: 'agent-competitions', id: acId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (ac) {
      const existing = (Array.isArray(ac.invitedAgents) ? ac.invitedAgents : [])
        .map(idOf)
        .filter(Boolean)
      if (!existing.some((x: any) => String(x) === String(user.id))) {
        await payload.update({
          collection: 'agent-competitions',
          id: ac.id,
          data: { invitedAgents: [...existing, user.id] } as any,
          overrideAccess: true,
        })
      }
    }
  }

  const updated = await payload.update({
    collection: 'agent-invites',
    id: invite.id,
    data: {
      status: 'accepted',
      acceptedBy: user.id,
      acceptedAt: new Date().toISOString(),
    } as any,
    overrideAccess: true,
  })

  return NextResponse.json({ accepted: true, invite: updated, roles: nextRoles })
}