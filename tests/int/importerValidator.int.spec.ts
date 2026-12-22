/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi } from 'vitest'
import { validateResolvedSheet } from '@/lib/importer/validator'
import { applyLineupImport } from '@/lib/importer/persistence'
import type { ResolvedRow } from '@/lib/importer/types'
import { normalizeBatchEntries, parseCliArgs } from '../../scripts/apply-image-lineups.mjs'

function makeRow(overrides: Partial<ResolvedRow> & { rowIndex: number }): ResolvedRow {
  const rawName = overrides.rawName ?? `Player ${overrides.rowIndex} Test`
  return {
    section: 'starter',
    rawLine: rawName,
    rawName,
    normalizedName: rawName.toLowerCase(),
    shirtNumber: overrides.rowIndex,
    role: 'none',
    positionHint: overrides.rowIndex === 1 ? 'GK' : null,
    status: 'matched',
    selectedPlayerId: 100 + overrides.rowIndex,
    approvedCreate: false,
    candidates: [],
    warnings: [],
    errors: [],
    ...overrides,
  }
}

function makeFootball11Rows(): ResolvedRow[] {
  const starters = Array.from({ length: 11 }, (_, i) =>
    makeRow({
      rowIndex: i + 1,
      rawName: `Starter Name ${i + 1}`,
      shirtNumber: i + 1,
      positionHint: i === 0 ? 'GK' : null,
    }),
  )
  const sub = makeRow({
    rowIndex: 12,
    section: 'substitute',
    rawName: 'Bench Player One',
    shirtNumber: 12,
    positionHint: null,
  })
  return [...starters, sub]
}

