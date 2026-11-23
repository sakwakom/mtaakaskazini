/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'
import { verifyDualJoinToken } from '@/lib/dataEngine/dualJoin'

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Sign in first to join this match.', 401)

  const { id } = await context.params
  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: parseId(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)
  if (am.collectionMode !== 'dual-agent') {
    return jsonError('This match is not configured for dual-agent collection.', 400)
  }

  const body = await req.json().catch(() => null)
  const token = String(body?.token ?? '').trim()
  const verified = verifyDualJoinToken(token, am.id)
  if (!verified) return jsonError('Invalid or expired dual-agent join link.', 403)

  const field = verified.side === 'home' ? 'homeAgent' : 'awayAgent'
  const existing = idOf(am[field])
  if (existing && String(existing) !== String(user.id) && !isEditorOrAdmin(user)) {
    return jsonError(`The ${verified.side} collector slot is already claimed.`, 409)
  }

  if (!isAgent(user)) {
    const curRoles: string[] = Array.isArray(user.roles) ? user.roles : [user.role || 'reader']
    const nextRoles = Array.from(new Set([...curRoles, 'team-agent']))
    await payload.update({
      collection: 'users',
      id: user.id,
      data: { roles: nextRoles } as any,
      overrideAccess: true,
    })
  }

  await payload.update({
    collection: 'agent-matches',
    id: am.id,
    data: { [field]: user.id } as any,
    overrideAccess: true,
  })

  return NextResponse.json({ joined: true, side: verified.side, matchId: am.id })
}
