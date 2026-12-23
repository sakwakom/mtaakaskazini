/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import {
  runInAtomicTransaction,
  type CreditEntryType,
  type CreditLedgerRow,
  type CreditPostingInput,
} from './ledger'

export class CreditLedgerDisabledError extends Error {
  constructor() {
    super('Credit ledger is disabled. Set ENABLE_CREDITS=true to use credit transfers.')
    this.name = 'CreditLedgerDisabledError'
  }
}

export class CreditLedgerIdempotencyConflict extends Error {
  constructor(key: string) {
    super(`Idempotency key already used with a different payload: ${key}`)
    this.name = 'CreditLedgerIdempotencyConflict'
  }
}

function assertCreditsEnabled(): void {
  if (process.env.ENABLE_CREDITS !== 'true') throw new CreditLedgerDisabledError()
}

let creditSeqEnsured = false

function resolveQueryable(
  payload: Payload,
  transactionID?: string | number,
): { query: (sql: string, params?: unknown[]) => Promise<{ rows?: any[] }> } | null {
  const db: any = (payload as any)?.db
  const txSession = transactionID && db?.sessions ? db.sessions[transactionID] : null
  if (txSession && typeof txSession.query === 'function') return txSession
  if (db?.pool && typeof db.pool.query === 'function') return db.pool
  return null
}

/**
 * Allocates `count` strictly monotonic sequence values atomically from Postgres
 * using `generate_series(1, $1)`. Never falls back to `max(seq) + 1` in production.
 */
