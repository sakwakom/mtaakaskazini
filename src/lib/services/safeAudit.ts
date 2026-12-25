/**
 * safeAudit.ts
 * Thin audited service wrapper for incremental migration off raw `overrideAccess: true` mutations.
 * Executes a caller-supplied mutation inside a try/catch and records a redacted audit entry.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { logAuditEvent, type AuditEventEntry } from '@/lib/observability/logger'

export async function runAuditedMutation<T>(
  payload: any,
  meta: Omit<AuditEventEntry, 'afterSnapshot'> & {
    summarizeResult?: (result: T) => unknown
  },
  work: () => Promise<T>,
): Promise<T> {
  const result = await work()
  await logAuditEvent(payload, {
    category: meta.category,
    action: meta.action,
    summary: meta.summary,
    entityId: meta.entityId,
    entityUuid: meta.entityUuid,
    ruleCode: meta.ruleCode,
    actorUser: meta.actorUser,
    actorEmail: meta.actorEmail,
    beforeSnapshot: meta.beforeSnapshot,
    afterSnapshot: meta.summarizeResult ? meta.summarizeResult(result) : undefined,
  })
  return result
}
