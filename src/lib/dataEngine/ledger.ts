/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import type { Payload } from 'payload'
import { newEventUuid } from './dictionary'
export { XG_MODEL_VERSION, computeShotXg } from './xg'

/**
 * Five Ledger Rules:
 * 1. Balanced - Double-entry credit/debit postings sum to 0; no negative pool balances.
 * 2. Atomic - Multi-row writes execute inside one DB transaction (or rollback cleanly).
 * 3. Exact - Integer minor units for credits and integer ms timestamps; deterministic xG.
 * 4. Append-Only - No in-place updates/deletes; edits append amendment or revoke entries.
 * 5. Monotonic - Strictly increasing `seq` + UUIDv7/idempotencyKey deduplication.
 */
export type CreditEntryType =
  | 'credit_grant'
  | 'reserve_match'
  | 'commit_match'
  | 'refund_match'
  | 'reserve_ai'
  | 'commit_ai'
  | 'refund_ai'

export interface CreditPostingInput {
  idempotencyKey: string
  correlationId: string
  fromAccount: string
  toAccount: string
  entryType: CreditEntryType
  amount: number
  actorId?: string | number | null
  agentCompetitionId?: string | number | null
  agentMatchId?: string | number | null
}

export interface CreditLedgerRow {
  seq: number
  idempotencyKey: string
  correlationId: string
  accountKey: string
  counterpartyKey: string
  entryType: CreditEntryType
  delta: number
  balanceAfter: number
  recordedAt: string
}

export function normalizeVideoTiming(
  startMs?: number | null,
  endMs?: number | null,
): { videoStartMs: number | null; videoEndMs: number | null } {
  if (startMs == null && endMs == null) return { videoStartMs: null, videoEndMs: null }
  const s = startMs != null ? Math.max(0, Math.round(Number(startMs))) : 0
  const e = endMs != null ? Math.max(s, Math.round(Number(endMs))) : s
  return { videoStartMs: s, videoEndMs: e }
}

/**
 * In-memory / Payload double-entry balanced ledger engine (exact integer math,
 * append-only, monotonic sequence, idempotent replay).
 *
 * NOTE: this class is a PURE DOMAIN CALCULATOR. It does not persist. Production
 * credit transfers must go through `postCreditTransfer` in `creditLedger.ts`,
 * which writes the pair to the `credit-seat-ledger` collection inside a
 * transaction. This class is kept for deterministic unit/property testing.
 */
export class DoubleEntryCreditLedger {
  private seqCounter = 0
  private rows: CreditLedgerRow[] = []
  private seenKeys = new Set<string>()
  private balances = new Map<string, number>()

  constructor(initialBalances: Record<string, number> = {}) {
    for (const [acct, val] of Object.entries(initialBalances)) {
      if (!Number.isInteger(val) || val < 0) {
        throw new Error(`Exact integer non-negative initial balance required for ${acct}`)
      }
      this.balances.set(acct, val)
    }
  }

  getBalance(accountKey: string): number {
    return this.balances.get(accountKey) ?? 0
  }

  getRows(): readonly CreditLedgerRow[] {
    return this.rows
  }

  /** Verifies Rule 1: global sum of all deltas across all accounts is exactly 0. */
  verifyBalanced(): boolean {
    const net = this.rows.reduce((sum, r) => sum + r.delta, 0)
    return net === 0
  }

  /**
   * Posts an atomic, exact, balanced debit+credit pair.
   * Replaying the same `idempotencyKey` is a safe no-op returning the existing rows.
   */
  postPair(
    input: CreditPostingInput,
    opts?: { allowNegativeFrom?: boolean },
  ): { applied: boolean; rows: CreditLedgerRow[] } {
    if (!input.idempotencyKey || !input.correlationId) {
      throw new Error('idempotencyKey and correlationId are required')
    }
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new Error(`Exact positive integer amount required; got ${input.amount}`)
    }
    if (input.fromAccount === input.toAccount) {
      throw new Error('fromAccount and toAccount must differ')
    }
    if (this.seenKeys.has(input.idempotencyKey)) {
      const existing = this.rows.filter((r) =>
        r.idempotencyKey.startsWith(`${input.idempotencyKey}:`),
      )
      return { applied: false, rows: existing }
    }
    const fromBal = this.getBalance(input.fromAccount)
    const nextFrom = fromBal - input.amount
    if (!opts?.allowNegativeFrom && nextFrom < 0) {
      throw new Error(
        `Insufficient balance on ${input.fromAccount}: have ${fromBal}, need ${input.amount}`,
      )
    }
    const toBal = this.getBalance(input.toAccount)
    const nextTo = toBal + input.amount
    const now = new Date().toISOString()
    const seq1 = this.seqCounter + 1
    const seq2 = this.seqCounter + 2

