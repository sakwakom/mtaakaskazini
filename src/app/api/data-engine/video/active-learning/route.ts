/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { enqueueOutboxEvent } from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { DataEngineRateLimitError, enforceDataEngineRateLimit } from '@/lib/dataEngine/resilience'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'

const VALID_FRAME_DATA_URL_RE = /^data:image\/(jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/
const ACTIVE_LEARNING_TTL_MS = 30 * 24 * 60 * 60 * 1000

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)

    try {
      enforceDataEngineRateLimit(`active-learning:${user.id}`, 60, 60_000)
    } catch (err) {
      if (err instanceof DataEngineRateLimitError) {
        return NextResponse.json(
          { error: err.message, requestId },
          { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
        )
      }
      throw err
    }

    const body = await req.json().catch(() => null)
    if (!body?.agentMatchId || !body?.label || !body?.action) {
      return jsonError('agentMatchId, label, and action are required.')
    }
    if (!['missed', 'rejected_false_positive'].includes(body.action)) {
      return jsonError('action must be missed or rejected_false_positive.')
    }

    const frameDataUrl =
      typeof body.frameDataUrl === 'string' && body.frameDataUrl.trim().length > 0
        ? body.frameDataUrl.trim()
        : undefined
    if (frameDataUrl) {
      if (frameDataUrl.length > 350_000) {
        return jsonError('Opt-in frame snapshot must be <= 350KB (single cropped JPEG/PNG frame only).')
      }
      if (!VALID_FRAME_DATA_URL_RE.test(frameDataUrl)) {
        return jsonError('frameDataUrl must be a base64-encoded image/jpeg or image/png data URL.')
      }
    }

    const am: any = await payload
      .findByID({ collection: 'agent-matches', id: body.agentMatchId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!am) return jsonError('Agent match not found.', 404)
    if (!(await canAccessAgentMatch(payload, user, am))) {
      return jsonError('Not assigned to this match.', 403)
    }

    const expiresAt = new Date(Date.now() + ACTIVE_LEARNING_TTL_MS).toISOString()
    const outboxRes = await enqueueOutboxEvent(payload, {
      eventType: 'ActiveLearningSampleCaptured',
      topic: 'cv.active_learning.sample',
      aggregateId: am.id,
      data: {
        eventUuid: body.eventUuid || null,
        sportKind: am.sportKind || 'rugby',
        label: String(body.label),
        action: body.action,
        bbox: body.bbox ?? null,
        videoStartMs: typeof body.videoStartMs === 'number' ? Math.round(body.videoStartMs) : null,
        hasFrameSnapshot: Boolean(frameDataUrl),
        frameDataUrl: frameDataUrl ?? null,
        contributedBy: user.id,
        expiresAt,
      },
    })

    if (!outboxRes.ok) {
      return NextResponse.json(
        { error: 'Failed to persist active learning sample.', requestId },
        { status: 500 },
      )
    }

    return NextResponse.json({ saved: true, id: outboxRes.id, expiresAt }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Active learning upload failed.'
    logDataEngine('error', 'active_learning.failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
