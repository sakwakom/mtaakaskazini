/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest'
import { CreditSeatLedger } from '@/collections/CreditSeatLedger'
import { MatchEventLedger } from '@/collections/MatchEventLedger'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { newEventUuid } from '@/lib/dataEngine/dictionary'
import {
  DoubleEntryCreditLedger,
  buildAmendmentEvent,
  computeShotXg,
  normalizeVideoTiming,
  runInAtomicTransaction,
} from '@/lib/dataEngine/ledger'
import {
  evaluateMatchVideoAccess,
  hasFeatureAccess,
  shouldAutoPublishCompetition,
} from '@/lib/dataEngine/rbacFbac'

describe('Five Ledger Rules & Five Tests', () => {
  it('1. Balanced: double-entry credit reservations, commits & refunds always sum to zero with no negative balance', () => {
    const book = new DoubleEntryCreditLedger({
      'treasury:platform': 1000,
      'comp:1': 5,
    })

    for (let i = 1; i <= 5; i++) {
      book.postPair({
        idempotencyKey: `res-${i}`,
        correlationId: `saga-${i}`,
        fromAccount: 'comp:1',
        toAccount: 'escrow:matches',
        entryType: 'reserve_match',
        amount: 1,
      })
    }

    expect(book.getBalance('comp:1')).toBe(0)
    expect(book.getBalance('escrow:matches')).toBe(5)
    expect(() =>
      book.postPair({
        idempotencyKey: 'res-overdraft',
        correlationId: 'saga-overdraft',
        fromAccount: 'comp:1',
        toAccount: 'escrow:matches',
        entryType: 'reserve_match',
        amount: 1,
      }),
    ).toThrow(/Insufficient balance/)

    // Compensating Saga refund for #5
    book.postPair({
      idempotencyKey: 'refund-5',
      correlationId: 'saga-5',
      fromAccount: 'escrow:matches',
      toAccount: 'comp:1',
      entryType: 'refund_match',
      amount: 1,
    })

    expect(book.getBalance('comp:1')).toBe(1)
    expect(book.getBalance('escrow:matches')).toBe(4)
    expect(book.verifyBalanced()).toBe(true)
  })

  it('2. Atomic: transaction failure mid-batch rolls back cleanly without partial persistence', async () => {
    const committed: string[] = []
    let staged: string[] = []
    let rolledBack = false

    const payloadMock = {
      db: {
        beginTransaction: vi.fn().mockImplementation(async () => {
          staged = []
          return 'tx-101'
        }),
        commitTransaction: vi.fn().mockImplementation(async () => {
          committed.push(...staged)
        }),
        rollbackTransaction: vi.fn().mockImplementation(async () => {
          staged = []
          rolledBack = true
        }),
      },
    } as any

    await expect(
      runInAtomicTransaction(payloadMock, async () => {
        staged.push('event-1')
        throw new Error('Simulated FK failure on event-2')
      }),
    ).rejects.toThrow(/Simulated FK failure/)

    expect(rolledBack).toBe(true)
    expect(committed).toEqual([])
  })

  it('3. Exact: rejects fractional credits, clamps integer video ms, and produces deterministic xG & stats', () => {
    const book = new DoubleEntryCreditLedger({ 'comp:1': 10 })
    expect(() =>
      book.postPair({
        idempotencyKey: 'float-1',
        correlationId: 'c-1',
        fromAccount: 'comp:1',
        toAccount: 'escrow:matches',
        entryType: 'reserve_match',
        amount: 1.5,
      }),
    ).toThrow(/Exact positive integer/)

    expect(normalizeVideoTiming(1200.4, 900.2)).toEqual({ videoStartMs: 1200, videoEndMs: 1200 })
    const xg1 = computeShotXg({ x: 88, y: 50, subType: 'open-play' })
    const xg2 = computeShotXg({ x: 88, y: 50, subType: 'open-play' })
    expect(xg1).toEqual(xg2)
    expect(xg1.xgValue).toBeGreaterThan(0.1)

    const stream: LedgerRow[] = [
      {
        eventUuid: newEventUuid(1700000010000),
        sportKind: 'football',
        teamSide: 'home',
        category: 'shot',
        eventType: 'shot-in-box',
        outcome: 'on-target',
        minute: 14,
        second: 22,
        period: '1H',
        pitchX: 88,
        pitchY: 50,
        ledgerStatus: 'resolved',
      },
    ]
    expect(compileMatchLedger(stream, 'football')).toEqual(compileMatchLedger(stream, 'football'))
  })

  it('4. Append-Only: blocks in-place updates/deletes on ledgers and creates amendment rows for edits', async () => {
    const melBeforeChange = MatchEventLedger.hooks?.beforeChange?.[0]
    const melBeforeDelete = MatchEventLedger.hooks?.beforeDelete?.[0]
    expect(melBeforeChange).toBeDefined()
    expect(melBeforeDelete).toBeDefined()

    expect(() =>
      melBeforeChange!({
        data: { playerName: 'Tampered' },
        operation: 'update',
        req: { context: {} },
      } as any),
    ).toThrow(/append-only/i)

    expect(() =>
      melBeforeDelete!({
        req: { user: { role: 'team-agent' }, context: {} },
      } as any),
    ).toThrow(/immutable/i)

    const cslBeforeChange = CreditSeatLedger.hooks?.beforeChange?.[0]
    expect(() =>
      cslBeforeChange!({
        data: { delta: -1, balanceAfter: 0 },
        operation: 'update',
        req: {},
      } as any),
    ).toThrow(/append-only/i)

    const originalUuid = newEventUuid(1700000020000)
    const amendment = buildAmendmentEvent({
      originalEventUuid: originalUuid,
      teamSide: 'home',
      eventType: 'progressive-pass',
      category: 'distribution',
      minute: 31,
      playerName: 'Leonel Ambani',
      note: 'Named in Pass-2 film review',
    })
    expect(amendment.supersedesEventUuid).toBe(originalUuid)
    expect(amendment.eventUuid).not.toBe(originalUuid)
  })

  it('5. Monotonic IDs & Idempotency: concurrent replays of the same key apply once with strictly increasing seq', () => {
    const book = new DoubleEntryCreditLedger({ 'comp:9': 10 })
    const results = Array.from({ length: 5 }, () =>
      book.postPair({
        idempotencyKey: 'match-upload-99',
        correlationId: 'saga-99',
        fromAccount: 'comp:9',
        toAccount: 'escrow:matches',
        entryType: 'reserve_match',
        amount: 1,
      }),
    )

    expect(results.filter((r) => r.applied)).toHaveLength(1)
    expect(book.getBalance('comp:9')).toBe(9)
    const seqs = book.getRows().map((r) => r.seq)
    expect(seqs).toEqual([1, 2])
    expect(seqs[1]).toBeGreaterThan(seqs[0])
  })
})