    const debitRow: CreditLedgerRow = {
      seq: seq1,
      idempotencyKey: `${input.idempotencyKey}:debit`,
      correlationId: input.correlationId,
      accountKey: input.fromAccount,
      counterpartyKey: input.toAccount,
      entryType: input.entryType,
      delta: -input.amount,
      balanceAfter: nextFrom,
      recordedAt: now,
    }
    const creditRow: CreditLedgerRow = {
      seq: seq2,
      idempotencyKey: `${input.idempotencyKey}:credit`,
      correlationId: input.correlationId,
      accountKey: input.toAccount,
      counterpartyKey: input.fromAccount,
      entryType: input.entryType,
      delta: input.amount,
      balanceAfter: nextTo,
      recordedAt: now,
    }

    this.seqCounter = seq2
    this.balances.set(input.fromAccount, nextFrom)
    this.balances.set(input.toAccount, nextTo)
    this.seenKeys.add(input.idempotencyKey)
    this.rows.push(debitRow, creditRow)
    return { applied: true, rows: [debitRow, creditRow] }
  }
}

/**
 * Rule 4 (Append-Only): Creates an amendment row (e.g. naming "Nobody named" or adding a note)
 * without mutating the original ledger row.
 */
export function buildAmendmentEvent(params: {
  originalEventUuid: string
  sportKind?: 'football' | 'rugby'
  teamSide: 'home' | 'away'
  eventType: string
  category: string
  minute: number
  second?: number
  period?: '1H' | '2H' | 'ET1' | 'ET2'
  playerSlot?: string
  squadPlayerId?: string | number
  playerName?: string
  note?: string
  verificationStatus?: 'verified' | 'suggested' | 'rejected'
}) {
  return {
    eventUuid: newEventUuid(),
    sportKind: params.sportKind ?? 'football',
    supersedesEventUuid: params.originalEventUuid,
    teamSide: params.teamSide,
    eventType: params.eventType,
    category: params.category,
    minute: params.minute,
    second: params.second ?? 0,
    period: params.period ?? '1H',
    playerSlot: params.playerSlot,
    squadPlayerId: params.squadPlayerId,
    playerName: params.playerName,
    note: params.note,
    verificationStatus: params.verificationStatus ?? 'verified',
    recordedAt: new Date().toISOString(),
  }
}

/**
 * @deprecated Use `nextCreditLedgerSeq` from `creditLedger.ts`. This legacy
 * helper is retained for any unseen caller; it no longer derives `max + 1` in
 * production.
 */
