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

/**
 * Dedicated Postgres sequence for the credit ledger. Never falls back to
 * `max(seq) + 1` in production — that read-then-write is race-prone.
 */
export async function nextCreditLedgerSeq(payload: Payload): Promise<number> {
  const db: any = (payload as any)?.db
  const pool = db?.pool ?? db?.sessions
  if (pool && typeof pool.query === 'function') {
    const querySeq = async (): Promise<number> => {
      const res = await pool.query("SELECT nextval('credit_seat_ledger_seq') AS seq;")
      const val = Number(res?.rows?.[0]?.seq)
      if (Number.isFinite(val) && val > 0) return val
      throw new Error('credit_seat_ledger_seq returned an invalid value.')
    }
    try {
      return await querySeq()
    } catch (err: any) {
      const code = String(err?.code ?? err?.cause?.code ?? '')
      const msg = String(err?.message ?? '')
      if (!creditSeqEnsured && (code === '42P01' || /does not exist/i.test(msg))) {
        await pool.query('CREATE SEQUENCE IF NOT EXISTS credit_seat_ledger_seq START 1 INCREMENT 1;')
        creditSeqEnsured = true
        return querySeq()
      }
      throw err
    }
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'credit_seat_ledger_seq is unavailable (no Postgres pool). Refusing to derive sequence numbers in application memory in production.',
    )
  }
  // Dev/test only: derive from the current max so the ledger still works
  // without a pool. This path is never reachable in production.
  const latest = await payload
    .find({
      collection: 'credit-seat-ledger' as any,
      sort: '-seq',
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  const prev = Number((latest?.docs?.[0] as any)?.seq ?? 0)
  return prev + 1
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
 * (`:debit` and `:credit`) that sum to zero, inside one transaction.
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

    const seq1 = await nextCreditLedgerSeq(payload)
    const seq2 = seq1 + 1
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

/** True when the sum of every delta in the ledger is exactly zero. */
export async function verifyCreditLedgerBalanced(payload: Payload): Promise<boolean> {
  assertCreditsEnabled()
  const res = await payload.find({
    collection: 'credit-seat-ledger' as any,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const net = (res.docs as any[]).reduce((sum, d) => sum + Number(d.delta ?? 0), 0)
  return net === 0
}