export async function nextCreditLedgerSeqBatch(
  payload: Payload,
  count: number,
  transactionID?: string | number,
): Promise<number[]> {
  const safeCount = Math.max(0, Math.floor(count))
  if (safeCount === 0) return []
  const queryable = resolveQueryable(payload, transactionID)
  if (queryable) {
    const querySeqs = async (): Promise<number[]> => {
      const res = await queryable.query(
        "SELECT nextval('credit_seat_ledger_seq') AS seq FROM generate_series(1, $1);",
        [safeCount],
      )
      const vals = (res?.rows ?? [])
        .map((r: any) => Number(r.seq))
        .filter((n: number) => Number.isFinite(n) && n > 0)
      if (vals.length === safeCount) return vals
      throw new Error('credit_seat_ledger_seq returned an unexpected sequence count.')
    }
    try {
      return await querySeqs()
    } catch (err: any) {
      const code = String(err?.code ?? err?.cause?.code ?? '')
      const msg = String(err?.message ?? '')
      if (!creditSeqEnsured && (code === '42P01' || /does not exist/i.test(msg))) {
        await queryable.query(
          'CREATE SEQUENCE IF NOT EXISTS credit_seat_ledger_seq START 1 INCREMENT 1;',
        )
        creditSeqEnsured = true
        return querySeqs()
      }
      throw err
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'credit_seat_ledger_seq is unavailable (no Postgres pool). Refusing to derive sequence numbers in application memory in production.',
    )
  }
  // Dev/test only: derive from the current max when no pool exists.
  const latest = await payload
    .find({
      collection: 'credit-seat-ledger' as any,
      sort: '-seq',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const base = Number((latest?.docs?.[0] as any)?.seq ?? 0)
  return Array.from({ length: safeCount }, (_, i) => base + i + 1)
}

/**
 * Dedicated Postgres sequence for the credit ledger. Never falls back to
 * `max(seq) + 1` in production — that read-then-write is race-prone.
 */
export async function nextCreditLedgerSeq(
  payload: Payload,
  transactionID?: string | number,
): Promise<number> {
  const [seq] = await nextCreditLedgerSeqBatch(payload, 1, transactionID)
  return seq
}

async function lockAccountsInOrder(
  payload: Payload,
  accounts: string[],
  transactionID?: string | number,
): Promise<void> {
  const queryable = resolveQueryable(payload, transactionID)
  if (!queryable) return
  // Deterministic lexical lock ordering prevents AB/BA deadlocks under concurrent transfers.
  const ordered = Array.from(new Set(accounts)).sort()
  for (const acct of ordered) {
    await queryable.query('SELECT pg_advisory_xact_lock(hashtext($1));', [
      `credit_seat_ledger:${acct}`,
    ])
  }
}

async function findRowsByIdempotencyPrefix(
  payload: Payload,
  key: string,
  req?: { transactionID?: string | number },
): Promise<CreditLedgerRow[]> {
  const res = await payload.find({
    collection: 'credit-seat-ledger' as any,
    where: { idempotencyKey: { in: [`${key}:debit`, `${key}:credit`] } },
    limit: 2,
    depth: 0,
    overrideAccess: true,
    ...(req?.transactionID ? { req: { transactionID: req.transactionID } as any } : {}),
  })
  return (res.docs as any[]).map(toRow)
}

function toRow(d: any): CreditLedgerRow {
  return {
    seq: Number(d.seq),
    idempotencyKey: d.idempotencyKey,
    correlationId: d.correlationId,
    accountKey: d.accountKey,
    counterpartyKey: d.counterpartyKey,
    entryType: d.entryType as CreditEntryType,
    delta: Number(d.delta),
    balanceAfter: Number(d.balanceAfter),
    recordedAt: d.recordedAt,
  }
}

async function balanceOf(
  payload: Payload,
  accountKey: string,
  req?: { transactionID?: string | number },
): Promise<number> {
  const queryable = resolveQueryable(payload, req?.transactionID)
  if (queryable) {
    const res = await queryable.query(
      'SELECT COALESCE(SUM("delta"), 0)::bigint AS balance FROM "credit_seat_ledger" WHERE "account_key" = $1;',
      [accountKey],
    )
    const raw = res?.rows?.[0]?.balance
    const parsed = Number(raw ?? 0)
    if (!Number.isSafeInteger(parsed)) {
      throw new Error(`Invalid integer balance returned for ${accountKey}: ${String(raw)}`)
    }
    return parsed
  }
  const res = await payload.find({
    collection: 'credit-seat-ledger' as any,
    where: { accountKey: { equals: accountKey } },
    pagination: false,
    depth: 0,
    overrideAccess: true,
    ...(req?.transactionID ? { req: { transactionID: req.transactionID } as any } : {}),
  })
  return (res.docs as any[]).reduce((sum, d) => sum + Number(d.delta ?? 0), 0)
}

/**
 * Atomic, idempotent, double-entry transfer. Writes exactly two rows
 * (`:debit` and `:credit`) that sum to zero, inside one transaction, with
 * deterministic account-level advisory locks and batched Postgres sequence allocation.
 */
export async function postCreditTransfer(
  payload: Payload,
  input: CreditPostingInput & { allowNegativeFrom?: boolean },
): Promise<{ applied: boolean; rows: CreditLedgerRow[] }> {
  assertCreditsEnabled()
  if (!input.idempotencyKey || !input.correlationId) {
    throw new Error('idempotencyKey and correlationId are required')
  }
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error(`Exact positive integer amount required; got ${input.amount}`)
  }
  if (input.fromAccount === input.toAccount) {
    throw new Error('fromAccount and toAccount must differ')
  }

  return runInAtomicTransaction(payload, async (tx) => {
    await lockAccountsInOrder(payload, [input.fromAccount, input.toAccount], tx.transactionID)

    const existing = await findRowsByIdempotencyPrefix(payload, input.idempotencyKey, tx)
    if (existing.length > 0) return { applied: false, rows: existing }

    const fromBal = await balanceOf(payload, input.fromAccount, tx)
    const nextFrom = fromBal - input.amount
    if (!input.allowNegativeFrom && nextFrom < 0) {
      throw new Error(
        `Insufficient balance on ${input.fromAccount}: have ${fromBal}, need ${input.amount}`,
      )
    }
    const toBal = await balanceOf(payload, input.toAccount, tx)
    const nextTo = toBal + input.amount

    const [seq1, seq2] = await nextCreditLedgerSeqBatch(payload, 2, tx.transactionID)
    const now = new Date().toISOString()
    const req = tx.transactionID ? { req: { transactionID: tx.transactionID } as any } : {}

    const debit = {
      seq: seq1,
      idempotencyKey: `${input.idempotencyKey}:debit`,
      correlationId: input.correlationId,
      accountKey: input.fromAccount,
      counterpartyKey: input.toAccount,
      entryType: input.entryType,
      delta: -input.amount,
      balanceAfter: nextFrom,
      ...(input.actorId ? { actor: input.actorId } : {}),
      ...(input.agentCompetitionId ? { agentCompetition: input.agentCompetitionId } : {}),
      ...(input.agentMatchId ? { agentMatch: input.agentMatchId } : {}),
      recordedAt: now,
    }
    const credit = {
      seq: seq2,
      idempotencyKey: `${input.idempotencyKey}:credit`,
      correlationId: input.correlationId,
      accountKey: input.toAccount,
      counterpartyKey: input.fromAccount,
      entryType: input.entryType,
      delta: input.amount,
      balanceAfter: nextTo,
      ...(input.actorId ? { actor: input.actorId } : {}),
      ...(input.agentCompetitionId ? { agentCompetition: input.agentCompetitionId } : {}),
      ...(input.agentMatchId ? { agentMatch: input.agentMatchId } : {}),
      recordedAt: now,
    }

    try {
      const createdDebit = await payload.create({
        collection: 'credit-seat-ledger' as any,
        data: debit as any,
        overrideAccess: true,
        ...req,
      })
      const createdCredit = await payload.create({
        collection: 'credit-seat-ledger' as any,
        data: credit as any,
        overrideAccess: true,
        ...req,
      })
      return { applied: true, rows: [toRow(createdDebit), toRow(createdCredit)] }
    } catch (err: any) {
      // A concurrent writer may have won the unique(idempotencyKey) race.
      const code = String(err?.code ?? err?.cause?.code ?? '')
      if (code === '23505' || /duplicate key|unique/i.test(String(err?.message ?? ''))) {
        const raced = await findRowsByIdempotencyPrefix(payload, input.idempotencyKey, tx)
        if (raced.length > 0) return { applied: false, rows: raced }
        throw new CreditLedgerIdempotencyConflict(input.idempotencyKey)
      }
      throw err
    }
  })
}

export async function getCreditBalance(payload: Payload, accountKey: string): Promise<number> {
  assertCreditsEnabled()
  return balanceOf(payload, accountKey)
}

/** True when the sum of every delta in the ledger is exactly zero (computed in SQL). */
export async function verifyCreditLedgerBalanced(payload: Payload): Promise<boolean> {
  assertCreditsEnabled()
  const queryable = resolveQueryable(payload)
  if (queryable) {
    const res = await queryable.query(
      'SELECT COALESCE(SUM("delta"), 0)::bigint AS net FROM "credit_seat_ledger";',
    )
    return Number(res?.rows?.[0]?.net ?? 0) === 0
  }
  const res = await payload.find({
    collection: 'credit-seat-ledger' as any,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const net = (res.docs as any[]).reduce((sum, d) => sum + Number(d.delta ?? 0), 0)
  return net === 0
}