let matchSeqEnsured = false
export async function nextMonotonicLedgerSeq(payload: Payload): Promise<number> {
  const db = (payload as any)?.db
  const pool = db?.pool ?? db?.sessions
  if (pool && typeof pool.query === 'function') {
    if (!matchSeqEnsured) {
      await pool.query('CREATE SEQUENCE IF NOT EXISTS match_event_ledger_seq START 1 INCREMENT 1;')
      matchSeqEnsured = true
    }
    const res = await pool.query("SELECT nextval('match_event_ledger_seq') AS seq;")
    const val = Number(res?.rows?.[0]?.seq)
    if (Number.isFinite(val) && val > 0) return val
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'match_event_ledger_seq is unavailable (no Postgres pool). Refusing to derive sequence numbers in application memory in production.',
    )
  }
  const latest = await payload
    .find({
      collection: 'match-event-ledger' as any,
      sort: '-seq',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const prev = Number((latest?.docs?.[0] as any)?.seq ?? 0)
  return prev + 1
}

/**
 * Rule 2 (Atomic): Runs `fn` inside a Payload DB transaction when supported by the adapter,
 * rolling back automatically if any write inside `fn` throws.
 */
export async function runInAtomicTransaction<T>(
  payload: Payload,
  fn: (reqContext: { transactionID?: string | number }) => Promise<T>,
): Promise<T> {
  const db: any = (payload as any)?.db
  if (typeof db?.beginTransaction === 'function') {
    const transactionID = await db.beginTransaction()
    try {
      const result = await fn({ transactionID })
      if (typeof db.commitTransaction === 'function') {
        await db.commitTransaction(transactionID)
      }
      return result
    } catch (err) {
      if (typeof db.rollbackTransaction === 'function') {
        await db.rollbackTransaction(transactionID).catch(() => {})
      }
      throw err
    }
  }
  return fn({})
}

export async function enqueueOutboxEvent(
  payload: Payload,
  input: {
    eventType: string
    topic: string
    aggregateId: string | number
    data: Record<string, any>
    idempotencyKey?: string
    transactionID?: string | number
  },
): Promise<void> {
  const key =
    input.idempotencyKey ||
    crypto
      .createHash('sha256')
      .update(`${input.eventType}:${String(input.aggregateId)}:${JSON.stringify(input.data)}`)
      .digest('hex')
  const existing = await payload
    .find({
      collection: 'outbox-events' as any,
      where: { idempotencyKey: { equals: key } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      ...(input.transactionID ? { req: { transactionID: input.transactionID } as any } : {}),
    })
    .catch(() => null)
  if (existing?.docs?.length) return
  await payload.create({
    collection: 'outbox-events' as any,
    data: {
      idempotencyKey: key,
      eventType: input.eventType,
      topic: input.topic,
      aggregateId: String(input.aggregateId),
      payload: input.data,
      status: 'pending',
      attempts: 0,
    } as any,
    overrideAccess: true,
    ...(input.transactionID ? { req: { transactionID: input.transactionID } as any } : {}),
  })
}

/**
 * Apply a single-sided credit adjustment to a user or competition balance and
 * record it in the append-only `credit-seat-ledger`.
 *
 * Hardened: runs the balance update and the ledger row inside one transaction
 * and no longer swallows a failed ledger write. If the ledger write fails, the
 * balance update rolls back and the caller sees the error.
 */
export async function persistCreditAdjustment(
  payload: Payload,
  params: {
    targetCollection: 'users' | 'agent-competitions'
    targetId: string | number
    delta: number
    entryType: CreditEntryType
    correlationId: string
    idempotencyKey: string
    actorId?: string | number | null
    agentMatchId?: string | number | null
    transactionID?: string | number
  },
): Promise<{ balanceAfter: number }> {
  if (!Number.isInteger(params.delta) || params.delta === 0) {
    throw new Error('Exact non-zero integer delta required for credit ledger adjustment.')
  }

  return runInAtomicTransaction(payload, async (tx) => {
    const transactionID = params.transactionID ?? tx.transactionID
    const reqOpts = transactionID ? { req: { transactionID } as any } : {}
    const doc: any = await payload
      .findByID({
        collection: params.targetCollection,
        id: params.targetId,
        depth: 0,
        overrideAccess: true,
        ...reqOpts,
      })
      .catch(() => null)
    const curBal = Math.max(0, Math.floor(Number(doc?.creditBalance ?? 0)))
    const nextBal = Math.max(0, curBal + params.delta)
    if (doc) {
      await payload.update({
        collection: params.targetCollection,
        id: params.targetId,
        data: { creditBalance: nextBal } as any,
        overrideAccess: true,
        ...reqOpts,
      })
    }

    // Lazy import avoids a circular module graph (creditLedger -> ledger -> creditLedger).
    const { nextCreditLedgerSeq } = await import('./creditLedger')
    const seq = await nextCreditLedgerSeq(payload)
    const acct = `${params.targetCollection === 'users' ? 'user' : 'comp'}:${params.targetId}`

    // No `.catch(() => {})`: a failed ledger write must abort the transaction.
    await payload.create({
      collection: 'credit-seat-ledger' as any,
      data: {
        seq,
        idempotencyKey: params.idempotencyKey,
        correlationId: params.correlationId,
        accountKey: acct,
        counterpartyKey: 'treasury:platform',
        entryType: params.entryType,
        delta: params.delta,
        balanceAfter: nextBal,
        ...(params.targetCollection === 'agent-competitions'
          ? { agentCompetition: params.targetId }
          : {}),
        ...(params.agentMatchId ? { agentMatch: params.agentMatchId } : {}),
        ...(params.actorId ? { actor: params.actorId } : {}),
        recordedAt: new Date().toISOString(),
      } as any,
      overrideAccess: true,
      ...reqOpts,
    })

    return { balanceAfter: nextBal }
  })
}
