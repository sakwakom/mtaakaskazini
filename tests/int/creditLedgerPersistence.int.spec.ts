/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  postCreditTransfer,
  getCreditBalance,
  verifyCreditLedgerBalanced,
} from '@/lib/dataEngine/creditLedger'

/**
 * In-memory fake of the Payload surface used by the ledger. It enforces the
 * `credit-seat-ledger` unique(idempotencyKey) constraint and append-only
 * semantics so the property tests exercise the real repository logic.
 */
function makeFakePayload() {
  const rows: any[] = []
  const keys = new Set<string>()
  let txDepth = 0
  let snapshot: any[] = []

  const payload: any = {
    db: {
      async beginTransaction() {
        txDepth++
        snapshot = [...rows]
        return `tx-${txDepth}`
      },
      async commitTransaction() {
        txDepth--
      },
      async rollbackTransaction() {
        rows.length = 0
        rows.push(...snapshot)
        keys.clear()
        for (const r of rows) keys.add(r.idempotencyKey)
        txDepth--
      },
      pool: {
        seqCounter: 0,
        locks: [] as string[],
        async query(sql: string, params?: unknown[]) {
          if (sql.includes('CREATE SEQUENCE')) return { rows: [] }
          if (sql.includes('pg_advisory_xact_lock')) {
            this.locks.push(String(params?.[0] ?? ''))
            return { rows: [] }
          }
          if (sql.includes('nextval') && sql.includes('generate_series')) {
            const count = Math.max(1, Number(params?.[0] ?? 1))
            const out: { seq: number }[] = []
            for (let i = 0; i < count; i++) {
              this.seqCounter += 1
              out.push({ seq: this.seqCounter })
            }
            return { rows: out }
          }
          if (sql.includes('nextval')) {
            this.seqCounter += 1
            return { rows: [{ seq: this.seqCounter }] }
          }
          if (sql.includes('SUM("delta")') && sql.includes('"account_key" = $1')) {
            const acct = String(params?.[0] ?? '')
            const sum = rows
              .filter((r) => r.accountKey === acct)
              .reduce((s, r) => s + Number(r.delta ?? 0), 0)
            return { rows: [{ balance: sum }] }
          }
          if (sql.includes('SUM("delta")')) {
            const net = rows.reduce((s, r) => s + Number(r.delta ?? 0), 0)
            return { rows: [{ net }] }
          }
          return { rows: [] }
        },
      },
    },
    async find({ where }: any) {
      if (where?.idempotencyKey?.in) {
        const wanted = new Set(where.idempotencyKey.in as string[])
        return { docs: rows.filter((r) => wanted.has(r.idempotencyKey)) }
      }
      if (where?.accountKey?.equals) {
        return { docs: rows.filter((r) => r.accountKey === where.accountKey.equals) }
      }
      return { docs: [...rows] }
    },
    async create({ data }: any) {
      if (keys.has(data.idempotencyKey)) {
        const err: any = new Error('duplicate key value violates unique constraint')
        err.code = '23505'
        throw err
      }
      keys.add(data.idempotencyKey)
      rows.push({ ...data })
      return { ...data }
    },
  }
  return { payload, rows }
}

function createRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s += 0x6d2b79f5
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const randInt = (rng: () => number, min: number, max: number) =>
  Math.floor(rng() * (max - min + 1)) + min

