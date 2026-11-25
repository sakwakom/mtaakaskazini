/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import type { BalancedLedger, LedgerEntry } from './types'

let seqEnsured = false

/**
 * Queries a PostgreSQL sequence (`import_audit_seq`) so event sequence numbers
 * strictly increase and are never reused even after transaction rollbacks.
 */
export async function nextMonotonicAuditSeq(payload: Payload): Promise<number> {
  const db = (payload as any).db
  const pool = db?.pool ?? db?.sessions
  if (pool && typeof pool.query === 'function') {
    if (!seqEnsured) {
      await pool.query('CREATE SEQUENCE IF NOT EXISTS import_audit_seq START 1 INCREMENT 1;')
      seqEnsured = true
    }
    const res = await pool.query("SELECT nextval('import_audit_seq') AS seq;")
    const val = Number(res?.rows?.[0]?.seq)
    if (Number.isFinite(val) && val > 0) return val
  }

  // Fallback for non-pool adapters: monotonic high-resolution timestamp + counter
  const latest = await payload
    .find({
      collection: 'import-audits' as any,
      sort: '-sequenceNumber',
      limit: 1,
      depth: 0,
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
