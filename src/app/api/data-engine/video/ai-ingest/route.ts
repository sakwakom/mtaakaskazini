/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAgent } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { hasFeatureAccess } from '@/lib/dataEngine/rbacFbac'
import { isBillingEnforced } from '@/lib/dataEngine/tiers'
import {
  DataEngineRateLimitError,
  enforceDataEngineRateLimit,
  publishDataEngineEvent,
} from '@/lib/dataEngine/resilience'
import { runVideoAiSaga, triggerPythonCvSidecar } from '@/lib/dataEngine/saga'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'

function verifyWebhookSecret(req: Request): boolean {
  const configured = process.env.AI_CV_WEBHOOK_SECRET
  if (!configured) return false
  const got = req.headers.get('x-cv-secret') || ''
  const a = Buffer.from(got)
  const b = Buffer.from(configured)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

export async function POST(req: Request) {
  const isWebhook = verifyWebhookSecret(req)
  let payload: any
  let user: any = null

  if (isWebhook) {
    payload = await getPayloadClient()
  } else {
    const auth = await authenticateRequest(req)
    payload = auth.payload
    user = auth.user
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)
    if (isBillingEnforced() && !hasFeatureAccess(user, 'video.ai_cv_sidecar')) {
      return jsonError('AI CV sidecar requires Pro/Enterprise or an available video credit.', 403)
    }
  }

  const body = await req.json().catch(() => null)
  const agentMatchId = body?.agentMatchId
  if (!agentMatchId) return jsonError('agentMatchId is required.')

  try {
    enforceDataEngineRateLimit(
      `ai-ingest:${user?.id ?? 'webhook'}:${String(agentMatchId)}`,
      30,
      60_000,
    )
  } catch (err) {
    if (err instanceof DataEngineRateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    throw err
  }

  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: agentMatchId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)

  if (!isWebhook && !(await canAccessAgentMatch(payload, user, am))) {
    return jsonError('Not assigned to this match video.', 403)
  }

  // Mode A: Dispatch job to Python CV sidecar behind Circuit Breaker
  if (body?.action === 'dispatch') {
    const filmUrl = String(body.filmUrl || am.filmUrl || '').trim()
    if (!filmUrl) return jsonError('A stream/film URL is required to dispatch remote CV analysis.')
    await payload.update({
      collection: 'agent-matches',
      id: am.id,
      data: { aiJobStatus: 'queued' } as any,
      overrideAccess: true,
    })
    const dispatchRes = await triggerPythonCvSidecar({
      matchId: am.id,
      sportKind: am.sportKind === 'rugby' ? 'rugby' : 'football',
      filmUrl,
    })
    publishDataEngineEvent({
      topic: 'cv.job.updated',
      matchId: String(am.id),
      payload: { aiJobStatus: dispatchRes.queued ? 'running' : 'none' },
      emittedAt: new Date().toISOString(),
    })
    return NextResponse.json(dispatchRes)
  }

  // Mode B: Ingest CV detections (from Python sidecar or client frame run)
  const detections = Array.isArray(body?.detections) ? body.detections : []
  if (!detections.length) return jsonError('detections[] is required.')
  if (detections.length > 500) return jsonError('Maximum 500 detections per ingest batch.')

  const actorId = user?.id ?? idOf(am.createdBy)
  if (!actorId) return jsonError('Match owner could not be resolved.', 400)

  const res = await runVideoAiSaga(payload, {
    match: am,
    actorId,
    detections,
    chargeCredit: Boolean(body?.chargeCredit),
  })

  return NextResponse.json(res, { status: 201 })
}
