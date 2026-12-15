/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { hasFeatureAccess } from '@/lib/dataEngine/rbacFbac'
import {
  DataEngineRateLimitError,
  enforceDataEngineRateLimit,
  publishDataEngineEvent,
} from '@/lib/dataEngine/resilience'
import { runVideoAiSaga, triggerPythonCvSidecar } from '@/lib/dataEngine/saga'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'
import { isBillingEnforced } from '@/lib/dataEngine/tiers'
import { validateFilmUrl } from '@/lib/dataEngine/urlSafety'
import { consumeCvJobNonce, verifyCvJobTokenSignature } from '@/lib/dataEngine/webhookAuth'

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const body = await req.json().catch(() => null)
    const agentMatchId = body?.agentMatchId
    if (!agentMatchId) return jsonError('agentMatchId is required.')

    const rawJobToken = req.headers.get('x-cv-job-token')?.trim() || ''
    const hasLegacySecret = Boolean(req.headers.get('x-cv-secret'))

    let payload: any
    let user: any = null
    let isWebhook = false
    let webhookClaims: ReturnType<typeof verifyCvJobTokenSignature> = null

    if (rawJobToken || hasLegacySecret) {
      // Any webhook attempt must carry a valid match-scoped signed job token; never fall through to cookie auth.
      if (!rawJobToken) {
        return jsonError('Signed X-CV-Job-Token header is required for webhook callbacks.', 401)
      }
      webhookClaims = verifyCvJobTokenSignature(rawJobToken, agentMatchId)
      if (!webhookClaims) {
        logDataEngine('warn', 'ai_ingest.invalid_job_token', {
          requestId,
          agentMatchId: String(agentMatchId),
        })
        return jsonError('Invalid or expired CV job token.', 401)
      }
      payload = await getPayloadClient()
      const nonceCheck = await consumeCvJobNonce(payload, webhookClaims)
      if (!nonceCheck.ok) {
        logDataEngine('warn', 'ai_ingest.replay_rejected', {
          requestId,
          agentMatchId: String(agentMatchId),
          reason: nonceCheck.reason,
        })
        return jsonError(nonceCheck.reason, 401)
      }
      isWebhook = true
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

    try {
      enforceDataEngineRateLimit(
        `ai-ingest:${user?.id ?? 'webhook'}:${String(agentMatchId)}`,
        30,
        60_000,
      )
    } catch (err) {
      if (err instanceof DataEngineRateLimitError) {
        return NextResponse.json(
          { error: err.message, requestId },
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
      if (isWebhook) {
        return jsonError('Webhooks cannot dispatch new CV jobs.', 403)
      }
      const filmUrl = String(body.filmUrl || am.filmUrl || '').trim()
      if (!filmUrl) return jsonError('A stream/film URL is required to dispatch remote CV analysis.')
      const urlCheck = validateFilmUrl(filmUrl)
      if (!urlCheck.ok) return jsonError(urlCheck.error, 400)

      await payload.update({
        collection: 'agent-matches',
        id: am.id,
        data: { aiJobStatus: 'queued' } as any,
        overrideAccess: true,
      })
      const dispatchRes = await triggerPythonCvSidecar({
        matchId: am.id,
        sportKind: am.sportKind === 'rugby' ? 'rugby' : 'football',
        filmUrl: urlCheck.url,
        actorId: user?.id ?? idOf(am.createdBy),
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

    const actorId = user?.id ?? webhookClaims?.actorId ?? idOf(am.createdBy)
    if (!actorId) return jsonError('Match owner could not be resolved.', 400)

    const res = await runVideoAiSaga(payload, {
      match: am,
      actorId,
      detections,
      chargeCredit: Boolean(body?.chargeCredit),
    })

    return NextResponse.json(res, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'AI ingest failed.'
    logDataEngine('error', 'ai_ingest.failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
