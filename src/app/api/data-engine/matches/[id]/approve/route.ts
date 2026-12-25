/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, jsonError, parseId } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { promoteAgentMatch } from '@/lib/dataEngine/promote'
import { getPayloadClient } from '@/lib/articles'
import { logAppError, logAuditEvent } from '@/lib/observability/logger'

export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isEditorOrAdmin(user)) return jsonError('Editor or Admin role required.', 403)

    const { id } = await context.params
    const matchId = parseId(id)
    const am: any = await payload
      .findByID({ collection: 'agent-matches', id: matchId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!am) return jsonError('Agent match not found.', 404)

    const body = await req.json().catch(() => ({}))
    const reject = body.action === 'reject'

    if (reject) {
      const beforeSnapshot = {
        approvalStatus: am.approvalStatus ?? null,
        liveSyncApproved: Boolean(am.liveSyncApproved),
        reviewNote: am.reviewNote ?? null,
      }
      const updated = await payload.update({
        collection: 'agent-matches',
        id: am.id,
        data: {
          approvalStatus: 'rejected',
          liveSyncApproved: false,
          reviewNote: body.reviewNote || undefined,
        } as any,
        overrideAccess: true,
      })
      await logAuditEvent(payload, {
        category: 'governance',
        action: 'match.rejected',
        summary: `Rejected agent match ${am.id}`,
        entityId: am.id,
        actorUser: user.id,
        actorEmail: user.email ?? null,
        beforeSnapshot,
        afterSnapshot: {
          approvalStatus: 'rejected',
          liveSyncApproved: false,
          reviewNote: body.reviewNote ?? null,
        },
      })
      return NextResponse.json({ match: updated, promotedMatchId: null })
    }

    const beforeSnapshot = {
      approvalStatus: am.approvalStatus ?? null,
      liveSyncApproved: Boolean(am.liveSyncApproved),
      reviewNote: am.reviewNote ?? null,
    }
    const liveSync = body.liveSyncApproved !== undefined ? Boolean(body.liveSyncApproved) : true
    await payload.update({
      collection: 'agent-matches',
      id: am.id,
      data: {
        approvalStatus: 'approved',
        liveSyncApproved: liveSync,
        reviewNote: body.reviewNote || undefined,
      } as any,
      overrideAccess: true,
    })

    // The approval endpoint is the ONLY caller of promoteAgentMatch.
    const { compiled, promotedMatchId } = await promoteAgentMatch(payload, am.id)
    await logAuditEvent(payload, {
      category: 'governance',
      action: 'match.approved',
      summary: `Approved agent match ${am.id} (promoted: ${promotedMatchId ?? 'none'})`,
      entityId: am.id,
      actorUser: user.id,
      actorEmail: user.email ?? null,
      beforeSnapshot,
      afterSnapshot: {
        approvalStatus: 'approved',
        liveSyncApproved: liveSync,
        promotedMatchId: promotedMatchId ?? null,
        reviewNote: body.reviewNote ?? null,
      },
    })
    return NextResponse.json({
      approved: true,
      liveSyncApproved: liveSync,
      promotedMatchId,
      compiled,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Approval failed.'
    logDataEngine('error', 'matches.approve_failed', { requestId, error: message })
    const obsPayload = await getPayloadClient().catch(() => null)
    await logAppError(obsPayload, {
      severity: 'error',
      source: 'server-api',
      layer: 'api-error',
      route: '/api/data-engine/matches/[id]/approve',
      requestId,
      message,
      stackTrace: err instanceof Error ? err.stack : undefined,
    })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
