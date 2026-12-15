/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MatchEventLedger } from '@/collections/MatchEventLedger'
import { compileMatchLedger, computePendingPromptUuids, type LedgerRow } from '@/lib/dataEngine/compiler'
import { newEventUuid } from '@/lib/dataEngine/dictionary'
import { enqueueOutboxEvent, persistCreditAdjustment } from '@/lib/dataEngine/ledger'
import { drainOutboxEvents } from '@/lib/dataEngine/outboxWorker'
import { promoteAgentMatch } from '@/lib/dataEngine/promote'
import { canAccessAgentMatch, getScopedMatchesWhere } from '@/lib/dataEngine/scope'
import { validateFilmUrl } from '@/lib/dataEngine/urlSafety'
import {
  consumeCvJobNonce,
  signCvJobToken,
  verifyCvJobTokenSignature,
} from '@/lib/dataEngine/webhookAuth'

describe('Data Engine Audit Hardening Regressions', () => {
  const prevWebhookSecret = process.env.AI_CV_WEBHOOK_SECRET
  const prevAllowedHosts = process.env.ALLOWED_VIDEO_HOSTS

  beforeEach(() => {
    process.env.AI_CV_WEBHOOK_SECRET = 'test-webhook-signing-secret'
    delete process.env.ALLOWED_VIDEO_HOSTS
  })

  afterEach(() => {
    if (prevWebhookSecret === undefined) delete process.env.AI_CV_WEBHOOK_SECRET
    else process.env.AI_CV_WEBHOOK_SECRET = prevWebhookSecret
    if (prevAllowedHosts === undefined) delete process.env.ALLOWED_VIDEO_HOSTS
    else process.env.ALLOWED_VIDEO_HOSTS = prevAllowedHosts
  })

  it('DE-01: enqueueOutboxEvent returns write_failed result instead of silent swallow', async () => {
    const payload: any = {
      find: vi.fn().mockResolvedValue({ docs: [] }),
      create: vi.fn().mockRejectedValue(new Error('DB connection lost')),
    }
    const res = await enqueueOutboxEvent(payload, {
      eventType: 'EventsBatchCommitted',
      topic: 'match.events.committed',
      aggregateId: 10,
      data: { count: 2 },
    })
    expect(res).toEqual({
      ok: false,
      reason: 'write_failed',
      error: 'DB connection lost',
    })
  })

  it('DE-03: CV job webhook tokens are match-scoped, expiring, and single-use', async () => {
    const { token } = signCvJobToken({ agentMatchId: 55, actorId: 9, ttlMs: 60_000 })
    expect(verifyCvJobTokenSignature(token, 999)).toBeNull()
    const claims = verifyCvJobTokenSignature(token, 55)
    expect(claims).not.toBeNull()
    expect(claims?.m).toBe('55')

    const seenKeys = new Set<string>()
    const payload: any = {
      find: vi.fn().mockImplementation(async ({ where }: any) => {
        const k = where?.idempotencyKey?.equals
        return { docs: k && seenKeys.has(k) ? [{ id: 1 }] : [] }
      }),
      create: vi.fn().mockImplementation(async ({ data }: any) => {
        seenKeys.add(data.idempotencyKey)
        return { id: 1, ...data }
      }),
    }

    const first = await consumeCvJobNonce(payload, claims!)
    expect(first).toEqual({ ok: true })
    const replay = await consumeCvJobNonce(payload, claims!)
    expect(replay.ok).toBe(false)

    const expired = signCvJobToken({ agentMatchId: 55, ttlMs: -1000 })
    expect(verifyCvJobTokenSignature(expired.token, 55)).toBeNull()
  })

  it('DE-06: MatchEventLedger blocks updates even with allowLedgerStatusTransition and compiler resolves pending outcomes append-only', () => {
    const melBeforeChange = MatchEventLedger.hooks?.beforeChange?.[0]
    expect(melBeforeChange).toBeDefined()
    expect(() =>
      melBeforeChange!({
        data: { ledgerStatus: 'resolved' },
        operation: 'update',
        req: { context: { allowLedgerStatusTransition: true } },
      } as any),
    ).toThrow(/append-only/i)

    const shotUuid = newEventUuid(1700000001000)
    const saveUuid = newEventUuid(1700000002000)
    const rows: LedgerRow[] = [
      {
        eventUuid: shotUuid,
        sportKind: 'football',
        teamSide: 'home',
        category: 'shot',
        eventType: 'shot-in-box',
        outcome: 'on-target',
        minute: 12,
        second: 5,
        period: '1H',
        ledgerStatus: 'pending_outcome',
      },
    ]

    expect(compileMatchLedger(rows, 'football').pendingOutcomes).toEqual([shotUuid])
    expect(Array.from(computePendingPromptUuids(rows, 'football'))).toEqual([shotUuid])

    const withResolution: LedgerRow[] = [
      ...rows,
      {
        eventUuid: saveUuid,
        sportKind: 'football',
        teamSide: 'away',
        category: 'gk',
        eventType: 'gk-save',
        outcome: 'saved',
        minute: 12,
        second: 6,
        period: '1H',
        linkedEventUuid: shotUuid,
        ledgerStatus: 'resolved',
      },
    ]

    expect(compileMatchLedger(withResolution, 'football').pendingOutcomes).toEqual([])
    expect(Array.from(computePendingPromptUuids(withResolution, 'football'))).toEqual([])
  })

  it('DE-07: drainOutboxEvents dispatches pending rows and dead-letters after max attempts', async () => {
    const prevSidecar = process.env.CV_SIDECAR_URL
    process.env.CV_SIDECAR_URL = 'https://cv-sidecar.example.test'
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 })
    vi.stubGlobal('fetch', fetchMock)

    try {
      const store = [
        {
          id: 1,
          eventType: 'MatchPromotedToLive',
          topic: 'match.promoted',
          aggregateId: '10',
          payload: { promotedMatchId: 77 },
          status: 'pending',
          attempts: 0,
        },
        {
          id: 2,
          eventType: 'ActiveLearningSampleCaptured',
          topic: 'cv.active_learning.sample',
          aggregateId: '10',
          payload: { expiresAt: new Date(Date.now() - 10_000).toISOString() },
          status: 'pending',
          attempts: 0,
        },
        {
          id: 3,
          eventType: 'ActiveLearningSampleCaptured',
          topic: 'cv.active_learning.sample',
          aggregateId: '10',
          payload: { expiresAt: new Date(Date.now() + 60_000).toISOString() },
          status: 'pending',
          attempts: 4,
        },
      ]

      const payload: any = {
        find: vi.fn().mockImplementation(async () => ({ docs: store.filter((r) => r.status === 'pending') })),
        update: vi.fn().mockImplementation(async ({ id, data }: any) => {
          const idx = store.findIndex((r) => r.id === id)
          if (idx >= 0) store[idx] = { ...store[idx], ...data }
          return store[idx]
        }),
      }

      const res = await drainOutboxEvents(payload, { limit: 10 })
      expect(res.dispatched).toBe(2)
      expect(res.deadLettered).toBe(1)
      expect(store[0].status).toBe('dispatched')
      expect(store[1].status).toBe('dispatched')
      expect(store[2].status).toBe('failed')
    } finally {
      vi.unstubAllGlobals()
      if (prevSidecar === undefined) delete process.env.CV_SIDECAR_URL
      else process.env.CV_SIDECAR_URL = prevSidecar
    }
  })

  it('DE-13: persistCreditAdjustment executes atomic SQL UPDATE when Postgres pool is present', async () => {
    const queryCalls: { sql: string; params: any[] }[] = []
    const payload: any = {
      db: {
        beginTransaction: vi.fn().mockResolvedValue('tx-1'),
        commitTransaction: vi.fn().mockResolvedValue(undefined),
        rollbackTransaction: vi.fn().mockResolvedValue(undefined),
        sessions: {
          'tx-1': {
            query: vi.fn().mockImplementation(async (sql: string, params: any[]) => {
              queryCalls.push({ sql, params })
              if (sql.includes('credit_balance')) {
                return { rows: [{ credit_balance: 4 }] }
              }
              return { rows: [{ seq: 11 }] }
            }),
          },
        },
        pool: {
          query: vi.fn().mockResolvedValue({ rows: [{ seq: 11 }] }),
        },
      },
      create: vi.fn().mockResolvedValue({ id: 99 }),
    }

    const adj = await persistCreditAdjustment(payload, {
      targetCollection: 'users',
      targetId: 7,
      delta: -1,
      entryType: 'reserve_ai',
      correlationId: 'corr-1',
      idempotencyKey: 'idem-1',
    })

    expect(adj.balanceAfter).toBe(4)
    expect(queryCalls[0].sql).toContain('UPDATE "users" SET "credit_balance"')
    expect(queryCalls[0].sql).toContain('COALESCE("credit_balance", 0) + $1 >= 0')
    expect(queryCalls[0].params).toEqual([-1, 7])
  })

  it('DE-18: validateFilmUrl rejects internal/metadata/non-HTTPS URLs and allows approved HTTPS video hosts', () => {
    expect(validateFilmUrl('http://169.254.169.254/latest/meta-data').ok).toBe(false)
    expect(validateFilmUrl('https://127.0.0.1/video.mp4').ok).toBe(false)
    expect(validateFilmUrl('https://localhost:3000/match.mp4').ok).toBe(false)
    expect(validateFilmUrl('https://user:pass@youtube.com/watch?v=123').ok).toBe(false)
    expect(validateFilmUrl('https://evil-tracker.invalid/clip.mp4').ok).toBe(false)

    expect(validateFilmUrl('https://www.youtube.com/watch?v=abc123').ok).toBe(true)
    expect(validateFilmUrl('https://youtu.be/abc123').ok).toBe(true)
    expect(validateFilmUrl('https://vimeo.com/123456').ok).toBe(true)

    process.env.ALLOWED_VIDEO_HOSTS = 'cdn.clubfilm.co.ke'
    expect(validateFilmUrl('https://cdn.clubfilm.co.ke/match1.mp4').ok).toBe(true)
  })

  it('DE-24: resolveSquadPlayer during promotion matches spelling & initial variants without duplicates', async () => {
    const createdPlayers: any[] = []
    const payload: any = {
      findByID: vi.fn().mockImplementation(async ({ collection }: any) => {
        if (collection === 'agent-matches') {
          return {
            id: 50,
            sportKind: 'football',
            sport: 1,
            competition: 2,
            homeTeam: 10,
            awayTeam: 20,
            homeName: 'KCB',
            awayName: 'Gor',
            kickoff: '2026-12-12T12:00:00.000Z',
            status: 'finished',
          }
        }
        return null
      }),
      find: vi.fn().mockImplementation(async ({ collection }: any) => {
        if (collection === 'match-event-ledger') {
          return {
            docs: [
              {
                eventUuid: newEventUuid(1700000010000),
                teamSide: 'home',
                category: 'goal',
                eventType: 'goal',
                outcome: 'scored',
                playerName: 'J. Otieno',
                minute: 23,
                ledgerStatus: 'resolved',
              },
            ],
            hasNextPage: false,
          }
        }
        if (collection === 'squad-players') {
          return { docs: [{ id: 88, name: 'John Otieno' }] }
        }
        return { docs: [] }
      }),
      update: vi.fn().mockResolvedValue({ id: 50 }),
      create: vi.fn().mockImplementation(async ({ collection, data }: any) => {
        if (collection === 'squad-players') createdPlayers.push(data)
        if (collection === 'matches') return { id: 900, ...data }
        return { id: 1, ...data }
      }),
    }

    const res = await promoteAgentMatch(payload, 50)
    expect(res.promotedMatchId).toBe(900)
    expect(createdPlayers).toHaveLength(0)
  })

  it('S-2: scope helpers fail closed when user.id is missing', async () => {
    const payload: any = { find: vi.fn().mockResolvedValue({ docs: [] }) }
    expect(await getScopedMatchesWhere(payload, { roles: ['team-agent'] })).toEqual({
      id: { equals: -1 },
    })
    expect(await canAccessAgentMatch(payload, { roles: ['team-agent'] }, { id: 1 })).toBe(false)
  })
})
