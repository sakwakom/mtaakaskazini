/**
 * logger.ts
 * Shared structured JSON logger for API routes and server actions.
 * Automatically redacts sensitive keys/credentials/PII via observability.redactSensitive().
 */
import { isSlowRequest, redactSensitive } from './observability'

export type AppLogLevel = 'info' | 'warn' | 'error'

export function createRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function logRouteEvent(
  level: AppLogLevel,
  scope: string,
  meta: Record<string, unknown> = {},
): void {
  const safeMeta = redactSensitive(meta) as Record<string, unknown>
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    scope,
    ...safeMeta,
  })
  if (level === 'error') {
    console.error(line)
  } else if (level === 'warn') {
    console.warn(line)
  } else {
    console.log(line)
  }
}

export interface ApiTimingMeta {
  route: string
  method: string
  httpStatus: number
  durationMs: number
  requestId?: string
  batchSize?: number
  acceptedCount?: number
  rejectedCount?: number
  retryAttempt?: number
  errorMessage?: string
}

/** Layer 3 structured API latency & batch telemetry log (flags requests > 250ms SLO). */
export function logApiTiming(meta: ApiTimingMeta): void {
  const slow = isSlowRequest(meta.durationMs)
  const level: AppLogLevel =
    meta.httpStatus >= 500 ? 'error' : meta.httpStatus >= 400 || slow ? 'warn' : 'info'
  logRouteEvent(level, 'api.timing', {
    ...meta,
    durationMs: Math.round(meta.durationMs),
    slow,
  })
}
