/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import type { BalancedLedger, LedgerEntry } from './types'

let seqEnsured = false

/**
 * Queries a PostgreSQL sequence (`import_audit_seq`) so event sequence numbers
 * strictly increase and are never reused even after transaction rollbacks.
 *
 * IMP-01: fails closed in production when no Postgres runner is available.
 * The `max + 1` fallback is non-atomic and would let two concurrent imports
 * read the same max and reuse a sequence number; it is only safe in
 * development, where concurrent writers are absent.
 */
export async function nextMonotonicAuditSeq(payload: Payload, txReq?: any): Promise<number> {
  const db = (payload as any).db
  const runner =
    txReq?.transactionID && typeof db?.query === 'function'
      ? (sql: string) => db.query({ req: txReq, query: sql })
      : db?.pool && typeof db.pool.query === 'function'
        ? (sql: string) => db.pool.query(sql)
        : db?.sessions && typeof db.sessions.query === 'function'
          ? (sql: string) => db.sessions.query(sql)
          : null

  if (runner) {
    if (!seqEnsured) {
      await runner('CREATE SEQUENCE IF NOT EXISTS import_audit_seq START 1 INCREMENT 1;')
      seqEnsured = true
    }
    const res = await runner("SELECT nextval('import_audit_seq') AS seq;")
    const val = Number(res?.rows?.[0]?.seq ?? res?.[0]?.seq)
    if (Number.isFinite(val) && val > 0) return val
  }

  // IMP-01: fail closed in production. The `max + 1` fallback below is
  // non-atomic; two concurrent imports could read the same max and reuse a
  // sequence number. Refuse rather than silently violate monotonicity.
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'import_audit_seq is unavailable (no Postgres runner). Refusing to derive sequence numbers in application memory in production.',
    )
  }

  const latest = await payload
    .find({
      collection: 'import-audits' as any,
      sort: '-sequenceNumber',
      limit: 1,
      depth: 0,
      ...(txReq ? { req: txReq } : {}),
      overrideAccess: true,
    })
    .catch(() => null)
  const prev = Number((latest?.docs?.[0] as any)?.sequenceNumber ?? 0)
  return prev + 1
}

export class LedgerBuilder {
  private entries: LedgerEntry[] = []
  private created = 0
  private updated = 0
  private unchanged = 0
  private rejected = 0

  constructor(private totalParsed: number) {}

  record(entry: Omit<LedgerEntry, 'seq'>): void {
    const seq = this.entries.length + 1
    this.entries.push({ seq, ...entry })
    if (entry.action === 'created') this.created++
    else if (entry.action === 'updated') this.updated++
    else if (entry.action === 'unchanged') this.unchanged++
    else if (entry.action === 'rejected') this.rejected++
  }

  build(): BalancedLedger {
    const sum = this.created + this.updated + this.unchanged + this.rejected
    const balanced = sum === this.totalParsed
    if (!balanced) {
      throw new Error(
        `Ledger imbalance detected: parsed=${this.totalParsed}, accounted=${sum} (created=${this.created}, updated=${this.updated}, unchanged=${this.unchanged}, rejected=${this.rejected})`,
      )
    }
    return {
      totalParsed: this.totalParsed,
      created: this.created,
      updated: this.updated,
      unchanged: this.unchanged,
      rejected: this.rejected,
      balanced: true,
      entries: this.entries,
    }
  }
}