describe('Multi-Tenant RBAC + FBAC & Per-Video ACLs', () => {
  it('enforces Admin auto-publish, Super Agent per-video limits, Individual sandbox & FBAC', () => {
    const admin = { id: 1, role: 'admin', roles: ['admin'], agentTier: 'free' }
    const superAgent = { id: 2, role: 'reader', roles: ['super-agent'], agentTier: 'pro' }
    const teamAgent = { id: 3, role: 'reader', roles: ['team-agent'], agentTier: 'free' }
    const soloAgent = { id: 4, role: 'reader', roles: ['individual-agent'], agentTier: 'free', creditBalance: 1 }
    const playerViewer = { id: 5, role: 'reader', roles: ['player-viewer'], agentTier: 'free' }

    const matchAllowed = { id: 101, agentCompetition: 50, createdBy: 2, assignedAgents: [3] }
    const matchBlocked = { id: 102, agentCompetition: 50, createdBy: 2, assignedAgents: [] }
    const soloMatch = { id: 103, isSandbox: true, createdBy: 4 }

    const invites = [
      { agentCompetition: 50, accessScope: 'selected-matches', allowedMatches: [101] },
    ]

    expect(evaluateMatchVideoAccess({ user: admin, match: matchBlocked }).allowed).toBe(true)
    expect(evaluateMatchVideoAccess({ user: superAgent, match: matchBlocked, ownedCompIds: [50] }).allowed).toBe(true)
    expect(evaluateMatchVideoAccess({ user: teamAgent, match: matchAllowed, acceptedInvites: invites }).allowed).toBe(true)
    expect(evaluateMatchVideoAccess({ user: teamAgent, match: matchBlocked, acceptedInvites: invites }).allowed).toBe(false)
    expect(evaluateMatchVideoAccess({ user: soloAgent, match: soloMatch }).allowed).toBe(true)
    expect(evaluateMatchVideoAccess({ user: soloAgent, match: matchAllowed }).allowed).toBe(false)
    expect(evaluateMatchVideoAccess({ user: playerViewer, match: matchAllowed }).allowed).toBe(false)

    expect(hasFeatureAccess(soloAgent, 'video.ai_cv_sidecar')).toBe(true)
    expect(hasFeatureAccess(teamAgent, 'reports.csv_export')).toBe(false)
    expect(hasFeatureAccess(superAgent, 'reports.pdf_export')).toBe(true)
    expect(shouldAutoPublishCompetition({ autoPublishOnComplete: true })).toBe(true)
  })
})