describe('Importer Validator — Shirt Bounds, Duplicate Creates, GK Ordering', () => {
  it('accepts shirts 1..200 and rejects out-of-range or non-integer shirts', () => {
    const valid = makeFootball11Rows()
    valid[0].shirtNumber = 1
    valid[10].shirtNumber = 200
    expect(
      validateResolvedSheet({ rows: valid, comp: { lineupFormat: 'football-11' }, sportSlug: 'football' })
        .canMarkComplete,
    ).toBe(true)

    for (const bad of [0, -5, 201, 10.5]) {
      const rows = makeFootball11Rows()
      rows[2].shirtNumber = bad
      const res = validateResolvedSheet({
        rows,
        comp: { lineupFormat: 'football-11' },
        sportSlug: 'football',
      })
      expect(res.canMarkComplete).toBe(false)
      expect(res.blockingErrors.some((e) => e.includes('invalid shirt number'))).toBe(true)
    }
  })

  it('blocks duplicate approvedCreate names (case & accent insensitive) and placeholders', () => {
    const rows = makeFootball11Rows()
    rows[3] = makeRow({
      rowIndex: 4,
      rawName: 'José Omondi',
      selectedPlayerId: null,
      approvedCreate: true,
      shirtNumber: 4,
    })
    rows[4] = makeRow({
      rowIndex: 5,
      rawName: 'jose omondi',
      selectedPlayerId: null,
      approvedCreate: true,
      shirtNumber: 5,
    })
    rows[5] = makeRow({
      rowIndex: 6,
      rawName: 'TBD',
      selectedPlayerId: null,
      approvedCreate: true,
      shirtNumber: 6,
    })

    const res = validateResolvedSheet({
      rows,
      comp: { lineupFormat: 'football-11' },
      sportSlug: 'football',
    })
    expect(res.canMarkComplete).toBe(false)
    expect(res.blockingErrors.some((e) => e.includes('Duplicate new player name'))).toBe(true)
    expect(res.blockingErrors.some((e) => e.includes('placeholder'))).toBe(true)
  })

  it('warns when GK is not starter #1 and blocks multiple GK-tagged starters', () => {
    const misordered = makeFootball11Rows()
    misordered[0].positionHint = null
    misordered[4].positionHint = 'GK'
    const wRes = validateResolvedSheet({
      rows: misordered,
      comp: { lineupFormat: 'football-11' },
      sportSlug: 'football',
    })
    expect(wRes.canMarkComplete).toBe(true)
    expect(wRes.warnings.some((w) => w.includes('starter #5 instead of #1'))).toBe(true)

    const twoGks = makeFootball11Rows()
    twoGks[0].positionHint = 'GK'
    twoGks[1].positionHint = 'GK'
    const bRes = validateResolvedSheet({
      rows: twoGks,
      comp: { lineupFormat: 'football-11' },
      sportSlug: 'football',
    })
    expect(bRes.canMarkComplete).toBe(false)
    expect(bRes.blockingErrors.some((e) => e.includes('Multiple starters are tagged as GK'))).toBe(true)
  })

  it('persistence respects explicit non-first GK row and returns revision', async () => {
    let savedLineup: any = null
    const payload: any = {
      db: {
        beginTransaction: vi.fn(async () => 'tx-gk'),
        commitTransaction: vi.fn(async () => {}),
        rollbackTransaction: vi.fn(async () => {}),
        pool: { query: vi.fn(async () => ({ rows: [{ seq: 7 }] })) },
      },
      find: vi.fn(async () => ({ docs: [] })),
      create: vi.fn(async ({ collection, data }: any) => {
        if (collection === 'lineups') {
          savedLineup = { id: 42, ...data }
          return savedLineup
        }
        return { id: 99, ...data }
      }),
    }

    const rows = makeFootball11Rows()
    rows[0].positionHint = null
    rows[4].positionHint = 'GK'
    const expectedGkId = rows[4].selectedPlayerId

    const result = await applyLineupImport({
      payload,
      user: { id: 1, role: 'admin' },
      matchId: 700,
      side: 'home',
      teamId: 10,
      teamGender: 'male',
      formatValue: 'football-11',
      rawInput: 'sheet',
      rows,
      markComplete: true,
    })

    expect(result.status).toBe('committed')
    if (result.status === 'committed') {
      expect(result.revision).toBe(1)
    }
    expect(savedLineup.goalkeeper).toBe(expectedGkId)
    expect(savedLineup.starting.some((s: any) => s.player === expectedGkId)).toBe(false)
  })

  it('persistence replays prior audit on Postgres 23505 unique violation', async () => {
    const priorAudit = {
      id: 55,
      sequenceNumber: 12,
      lineup: 88,
      ledger: { totalParsed: 1, created: 0, updated: 0, unchanged: 1, rejected: 0, balanced: true, entries: [] },
    }
    let findAuditCalls = 0
    const payload: any = {
      db: {
        beginTransaction: vi.fn(async () => 'tx-dup'),
        commitTransaction: vi.fn(async () => {}),
        rollbackTransaction: vi.fn(async () => {}),
        pool: { query: vi.fn(async () => ({ rows: [{ seq: 13 }] })) },
      },
      find: vi.fn(async ({ collection }: any) => {
        if (collection === 'import-audits') {
          findAuditCalls += 1
          return { docs: findAuditCalls === 1 ? [] : [priorAudit] }
        }
        return { docs: [] }
      }),
      create: vi.fn(async ({ collection }: any) => {
        if (collection === 'import-audits') {
          const err: any = new Error('duplicate key value violates unique constraint')
          err.code = '23505'
          throw err
        }
        return { id: 88, revision: 1 }
      }),
    }

    const res = await applyLineupImport({
      payload,
      user: { id: 1, role: 'admin' },
      matchId: 701,
      side: 'away',
      teamId: 10,
      teamGender: 'male',
      formatValue: 'football-11',
      rawInput: 'single',
      rows: [makeRow({ rowIndex: 1 })],
      markComplete: false,
    })

    expect(res.status).toBe('committed')
    if (res.status === 'committed') {
      expect(res.idempotentReplay).toBe(true)
      expect(res.auditId).toBe(55)
      expect(res.sequenceNumber).toBe(12)
      expect(res.lineupId).toBe(88)
    }
  })

  it('CLI helper defaults to dry-run and rejects duplicate sheets and placeholders', () => {
    expect(parseCliArgs(['--input=foo.json'])).toEqual({
      input: 'foo.json',
      apply: false,
      complete: false,
    })
    expect(parseCliArgs(['--input=foo.json', '--apply', '--complete'])).toEqual({
      input: 'foo.json',
      apply: true,
      complete: true,
    })

    const bad = normalizeBatchEntries([
      { matchId: 1, side: 'home', starters: ['TBD'], subs: [] },
      { matchId: 1, side: 'home', starters: ['Alpha One'], subs: [] },
    ])
    expect(bad.errors.some((e: string) => e.includes('placeholder'))).toBe(true)
    expect(bad.errors.some((e: string) => e.includes('Duplicate (matchId, side)'))).toBe(true)
  })
})
