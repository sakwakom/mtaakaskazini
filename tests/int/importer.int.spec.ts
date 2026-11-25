import { describe, it, expect, vi, beforeEach } from 'vitest'
import { applyLineupImport } from '@/lib/importer/persistence'
import { withRetry, ImporterTimeoutError } from '@/lib/importer/resilience'
import { ImportAudits } from '@/collections/ImportAudits'
import type { ResolvedRow } from '@/lib/importer/types'

function createMockPayload() {
  const state = {
    squadPlayers: [
      { id: 101, name: 'Tom Ikara', shirtNumber: 23, team: 11, gender: 'male', aliases: [] },
    ] as any[],
    lineups: [] as any[],
    audits: [] as any[],
    seq: 0,
    rolledBack: false,
    committed: false,
  }

  const payload: any = {
    db: {
      beginTransaction: vi.fn(async () => 'tx-1'),
      commitTransaction: vi.fn(async () => {
        state.committed = true
      }),
      rollbackTransaction: vi.fn(async () => {
        state.rolledBack = true
        // Simulate DB rollback undoing uncommitted writes
        state.squadPlayers = state.squadPlayers.filter((p) => p._committed !== false)
        state.lineups = state.lineups.filter((l) => l._committed !== false)
      }),
      pool: {
        query: vi.fn(async (sql: string) => {
          if (sql.includes('nextval')) {
            state.seq += 1
            return { rows: [{ seq: state.seq }] }
          }
          return { rows: [] }
        }),
      },
    },
    find: vi.fn(async ({ collection, where }: any) => {
      if (collection === 'import-audits') {
        const key = where?.idempotencyKey?.equals
        const docs = key ? state.audits.filter((a) => a.idempotencyKey === key) : state.audits
        return { docs }
      }
      if (collection === 'lineups') {
        const docs = state.lineups.filter(
          (l) =>
            String(l.match) === String(where?.and?.[0]?.match?.equals) &&
            l.side === where?.and?.[1]?.side?.equals,
        )
        return { docs }
      }
      return { docs: [] }
    }),
    findByID: vi.fn(async ({ collection, id }: any) => {
      if (collection === 'squad-players') {
        return state.squadPlayers.find((p) => String(p.id) === String(id)) ?? null
      }
      return null
    }),
    create: vi.fn(async ({ collection, data }: any) => {
      if (collection === 'squad-players') {
        if (String(data.name).includes('FAIL_TX')) {
          throw new Error('Simulated DB constraint failure on player #15')
        }
        const doc = { id: state.squadPlayers.length + 200, ...data, _committed: false }
        state.squadPlayers.push(doc)
        return doc
      }
      if (collection === 'lineups') {
        const doc = { id: state.lineups.length + 1, ...data, _committed: false }
        state.lineups.push(doc)
        return doc
      }
      if (collection === 'import-audits') {
        const doc = { id: state.audits.length + 1, ...data }
        state.audits.push(doc)
        return doc
      }
      return { id: 1, ...data }
    }),
    update: vi.fn(async ({ collection, id, data }: any) => {
      if (collection === 'lineups') {
        const idx = state.lineups.findIndex((l) => String(l.id) === String(id))
        state.lineups[idx] = { ...state.lineups[idx], ...data }
        return state.lineups[idx]
      }
      return { id, ...data }
    }),
  }

  return { payload, state }
}

const sampleRows: ResolvedRow[] = [
  {
    rowIndex: 1,
    section: 'starter',
    rawLine: '23. Ikaara',
    rawName: 'Ikaara',
    normalizedName: 'ikaara',
    shirtNumber: 23,
    role: 'none',
    status: 'matched',
    selectedPlayerId: 101,
    approvedCreate: false,
    candidates: [],
    warnings: [],
    errors: [],
  },
]