describe('Credit ledger persistence invariants', () => {
  beforeEach(() => {
    process.env.ENABLE_CREDITS = 'true'
  })

  it('a transfer writes exactly two rows that sum to zero', async () => {
    const { payload, rows } = makeFakePayload()
    // Seed the from-account with a grant so it has balance.
    await postCreditTransfer(payload, {
      idempotencyKey: 'seed-1',
      correlationId: 'c-seed',
      fromAccount: 'treasury:platform',
      toAccount: 'comp:1',
      entryType: 'credit_grant',
      amount: 100,
      allowNegativeFrom: true,
    })
    const before = rows.length
    const res = await postCreditTransfer(payload, {
      idempotencyKey: 'res-1',
      correlationId: 'c-1',
      fromAccount: 'comp:1',
      toAccount: 'escrow:matches',
      entryType: 'reserve_match',
      amount: 3,
    })
    expect(res.applied).toBe(true)
    expect(rows.length).toBe(before + 2)
    const pair = rows.slice(-2)
    expect(pair.reduce((s, r) => s + r.delta, 0)).toBe(0)
    expect(pair[0].seq + 1).toBe(pair[1].seq)
    expect(await verifyCreditLedgerBalanced(payload)).toBe(true)
  })

  it('replaying the same idempotency key applies exactly once', async () => {
    const { payload, rows } = makeFakePayload()
    await postCreditTransfer(payload, {
      idempotencyKey: 'seed',
      correlationId: 'c',
      fromAccount: 'treasury:platform',
      toAccount: 'comp:1',
      entryType: 'credit_grant',
      amount: 50,
      allowNegativeFrom: true,
    })
    const first = await postCreditTransfer(payload, {
      idempotencyKey: 'k',
      correlationId: 'c',
      fromAccount: 'comp:1',
      toAccount: 'escrow:matches',
      entryType: 'reserve_match',
      amount: 5,
    })
    const lenAfterFirst = rows.length
    for (let i = 0; i < 10; i++) {
      const again = await postCreditTransfer(payload, {
        idempotencyKey: 'k',
        correlationId: 'c',
        fromAccount: 'comp:1',
        toAccount: 'escrow:matches',
        entryType: 'reserve_match',
        amount: 5,
      })
      expect(again.applied).toBe(false)
    }
    expect(rows.length).toBe(lenAfterFirst)
    expect(first.applied).toBe(true)
  })

  it('property: random transfer sequences preserve zero-sum, non-negative, monotonic seq', async () => {
    const rng = createRng(20261211)
    const accounts = ['treasury:platform', 'comp:1', 'comp:2', 'escrow:matches', 'user:1']
    for (let trial = 0; trial < 25; trial++) {
      const { payload, rows } = makeFakePayload()
      const applied: string[] = []
      for (let step = 0; step < 25; step++) {
        const from = accounts[randInt(rng, 0, accounts.length - 1)]
        let to = accounts[randInt(rng, 0, accounts.length - 1)]
        if (to === from) to = accounts[(accounts.indexOf(from) + 1) % accounts.length]
        const amount = randInt(rng, 1, 20)
        const key = `t${trial}-s${step}`
        const fromBal = await getCreditBalance(payload, from)
        const isTreasury = from === 'treasury:platform'
        if (!isTreasury && amount > fromBal) {
          await expect(
            postCreditTransfer(payload, {
              idempotencyKey: key,
              correlationId: `c${step}`,
              fromAccount: from,
              toAccount: to,
              entryType: 'reserve_match',
              amount,
            }),
          ).rejects.toThrow(/Insufficient balance/)
          continue
        }
        // Occasionally replay a previously applied key.
        const useKey =
          applied.length > 0 && rng() < 0.2 ? applied[randInt(rng, 0, applied.length - 1)] : key
        const res = await postCreditTransfer(payload, {
          idempotencyKey: useKey,
          correlationId: `c${step}`,
          fromAccount: from,
          toAccount: to,
          entryType: 'reserve_match',
          amount,
          allowNegativeFrom: isTreasury,
        })
        if (res.applied) applied.push(useKey)
      }
      // Invariants over the final ledger.
      const total = rows.reduce((s, r) => s + r.delta, 0)
      expect(total).toBe(0)
      const seqs = rows.map((r) => r.seq)
      for (let i = 1; i < seqs.length; i++) expect(seqs[i]).toBeGreaterThan(seqs[i - 1])
      // Non-negative balances for every non-treasury account.
      for (const acct of accounts) {
        if (acct === 'treasury:platform') continue
        expect(await getCreditBalance(payload, acct)).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('refuses to derive a sequence in production when no Postgres pool exists', async () => {
    const { payload } = makeFakePayload()
    payload.db.pool = undefined
    // @types/node types `process.env.NODE_ENV` as readonly. Cast once at the
    // mutation site — this is a test-only override, restored in `finally`.
    const mutableEnv = process.env as Record<string, string | undefined>
    const prev = mutableEnv.NODE_ENV
    mutableEnv.NODE_ENV = 'production'
    try {
      await expect(
        postCreditTransfer(payload, {
          idempotencyKey: 'p',
          correlationId: 'p',
          fromAccount: 'treasury:platform',
          toAccount: 'comp:1',
          entryType: 'credit_grant',
          amount: 1,
          allowNegativeFrom: true,
        }),
      ).rejects.toThrow(/Refusing to derive sequence/)
    } finally {
      mutableEnv.NODE_ENV = prev
    }
  })
})
