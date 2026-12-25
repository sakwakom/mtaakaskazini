/**
 * alerts.ts
 * Pure, unit-testable alert recipient filtering, ADMIN_ALERT_EMAILS fallback parsing,
 * severity comparison, and cooldown deduplication helpers (zero DB or email I/O).
 */

export type AlertSeverity = 'critical' | 'error' | 'warning'

export interface AlertRecipient {
  email: string
  name?: string | null
  minSeverity?: AlertSeverity | string | null
  active?: boolean | null
}

export interface ObservabilitySettingsLike {
  emailAlertsEnabled?: boolean | null
  cooldownMinutes?: number | null
  alertRecipients?: AlertRecipient[] | null
}

const SEVERITY_RANK: Record<string, number> = {
  info: 0,
  'soft-warning': 1,
  warning: 1,
  'hard-refusal': 2,
  error: 2,
  critical: 3,
}

export function severityRank(level: string | undefined | null): number {
  return SEVERITY_RANK[String(level ?? 'error').toLowerCase()] ?? 2
}

export function normalizeAlertSeverity(level: string | undefined | null): AlertSeverity {
  const rank = severityRank(level)
  if (rank >= 3) return 'critical'
  if (rank <= 1) return 'warning'
  return 'error'
}

export function parseEnvAlertEmails(raw: string | undefined | null): AlertRecipient[] {
  if (!raw) return []
  const seen = new Set<string>()
  const out: AlertRecipient[] = []
  for (const part of raw.split(',')) {
    const email = part.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || seen.has(email)) continue
    seen.add(email)
    out.push({ email, minSeverity: 'error', active: true })
  }
  return out
}

/**
 * Resolves the active, deduplicated list of recipients whose `minSeverity` threshold
 * is met by the event severity. Uses `ObservabilitySettings.alertRecipients` when configured;
 * falls back to comma-separated `envFallback` (`process.env.ADMIN_ALERT_EMAILS`) when empty.
 */
export function resolveAlertRecipients(
  settings: ObservabilitySettingsLike | null | undefined,
  eventSeverity: string,
  envFallback?: string | null,
): string[] {
  if (settings && settings.emailAlertsEnabled === false) return []

  const configured = Array.isArray(settings?.alertRecipients) ? settings.alertRecipients : []
  const sourceList = configured.length > 0 ? configured : parseEnvAlertEmails(envFallback)
  const eventRank = severityRank(eventSeverity)

  const seen = new Set<string>()
  const recipients: string[] = []
  for (const r of sourceList) {
    if (!r || r.active === false) continue
    const email = String(r.email ?? '').trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || seen.has(email)) continue
    const minRank = severityRank(r.minSeverity ?? 'error')
    if (eventRank >= minRank) {
      seen.add(email)
      recipients.push(email)
    }
  }
  return recipients
}

export function resolveCooldownMs(minutes: number | null | undefined): number {
  const num = Number(minutes)
  if (!Number.isFinite(num) || num <= 0) return 15 * 60_000
  const clamped = Math.min(Math.max(Math.round(num), 1), 1440)
  return clamped * 60_000
}

export function buildAlertKey(source: string, route: string | undefined, message: string): string {
  return `${source}|${String(route || '/').split('?')[0]}|${String(message || '').slice(0, 120)}`
}

/**
 * Checks whether an alert email may be sent under the per-key cooldown map,
 * updating the timestamp if allowed and pruning expired entries when oversized.
 */
export function checkAndRecordCooldown(
  map: Map<string, number>,
  key: string,
  cooldownMs: number,
  nowMs = Date.now(),
  maxEntries = 500,
): boolean {
  const last = map.get(key)
  if (last !== undefined && nowMs - last < cooldownMs) {
    return false
  }
  if (map.size >= maxEntries) {
    for (const [k, ts] of map) {
      if (nowMs - ts >= cooldownMs) map.delete(k)
    }
    if (map.size >= maxEntries) {
      const oldestKey = map.keys().next().value
      if (oldestKey !== undefined) map.delete(oldestKey)
    }
  }
  map.set(key, nowMs)
  return true
}

export function escapeHtml(raw: string): string {
  return String(raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
