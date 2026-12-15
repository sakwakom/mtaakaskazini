/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, jsonError, parseId } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { promoteAgentMatch } from '@/lib/dataEngine/promote'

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
      return NextResponse.json({ match: updated, promotedMatchId: null })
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
    return NextResponse.json({
      approved: true,
      liveSyncApproved: liveSync,
      promotedMatchId,
      compiled,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Approval failed.'
    logDataEngine('error', 'matches.approve_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
