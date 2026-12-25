/**
 * /api/logs/client-error/route.ts
 * Zero-vendor client crash & validation-rejection ingestion endpoint.
 * - Rate limited per hashed IP (20 reports/minute)
 * - 16 KB max body size
 * - Strict sanitization (strips tokens, secrets, PII, query strings)
 * - Logs structured JSON via logRouteEvent and persists to `error-logs` when Postgres is connected
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { hashIp, sanitizeClientErrorPayload } from '@/lib/observability'
import { logAppError } from '@/lib/observability/logger'
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'
import { getClientIp } from '@/lib/requestIp'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BODY_BYTES = 16 * 1024

function ipHashSalt(): string {
  const configured = (process.env.PAYLOAD_SECRET || '').trim()
  if (configured.length > 0) return configured
  const g = globalThis as { __kaskaziniObsSalt?: string }
  if (!g.__kaskaziniObsSalt) {
    g.__kaskaziniObsSalt = crypto.randomBytes(32).toString('hex')
  }
  return g.__kaskaziniObsSalt
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  const ipHash = hashIp(getClientIp(req.headers), ipHashSalt())

  try {
    enforceRateLimit(`client-error:${ipHash}`, 20, 60_000)
  } catch (err) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { ok: false, error: 'Too many error reports' },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    return NextResponse.json({ ok: false, error: 'Rate limit check failed' }, { status: 500 })
  }

  let rawText = ''
  try {
    rawText = await req.text()
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body' }, { status: 400 })
  }
  if (!rawText) {
    return NextResponse.json({ ok: false, error: 'Empty request body' }, { status: 400 })
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return NextResponse.json({ ok: false, error: 'Payload too large' }, { status: 413 })
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed JSON' }, { status: 400 })
  }

  const sanitized = sanitizeClientErrorPayload(parsed)
  if (!sanitized) {
    return NextResponse.json({ ok: false, error: 'Missing required message field' }, { status: 400 })
  }

  const user: any = await getCurrentUser().catch(() => null)
  const actorUserId = user?.id ? String(user.id) : ''
  const userAgent = String(req.headers.get('user-agent') ?? '').slice(0, 240)

  let persisted = false
  try {
    const payload: any = await getPayloadClient()
    const result = await logAppError(payload, {
      requestId,
      severity: sanitized.severity,
      source: 'client-crash',
      layer: sanitized.layer,
      route: sanitized.route,
      entityId: sanitized.entityId || undefined,
      offlineQueueSize: sanitized.offlineQueueSize ?? undefined,
      workspace: sanitized.workspace || undefined,
      ruleCode: sanitized.ruleCode || undefined,
      recordUuid: sanitized.recordUuid || undefined,
      message: sanitized.message,
      componentStack: sanitized.componentStack || undefined,
      stackTrace: sanitized.stackTrace || undefined,
      viewMode: sanitized.viewMode || undefined,
      context: sanitized.context,
      actorUserId: actorUserId || undefined,
      ipHash,
      userAgent,
    })
    persisted = result.ok
  } catch (err) {
    logRouteEvent('warn', 'client.error_persist_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
  }

  return NextResponse.json({ ok: true, id: requestId, persisted }, { status: 202 })
}
