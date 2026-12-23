/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { runInAtomicTransaction } from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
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
    if (invite.status !== 'pending') return jsonError(`Invite is ${invite.status}.`, 409)
    if (invite.expiresAt && new Date(invite.expiresAt).getTime() < Date.now()) {
      await payload.update({
        collection: 'agent-invites',
        id: invite.id,
        data: { status: 'expired' } as any,
        overrideAccess: true,
      })
      return jsonError('Invite has expired.', 400)
    }
    if ((process.env.REQUIRE_INVITE_EMAIL === 'true' || invite.canViewMinors) && !invite.invitedEmail) {
      return jsonError('Invite must specify an invited email address.', 400)
    }
    if (
      invite.invitedEmail &&
      String(invite.invitedEmail).toLowerCase() !== String(user.email ?? '').toLowerCase()
    ) {
      return jsonError('This invite was issued for a different email address.', 403)
    }

    const currentRoles: string[] = Array.isArray(user.roles) ? user.roles : [user.role || 'reader']
    const nextRoles = Array.from(new Set([...currentRoles, invite.roleToGrant]))

    const outcome = await runInAtomicTransaction(payload, async ({ transactionID }) => {
      const db: any = (payload as any)?.db
      const txSession = transactionID && db?.sessions ? db.sessions[transactionID] : null
      const queryable =
        txSession && typeof txSession.query === 'function'
          ? txSession
          : db?.pool && typeof db.pool.query === 'function'
            ? db.pool
            : null
      const reqOpts = transactionID ? { req: { transactionID } as any } : {}

      if (queryable) {
        const claimRes = await queryable.query(
          `UPDATE "agent_invites" SET "status" = 'accepted', "accepted_by_id" = $1, "accepted_at" = NOW() WHERE "id" = $2 AND "status" = 'pending' RETURNING "id";`,
          [Number(user.id), Number(invite.id)],
        )
        if (!claimRes?.rows?.length) {
          return { conflict: true as const }
        }
      } else {
        const latest: any = await payload
          .findByID({ collection: 'agent-invites', id: invite.id, depth: 0, overrideAccess: true, ...reqOpts })
          .catch(() => null)
        if (!latest || latest.status !== 'pending') {
          return { conflict: true as const }
        }
        await payload.update({
          collection: 'agent-invites',
          id: invite.id,
          data: {
            status: 'accepted',
            acceptedBy: user.id,
            acceptedAt: new Date().toISOString(),
          } as any,
          overrideAccess: true,
          ...reqOpts,
        })
      }

      const userUpdate: Record<string, any> = { roles: nextRoles }
      if (invite.canViewMinors) {
        userUpdate.canViewMinors = true
        const inviteTeamId = idOf(invite.team)
        if (inviteTeamId != null) {
          const existingTeams = (Array.isArray(user.authorizedMinorTeams) ? user.authorizedMinorTeams : [])
            .map(idOf)
            .filter(Boolean)
          if (!existingTeams.some((t: any) => String(t) === String(inviteTeamId))) {
            userUpdate.authorizedMinorTeams = [...existingTeams, inviteTeamId]
          }
        }
      }

      await payload.update({
        collection: 'users',
        id: user.id,
        data: userUpdate as any,
        overrideAccess: true,
        ...reqOpts,
      })

      const acId = idOf(invite.agentCompetition)
      if (acId) {
        const ac: any = await payload
          .findByID({
            collection: 'agent-competitions',
            id: acId,
            depth: 0,
            overrideAccess: true,
            ...reqOpts,
          })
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
              ...reqOpts,
            })
          }
        }
      }

      const updated = await payload.findByID({
        collection: 'agent-invites',
        id: invite.id,
        depth: 0,
        overrideAccess: true,
        ...reqOpts,
      })
      return { conflict: false as const, updated }
    })

    if (outcome.conflict) {
      return jsonError('Invite has already been accepted or revoked.', 409)
    }

    return NextResponse.json({
      accepted: true,
      invite: outcome.updated,
      roles: nextRoles,
      canViewMinorsGranted: Boolean(invite.canViewMinors),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to accept invite.'
    logDataEngine('error', 'invites.accept_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}