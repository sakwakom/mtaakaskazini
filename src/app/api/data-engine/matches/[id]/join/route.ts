/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'
import { verifyDualJoinToken } from '@/lib/dataEngine/dualJoin'
import { runInAtomicTransaction } from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId()
  try {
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
    if (am.status === 'finished' || am.status === 'cancelled') {
      return jsonError(`Cannot join a ${am.status} match.`, 409)
    }

    const body = await req.json().catch(() => null)
    const token = String(body?.token ?? '').trim()
    const verified = verifyDualJoinToken(token, am.id)
    if (!verified) return jsonError('Invalid or expired dual-agent join link.', 403)

    const field = verified.side === 'home' ? 'homeAgent' : 'awayAgent'
    const col = verified.side === 'home' ? 'home_agent_id' : 'away_agent_id'
    const existing = idOf(am[field])
    if (existing && String(existing) !== String(user.id) && !isEditorOrAdmin(user)) {
      return jsonError(`The ${verified.side} collector slot is already claimed.`, 409)
    }

    const res = await runInAtomicTransaction(payload, async ({ transactionID }) => {
      const db: any = (payload as any)?.db
      const txSession = transactionID && db?.sessions ? db.sessions[transactionID] : null
      const queryable =
        txSession && typeof txSession.query === 'function'
          ? txSession
          : db?.pool && typeof db.pool.query === 'function'
            ? db.pool
            : null
      const reqOpts = transactionID ? { req: { transactionID } as any } : {}

      if (queryable && !isEditorOrAdmin(user)) {
        const claim = await queryable.query(
          `UPDATE "agent_matches" SET "${col}" = $1 WHERE "id" = $2 AND "collection_mode" = 'dual-agent' AND "status" NOT IN ('finished', 'cancelled') AND ("${col}" IS NULL OR "${col}" = $1) RETURNING "id";`,
          [Number(user.id), Number(am.id)],
        )
        if (!claim?.rows?.length) {
          return { conflict: true as const }
        }
      } else {
        await payload.update({
          collection: 'agent-matches',
          id: am.id,
          data: { [field]: user.id } as any,
          overrideAccess: true,
          ...reqOpts,
        })
      }

      if (!isAgent(user)) {
        const curRoles: string[] = Array.isArray(user.roles) ? user.roles : [user.role || 'reader']
        const nextRoles = Array.from(new Set([...curRoles, 'team-agent']))
        await payload.update({
          collection: 'users',
          id: user.id,
          data: { roles: nextRoles } as any,
          overrideAccess: true,
          ...reqOpts,
        })
      }

      return { conflict: false as const }
    })

    if (res.conflict) {
      return jsonError(`The ${verified.side} collector slot is already claimed.`, 409)
    }

    return NextResponse.json({ joined: true, side: verified.side, matchId: am.id })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to join match.'
    logDataEngine('error', 'matches.join_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
