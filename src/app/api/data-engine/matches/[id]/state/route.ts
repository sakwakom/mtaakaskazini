/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'
import { recompileAndSyncAgentMatch } from '@/lib/dataEngine/promote'

function canAccessMatch(user: any, am: any): boolean {
  if (isEditorOrAdmin(user)) return true
  const uid = String(user.id)
  return (
    String(idOf(am.createdBy)) === uid ||
    String(idOf(am.homeAgent)) === uid ||
    String(idOf(am.awayAgent)) === uid
  )
}

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const { id } = await context.params
  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: parseId(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)
  if (!canAccessMatch(user, am)) return jsonError('Not assigned to this match.', 403)

  const ledger = await payload.find({
    collection: 'match-event-ledger',
    where: { agentMatch: { equals: am.id } },
    sort: 'minute',
    limit: 5000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const pendingPrompts = (ledger.docs as any[]).filter(
    (r) => r.ledgerStatus === 'pending_outcome',
  )

  return NextResponse.json({
    match: am,
    ledger: ledger.docs,
    pendingPrompts,
  })
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const { id } = await context.params
  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: parseId(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)
  if (!canAccessMatch(user, am)) return jsonError('Not assigned to this match.', 403)

  const body = await req.json().catch(() => null)
  if (!body) return jsonError('Invalid JSON body.')

  const updateData: Record<string, any> = {}
  if (['scheduled', 'live', 'halftime', 'finished', 'cancelled'].includes(body.status)) {
    updateData.status = body.status
  }
  if (typeof body.currentMinute === 'number' && body.currentMinute >= 0 && body.currentMinute <= 150) {
    updateData.currentMinute = body.currentMinute
  }
  if (Array.isArray(body.homeRoster)) updateData.homeRoster = body.homeRoster
  if (Array.isArray(body.awayRoster)) updateData.awayRoster = body.awayRoster
  if (body.approvalStatus === 'pending_review' || body.approvalStatus === 'draft') {
    updateData.approvalStatus = body.approvalStatus
  }

  const updated = await payload.update({
    collection: 'agent-matches',
    id: am.id,
    data: updateData as any,
    overrideAccess: true,
  })

  if (am.liveSyncApproved && idOf(am.globalMatch)) {
    await recompileAndSyncAgentMatch(payload, am.id)
  }

  return NextResponse.json({ match: updated })
}