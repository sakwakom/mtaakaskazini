/**
 * observability.ts
 * Pure, zero-dependency observability helpers for structured log redaction, IP hashing,
 * client-error payload sanitization, API latency SLO checks, and health response shaping.
 */
import crypto from 'node:crypto'

export type ErrorLogLayer =
  | 'client-crash'
  | 'api-error'
  | 'validation-rejection'
  | 'auth-security'

export type ErrorLogSeverity =
  | 'critical'
  | 'error'
  | 'warning'
  | 'soft-warning'
  | 'hard-refusal'
  | 'info'

const SENSITIVE_KEY_RE =
  /password|passwd|secret|token|authorization|cookie|set-cookie|apikey|api_key|database_url|postgres_url|phone|mobile|email|otp|pin|mpesa|ssn|creditcard|card_number/i

const MAX_STRING_LEN = 2000
const MAX_DEPTH = 6
const MAX_KEYS = 40

/**
 * Recursively redacts sensitive keys (secrets, tokens, PII) and bounds string length/depth
 * so structured logs and DB error records never leak credentials or private user data.
 */
export function redactSensitive(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value
  if (typeof value === 'boolean' || typeof value === 'number') return value
  if (typeof value === 'string') {
    const trimmed = value
      // Mask inline Bearer tokens or postgres URL passwords if accidentally embedded in messages
      .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
      .replace(/(postgres(?:ql)?:\/\/[^:\s]+:)[^@\s]+(@)/gi, '$1[REDACTED]$2')
    return trimmed.length > MAX_STRING_LEN
      ? `${trimmed.slice(0, MAX_STRING_LEN)}...[truncated]`
      : trimmed
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redactSensitive(value.message, depth + 1),
    }
  }
  if (depth >= MAX_DEPTH) return '[max-depth]'
  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => redactSensitive(item, depth + 1))
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    const entries = Object.entries(value as Record<string, unknown>).slice(0, MAX_KEYS)
    for (const [k, v] of entries) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]'
      } else {
        out[k] = redactSensitive(v, depth + 1)
      }
    }
    return out
  }
  return String(value).slice(0, 200)
}

/**
 * Produces a short, non-reversible salted SHA-256 hash of a client IP for Layer 4 security logs
 * and rate-limit bucketing without storing raw IP addresses.
 */
export function hashIp(rawIp: string, salt = ''): string {
  const ip = String(rawIp || 'unknown').trim()
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 16)
}

/**
 * Strips query parameters and hashes from URL paths before logging (prevents leaking invite tokens).
 */
export function sanitizeRoutePath(raw: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return '/'
  const noQuery = s.split('?')[0]?.split('#')[0] ?? '/'
  const clean = noQuery.startsWith('/') ? noQuery : `/${noQuery}`
  return clean.slice(0, 200)
}

export interface SanitizedClientError {
  layer: ErrorLogLayer
  severity: ErrorLogSeverity
  route: string
  workspace: string
  entityId: string
  message: string
  componentStack: string
  stackTrace: string
  viewMode: string
  pendingQueueSize: number | null
  offlineQueueSize: number | null
  ruleCode: string
  recordUuid: string
  context: Record<string, unknown>
}

export function sanitizeClientErrorPayload(input: unknown): SanitizedClientError | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>

  const message = String(redactSensitive(String(raw.message ?? '').trim())).slice(0, 500)
  if (!message) return null

  const layer: ErrorLogLayer =
    raw.layer === 'validation-rejection' || raw.layer === 'api-error'
      ? raw.layer
      : 'client-crash'

  const severity: ErrorLogSeverity =
    raw.severity === 'critical' ||
    raw.severity === 'warning' ||
    raw.severity === 'soft-warning' ||
    raw.severity === 'hard-refusal' ||
    raw.severity === 'info'
      ? raw.severity
      : 'error'

  const rawQueue =
    raw.offlineQueueSize !== undefined && raw.offlineQueueSize !== null && raw.offlineQueueSize !== ''
      ? raw.offlineQueueSize
      : raw.pendingQueueSize
  const queueNum =
    rawQueue !== undefined && rawQueue !== null && rawQueue !== ''
      ? Number(rawQueue)
      : null
  const queueSize =
    queueNum !== null && Number.isFinite(queueNum) && queueNum >= 0
      ? Math.min(Math.floor(queueNum), 100000)
      : null

  const rawCtx =
    raw.context && typeof raw.context === 'object' && !Array.isArray(raw.context)
      ? (redactSensitive(raw.context) as Record<string, unknown>)
      : {}

  const componentStack = String(redactSensitive(String(raw.componentStack ?? ''))).slice(0, 2000)
  const stackTrace = String(redactSensitive(String(raw.stackTrace ?? ''))).slice(0, 4000)

  return {
    layer,
    severity,
    route: sanitizeRoutePath(raw.route),
    workspace: String(raw.workspace ?? '').trim().slice(0, 80),
    entityId: String(raw.entityId ?? '').trim().slice(0, 100),
    message,
    componentStack,
    stackTrace,
    viewMode: String(raw.viewMode ?? '').trim().slice(0, 40),
    pendingQueueSize: queueSize,
    offlineQueueSize: queueSize,
    ruleCode: String(raw.ruleCode ?? '').trim().slice(0, 60),
    recordUuid: String(raw.recordUuid ?? '').trim().slice(0, 100),
    context: rawCtx,
  }
}

export const CRITICAL_API_LATENCY_SLO_MS = 250

export function isSlowRequest(durationMs: number, thresholdMs = CRITICAL_API_LATENCY_SLO_MS): boolean {
  return Number.isFinite(durationMs) && durationMs > thresholdMs
}

export interface HealthPayload {
  status: 'ok' | 'degraded'
  db: 'connected' | 'disconnected'
  latencyMs: number
  uptimeSeconds: number
  timestamp: string
}

export function buildHealthPayload(params: {
  dbOk: boolean
  latencyMs: number
  uptimeSeconds: number
  nowIso?: string
}): HealthPayload {
  return {
    status: params.dbOk ? 'ok' : 'degraded',
    db: params.dbOk ? 'connected' : 'disconnected',
    latencyMs: Math.max(0, Math.round(params.latencyMs)),
    uptimeSeconds: Math.max(0, Math.floor(params.uptimeSeconds)),
    timestamp: params.nowIso ?? new Date().toISOString(),
  }
}
