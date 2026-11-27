/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, idOf, jsonError, parseId } from '@/lib/dataEngine/auth'
import { enqueueOutboxEvent } from '@/lib/dataEngine/ledger'
import { recompileAndSyncAgentMatch } from '@/lib/dataEngine/promote'
import { shouldAutoPublishCompetition } from '@/lib/dataEngine/rbacFbac'
import { publishDataEngineEvent } from '@/lib/dataEngine/resilience'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'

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
  if (!(await canAccessAgentMatch(payload, user, am))) return jsonError('Not assigned to this match.', 403)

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
  if (!(await canAccessAgentMatch(payload, user, am))) return jsonError('Not assigned to this match.', 403)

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
  if (typeof body.filmUrl === 'string') updateData.filmUrl = body.filmUrl.trim()
  if (typeof body.filmFormation === 'string') updateData.filmFormation = body.filmFormation.trim()
  if (typeof body.filmNotes === 'string') updateData.filmNotes = body.filmNotes.trim()
  if (Array.isArray(body.videoSegments)) updateData.videoSegments = body.videoSegments
  if (body.homeAttackDirection1H === 'ltr' || body.homeAttackDirection1H === 'rtl') {
    updateData.homeAttackDirection1H = body.homeAttackDirection1H
  }
  if (['queued', 'tagging', 'in_review', 'live'].includes(body.taggingState)) {
    updateData.taggingState = body.taggingState
  }
  if (['none', 'queued', 'running', 'completed', 'failed'].includes(body.aiJobStatus)) {
    updateData.aiJobStatus = body.aiJobStatus
  }
  if ((isSuperAgent(user) || isEditorOrAdmin(user)) && Array.isArray(body.assignedAgents)) {
    updateData.assignedAgents = body.assignedAgents
  }
  if (body.approvalStatus === 'pending_review' || body.approvalStatus === 'draft') {
    updateData.approvalStatus = body.approvalStatus
    if (body.approvalStatus === 'pending_review' && !updateData.taggingState) {
      updateData.taggingState = 'in_review'
    }
  }

  // Saga Auto-Publish Preset: if competition is preset to always go live, promote automatically on completion/review
  let autoPromoted = false
  const acId = idOf(am.agentCompetition)
  const wantsPublishTrigger =
    updateData.approvalStatus === 'pending_review' ||
    updateData.status === 'finished' ||
    updateData.taggingState === 'in_review'

  if (!am.isSandbox && acId && wantsPublishTrigger) {
    const ac: any = await payload
      .findByID({ collection: 'agent-competitions', id: acId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (shouldAutoPublishCompetition(ac)) {
      updateData.approvalStatus = 'approved'
      updateData.liveSyncApproved = true
      updateData.taggingState = 'live'
      autoPromoted = true
    }
  }

  const updated = await payload.update({
    collection: 'agent-matches',
    id: am.id,
    data: updateData as any,
    overrideAccess: true,
  })

  let promotedMatchId: number | string | null = idOf(am.globalMatch) ?? null
  if (autoPromoted || (am.liveSyncApproved && idOf(am.globalMatch))) {
    const res = await recompileAndSyncAgentMatch(payload, am.id, { forcePromote: autoPromoted })
    promotedMatchId = res.promotedMatchId
  }

  if (autoPromoted) {
    await enqueueOutboxEvent(payload, {
      eventType: 'MatchPromotedToLive',
      topic: 'match.promoted',
      aggregateId: am.id,
      data: { autoPromoted: true, promotedMatchId },
    }).catch(() => {})
    publishDataEngineEvent({
      topic: 'match.promoted',
      matchId: String(am.id),
      payload: { autoPromoted: true, promotedMatchId },
      emittedAt: new Date().toISOString(),
    })
  } else if (updateData.taggingState || updateData.status) {
    publishDataEngineEvent({
      topic: 'match.state.changed',
      matchId: String(am.id),
      payload: { taggingState: (updated as any).taggingState, status: (updated as any).status },
      emittedAt: new Date().toISOString(),
    })
  }

  return NextResponse.json({ match: updated, autoPromoted, promotedMatchId })
}