describe('Quick Lineup Importer — 5 Mandatory Verification Tests', () => {
  let ctx: ReturnType<typeof createMockPayload>

  beforeEach(() => {
    ctx = createMockPayload()
  })

  it('1. Duplicate import test: identical submission is idempotent and creates no duplicates', async () => {
    const baseArgs = {
      payload: ctx.payload,
      user: { id: 1, role: 'admin' },
      matchId: 500,
      side: 'home' as const,
      teamId: 11,
      teamGender: 'male' as const,
      formatValue: 'football-11',
      rawInput: '23. Ikaara',
      rows: sampleRows,
      markComplete: false,
    }

    const first = await applyLineupImport(baseArgs)
    const second = await applyLineupImport(baseArgs)

    expect(first.status).toBe('committed')
    expect(second.status).toBe('committed')
    if (second.status === 'committed') {
      expect(second.idempotentReplay).toBe(true)
    }
    expect(ctx.state.lineups).toHaveLength(1)
    expect(ctx.state.audits).toHaveLength(1)
  })

  it('2. Transaction rollback test: failure on later player rolls back entire import atomically', async () => {
    const failingRows: ResolvedRow[] = [
      {
        ...sampleRows[0],
        rowIndex: 1,
        selectedPlayerId: null,
        approvedCreate: true,
        rawName: 'Valid New Player',
      },
      {
        ...sampleRows[0],
        rowIndex: 2,
        selectedPlayerId: null,
        approvedCreate: true,
        rawName: 'FAIL_TX Player',
      },
    ]

    await expect(
      applyLineupImport({
        payload: ctx.payload,
        user: { id: 1, role: 'admin' },
        matchId: 501,
        side: 'home',
        teamId: 11,
        teamGender: 'male',
        formatValue: 'rugby-15',
        rawInput: '1. Valid New Player\n2. FAIL_TX Player',
        rows: failingRows,
        markComplete: false,
      }),
    ).rejects.toThrow('Simulated DB constraint failure')

    expect(ctx.state.rolledBack).toBe(true)
    expect(ctx.state.squadPlayers.some((p) => p.name === 'Valid New Player')).toBe(false)
    expect(ctx.state.lineups).toHaveLength(0)
  })

  it('3. Concurrent import conflict test: stale expectedRevision returns 409 conflict', async () => {
    ctx.state.lineups.push({
      id: 99,
      match: 502,
      side: 'away',
      revision: 3,
      complete: false,
      label: 'AFC Leopards (away)',
    })

    const res = await applyLineupImport({
      payload: ctx.payload,
      user: { id: 2, role: 'staff' },
      matchId: 502,
      side: 'away',
      teamId: 11,
      teamGender: 'male',
      formatValue: 'football-11',
      rawInput: '23. Ikaara',
      rows: sampleRows,
      markComplete: false,
      confirmReplaceExisting: true,
      expectedRevision: 2, // stale revision!
    })

    expect(res.status).toBe('conflict')
    if (res.status === 'conflict') {
      expect(res.conflict.code).toBe('CONCURRENT_MODIFICATION')
    }
  })

  it('4. Audit integrity verification test: monotonic sequence, balanced ledger, and append-only ACL', async () => {
    const r1 = await applyLineupImport({
      payload: ctx.payload,
      user: { id: 1, role: 'admin' },
      matchId: 601,
      side: 'home',
      teamId: 11,
      teamGender: 'male',
      formatValue: 'football-11',
      rawInput: '23. Ikaara',
      rows: sampleRows,
      markComplete: false,
    })

    const r2 = await applyLineupImport({
      payload: ctx.payload,
      user: { id: 1, role: 'admin' },
      matchId: 602,
      side: 'away',
      teamId: 11,
      teamGender: 'male',
      formatValue: 'football-11',
      rawInput: '23. Ikaara',
      rows: sampleRows,
      markComplete: false,
    })

    expect(r1.status === 'committed' && r2.status === 'committed').toBe(true)
    if (r1.status === 'committed' && r2.status === 'committed') {
      expect(r2.sequenceNumber).toBeGreaterThan(r1.sequenceNumber)
      expect(r2.ledger.balanced).toBe(true)
      expect(r2.ledger.created + r2.ledger.updated + r2.ledger.unchanged + r2.ledger.rejected).toBe(
        r2.ledger.totalParsed,
      )
    }

    // Verify append-only collection access rules
    expect(ImportAudits.access?.update?.({ req: { user: { role: 'admin' } } } as any)).toBe(false)
    expect(ImportAudits.access?.delete?.({ req: { user: { role: 'admin' } } } as any)).toBe(false)
  })

  it('5. Timeout and retry recovery test: transient errors retry with backoff; hung calls time out', async () => {
    let attempts = 0
    const recovered = await withRetry(
      async () => {
        attempts += 1
        if (attempts < 3) {
          const err: any = new Error('connection reset by peer')
          err.code = 'ECONNRESET'
          throw err
        }
        return 'ok'
      },
      { retries: 3, baseMs: 10, timeoutMs: 500 },
    )
    expect(recovered).toBe('ok')
    expect(attempts).toBe(3)

    await expect(
      withRetry(
        async () =>
          new Promise((resolve) => {
            setTimeout(() => resolve('late'), 200)
          }),
        { retries: 1, timeoutMs: 25, label: 'Slow query' },
      ),
    ).rejects.toBeInstanceOf(ImporterTimeoutError)
  })
})
