/**
 * observability/logger.ts
 * Internal Payload CMS audit & error logger with admin-configurable multi-recipient
 * throttled email alerting (`observability-settings` global + `ADMIN_ALERT_EMAILS` fallback).
 *
 * Guarantees:
 * - `logAuditEvent()` and `logAppError()` NEVER throw or break the primary user request.
 * - Sensitive keys/tokens/PII/query strings are redacted via `redactSensitive()`.
 * - Anti-spam cooldown deduplicates emails per `source + route + message` key.
 * - Uses `Promise.allSettled` so one bad recipient address never blocks other admins.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { redactSensitive, sanitizeRoutePath } from '@/lib/observability'
import {
  buildAlertKey,
  checkAndRecordCooldown,
  escapeHtml,
  normalizeAlertSeverity,
  resolveAlertRecipients,
  resolveCooldownMs,
  type ObservabilitySettingsLike,
} from './alerts'

const alertCooldownMap = new Map<string, number>()

export interface AuditEventEntry {
  category: 'mutation' | 'validation-rejection' | 'governance' | 'auth-security'
  action: string
  summary: string
  entityId?: string | number | null
  entityUuid?: string | null
  ruleCode?: string | null
  actorUser?: string | number | null
  actorEmail?: string | null
  beforeSnapshot?: unknown
  afterSnapshot?: unknown
}

export async function logAuditEvent(
  payload: Payload | any,
  entry: AuditEventEntry,
): Promise<{ ok: boolean; id?: string | number }> {
  const safeSummary = String(redactSensitive(entry.summary)).slice(0, 300)
  const safeAction = String(entry.action || 'unknown').slice(0, 100)

  logRouteEvent(
    entry.category === 'validation-rejection' ? 'warn' : 'info',
    `audit.${entry.category}`,
    {
      action: safeAction,
      summary: safeSummary,
      entityId: entry.entityId != null ? String(entry.entityId) : undefined,
      entityUuid: entry.entityUuid ?? undefined,
      ruleCode: entry.ruleCode ?? undefined,
    },
  )

  try {
    if (!payload?.db?.pool) return { ok: false }
    const doc = await payload.create({
      collection: 'audit-logs',
      data: {
        category: entry.category,
        action: safeAction,
        summary: safeSummary,
        entityId: entry.entityId != null ? String(entry.entityId).slice(0, 100) : undefined,
        entityUuid: entry.entityUuid ? String(entry.entityUuid).slice(0, 120) : undefined,
        ruleCode: entry.ruleCode ? String(entry.ruleCode).slice(0, 80) : undefined,
        actorUser: entry.actorUser ?? undefined,
        actorEmail: entry.actorEmail ? String(entry.actorEmail).slice(0, 160) : undefined,
        beforeSnapshot:
          entry.beforeSnapshot !== undefined ? redactSensitive(entry.beforeSnapshot) : undefined,
        afterSnapshot:
          entry.afterSnapshot !== undefined ? redactSensitive(entry.afterSnapshot) : undefined,
      },
      overrideAccess: true,
    })
    return { ok: true, id: doc?.id }
  } catch (err) {
    logRouteEvent('warn', 'audit.persist_failed', {
      action: safeAction,
      error: err instanceof Error ? err.message : String(err),
    })
    return { ok: false }
  }
}

export interface AppErrorEntry {
  severity?: 'critical' | 'error' | 'warning' | 'hard-refusal' | 'soft-warning' | 'info'
  source: 'client-crash' | 'server-api' | 'sync-worker'
  layer?: 'client-crash' | 'api-error' | 'validation-rejection' | 'auth-security'
  message: string
  route?: string
  entityId?: string | number | null
  offlineQueueSize?: number | null
  stackTrace?: string | null
  componentStack?: string | null
  workspace?: string | null
  viewMode?: string | null
  ruleCode?: string | null
  recordUuid?: string | null
  actorUserId?: string | number | null
  ipHash?: string | null
  userAgent?: string | null
  requestId?: string | null
  context?: Record<string, unknown>
}

export async function logAppError(
  payload: Payload | any,
  entry: AppErrorEntry,
): Promise<{ ok: boolean; id?: string | number; requestId: string; alerted: number }> {
  const requestId = entry.requestId || createRequestId()
  const severity = entry.severity || 'error'
  const route = sanitizeRoutePath(entry.route)
  const safeMessage = String(redactSensitive(entry.message || 'Unknown error')).slice(0, 500)
  const safeContext =
    entry.context && typeof entry.context === 'object'
      ? (redactSensitive(entry.context) as Record<string, unknown>)
      : {}
  const offlineQueueSize =
    entry.offlineQueueSize != null && Number.isFinite(Number(entry.offlineQueueSize))
      ? Math.max(0, Math.floor(Number(entry.offlineQueueSize)))
      : undefined
  const entityId = entry.entityId != null ? String(entry.entityId).slice(0, 100) : undefined
  const layer =
    entry.layer || (entry.source === 'client-crash' ? 'client-crash' : 'api-error')

  logRouteEvent(
    severity === 'warning' || severity === 'soft-warning' || severity === 'info' ? 'warn' : 'error',
    `app.${entry.source}`,
    {
      requestId,
      severity,
      route,
      entityId,
      offlineQueueSize,
      message: safeMessage,
      context: safeContext,
    },
  )

  let persistedId: string | number | undefined
  let persisted = false
  try {
    if (payload?.db?.pool) {
      const doc = await payload.create({
        collection: 'error-logs',
        data: {
          severity,
          source: entry.source,
          layer,
          requestId,
          route,
          entityId,
          offlineQueueSize,
          pendingQueueSize: offlineQueueSize,
          workspace: entry.workspace ? String(entry.workspace).slice(0, 80) : undefined,
          viewMode: entry.viewMode ? String(entry.viewMode).slice(0, 40) : undefined,
          ruleCode: entry.ruleCode ? String(entry.ruleCode).slice(0, 60) : undefined,
          recordUuid: entry.recordUuid ? String(entry.recordUuid).slice(0, 100) : undefined,
          message: safeMessage,
          componentStack: entry.componentStack
            ? String(redactSensitive(entry.componentStack)).slice(0, 2000)
            : undefined,
          stackTrace: entry.stackTrace
            ? String(redactSensitive(entry.stackTrace)).slice(0, 4000)
            : undefined,
          context: safeContext,
          actorUserId: entry.actorUserId != null ? String(entry.actorUserId) : undefined,
          ipHash: entry.ipHash ? String(entry.ipHash).slice(0, 64) : undefined,
          userAgent: entry.userAgent ? String(entry.userAgent).slice(0, 240) : undefined,
          resolved: false,
        },
        overrideAccess: true,
      })
      persistedId = doc?.id
      persisted = true
    }
  } catch (err) {
    logRouteEvent('warn', 'error_log.persist_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
  }

  let alerted = 0
  // Only alert on warning/error/critical (skip low-priority info logs)
  if (severity !== 'info' && typeof payload?.sendEmail === 'function') {
    alerted = await dispatchThrottledAlerts(payload, {
      severity: normalizeAlertSeverity(severity),
      source: entry.source,
      route,
      message: safeMessage,
      entityId,
      offlineQueueSize,
      requestId,
    })
  }

  return { ok: persisted, id: persistedId, requestId, alerted }
}

async function dispatchThrottledAlerts(
  payload: Payload | any,
  info: {
    severity: 'critical' | 'error' | 'warning'
    source: string
    route: string
    message: string
    entityId?: string
    offlineQueueSize?: number
    requestId: string
  },
): Promise<number> {
  try {
    // Only skip if no email adapter is configured at all
    if (!process.env.RESEND_API_KEY) return 0

    let settings: ObservabilitySettingsLike | null = null
    if (payload?.db?.pool) {
      settings = (await payload
        .findGlobal({ slug: 'observability-settings', overrideAccess: true })
        .catch(() => null)) as ObservabilitySettingsLike | null
    }

    const recipients = resolveAlertRecipients(
      settings,
      info.severity,
      process.env.ADMIN_ALERT_EMAILS,
    )
    if (!recipients.length) return 0

    const cooldownMs = resolveCooldownMs(settings?.cooldownMinutes)
    const alertKey = buildAlertKey(info.source, info.route, info.message)
    if (!checkAndRecordCooldown(alertCooldownMap, alertKey, cooldownMs)) {
      return 0
    }

    const subject = `[Kaskazini ${info.severity.toUpperCase()}] ${info.source} on ${info.route}`
    const html = [
      `<h2 style="font-family:sans-serif;margin:0 0 12px;">Kaskazini Intel Alert (${escapeHtml(info.severity.toUpperCase())})</h2>`,
      `<p style="font-family:sans-serif;margin:4px 0;"><strong>Source:</strong> ${escapeHtml(info.source)}</p>`,
      `<p style="font-family:sans-serif;margin:4px 0;"><strong>Route:</strong> ${escapeHtml(info.route)}</p>`,
      info.entityId
        ? `<p style="font-family:sans-serif;margin:4px 0;"><strong>Entity ID:</strong> ${escapeHtml(info.entityId)}</p>`
        : '',
      info.offlineQueueSize != null
        ? `<p style="font-family:sans-serif;margin:4px 0;"><strong>Offline queue size:</strong> ${info.offlineQueueSize}</p>`
        : '',
      `<p style="font-family:sans-serif;margin:4px 0;"><strong>Message:</strong> ${escapeHtml(info.message)}</p>`,
      `<p style="font-family:sans-serif;margin:12px 0 0;color:#666;font-size:12px;">Ref: ${escapeHtml(info.requestId)} · Inspect in Payload Admin (/Kaskazini) → System &amp; Logs → Error logs.</p>`,
    ]
      .filter(Boolean)
      .join('\n')

    const text = [
      `Kaskazini Intel Alert (${info.severity.toUpperCase()})`,
      `Source: ${info.source}`,
      `Route: ${info.route}`,
      info.entityId ? `Entity ID: ${info.entityId}` : '',
      info.offlineQueueSize != null ? `Offline queue size: ${info.offlineQueueSize}` : '',
      `Message: ${info.message}`,
      `Ref: ${info.requestId}`,
    ]
      .filter(Boolean)
      .join('\n')

    const results = await Promise.allSettled(
      recipients.map((to) => payload.sendEmail({ to, subject, html, text })),
    )

    let delivered = 0
    for (const res of results) {
      if (res.status === 'fulfilled') {
        delivered += 1
      } else {
        logRouteEvent('warn', 'alert.email_failed', {
          requestId: info.requestId,
          error: res.reason instanceof Error ? res.reason.message : String(res.reason),
        })
      }
    }
    return delivered
  } catch (err) {
    logRouteEvent('warn', 'alert.dispatch_failed', {
      requestId: info.requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return 0
  }
}
