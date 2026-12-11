/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it } from 'vitest'
import { nextMonotonicAuditSeq } from '@/lib/importer/ledger'

function payloadWithPool(initialCounter = 1000) {
  let counter = initialCounter
  const payload: any = {
    db: {
      pool: {
        async query(sql: string) {
          if (sql.includes('CREATE SEQUENCE')) return { rows: [] }
          if (sql.includes('nextval')) {
            counter++
            return { rows: [{ seq: counter }] }
          }
          return { rows: [] }
        },
      },
    },
    async find() {
      return { docs: [{ sequenceNumber: 100 }] }
    },
  }
  return payload
}

function payloadWithoutPool(maxExisting: number) {
  return {
    db: {},
    async find() {
      return { docs: [{ sequenceNumber: maxExisting }] }
    },
  } as any
}

describe('nextMonotonicAuditSeq — IMP-01', () => {
  it('uses the Postgres sequence when a runner is available', async () => {
    const payload = payloadWithPool(1000)
    const first = await nextMonotonicAuditSeq(payload)
    const second = await nextMonotonicAuditSeq(payload)
    // max existing is 100 → fallback would return 101, 101.
    // The sequence path returns 1001, 1002.
    expect(first).toBe(1001)
    expect(second).toBe(1002)
    expect(second).toBeGreaterThan(first)
  })

  it('property: N concurrent calls produce N distinct values', async () => {
    const payload = payloadWithPool(0)
    const results = await Promise.all(
      Array.from({ length: 20 }, () => nextMonotonicAuditSeq(payload)),
    )
    expect(new Set(results).size).toBe(results.length)
  })

  it('fails closed in production when no Postgres runner is available', async () => {
    const payload = payloadWithoutPool(100)
    const env = process.env as Record<string, string | undefined>
    const prev = env.NODE_ENV
    env.NODE_ENV = 'production'
    try {
      await expect(nextMonotonicAuditSeq(payload)).rejects.toThrow(/Refusing to derive sequence/)
    } finally {
      env.NODE_ENV = prev
    }
  })

  it('falls back to max + 1 in development', async () => {
    const payload = payloadWithoutPool(100)
    const env = process.env as Record<string, string | undefined>
    const prev = env.NODE_ENV
    env.NODE_ENV = 'development'
    try {
      expect(await nextMonotonicAuditSeq(payload)).toBe(101)
    } finally {
      env.NODE_ENV = prev
    }
  })
})
