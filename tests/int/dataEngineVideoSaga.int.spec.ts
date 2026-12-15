/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest'
import {
  cvSidecarBreaker,
  runVideoAiSaga,
  triggerPythonCvSidecar,
} from '@/lib/dataEngine/saga'

function makePayloadMock(opts: { autoPublish?: boolean; failUpdate?: boolean } = {}) {
  const createdOutbox: any[] = []
  const updates: any[] = []

  return {
    createdOutbox,
    updates,
    findByID: vi.fn().mockImplementation(async ({ collection, id }: any) => {
      if (collection === 'agent-competitions') {
        return { id, autoPublishOnComplete: Boolean(opts.autoPublish), creditBalance: 5 }
      }
      if (collection === 'agent-matches') {
        return { id, sportKind: 'rugby', homeName: 'Kabras', awayName: 'KCB', status: 'finished' }
      }
      if (collection === 'users') {
        return { id, creditBalance: 2 }
      }
      return null
    }),
    find: vi.fn().mockResolvedValue({ docs: [] }),
    create: vi.fn().mockImplementation(async ({ collection, data }: any) => {
      if (collection === 'outbox-events') createdOutbox.push(data)
      return { id: 1, ...data }
    }),
    update: vi.fn().mockImplementation(async ({ collection, data }: any) => {
      if (opts.failUpdate && collection === 'agent-matches' && data?.aiJobStatus === 'completed') {
        throw new Error('Simulated DB update failure')
      }
      updates.push({ collection, data })
      return { id: 1, ...data }
    }),
  } as any
}

describe('Video AI CV Saga, Auto-Publish & Circuit Breaker Fallback', () => {
  it('ingests CV detections idempotently and auto-publishes when competition preset is enabled', async () => {
    const payload = makePayloadMock({ autoPublish: true })
    const res = await runVideoAiSaga(payload, {
      match: {
        id: 70,
        sportKind: 'rugby',
        homeName: 'Kabras',
        awayName: 'KCB',
        agentCompetition: 12,
      },
      actorId: 5,
      chargeCredit: true,
      detections: [
        {
          eventType: 'scrum',
          videoStartMs: 120_000,
          confidence: 0.91,
          bbox: { label: 'Scrum', x: 0.5, y: 0.5, w: 0.25, h: 0.2, confidence: 0.91 },
        },
        {
          eventType: 'lineout',
          videoStartMs: 245_000,
          confidence: 0.88,
          bbox: { label: 'Lineout', x: 0.2, y: 0.4, w: 0.18, h: 0.25, confidence: 0.88 },
        },
      ],
      batchWriter: async (_mId, rows) => ({
        inserted: rows.map((r) => r.eventUuid),
        duplicates: [],
      }),
    })

    expect(res.inserted).toHaveLength(2)
    expect(res.autoPromoted).toBe(true)
    expect(res.compensatedRefund).toBe(false)
    expect(payload.createdOutbox[0].eventType).toBe('AICVCompleted')
  })

  it('runs compensating Saga DB + book credit refund and marks aiJobStatus failed on error', async () => {
    const payload = makePayloadMock({ failUpdate: true })
    const createdCreditRows: any[] = []
    const origCreate = payload.create
    payload.create = vi.fn().mockImplementation(async (args: any) => {
      if (args.collection === 'credit-seat-ledger') createdCreditRows.push(args.data)
      return origCreate(args)
    })

    let caught: any = null
    try {
      await runVideoAiSaga(payload, {
        match: {
          id: 71,
          sportKind: 'rugby',
          homeName: 'Quins',
          awayName: 'Impala',
          agentCompetition: 12,
        },
        actorId: 5,
        chargeCredit: true,
        detections: [{ eventType: 'ruck', videoStartMs: 50_000 }],
        batchWriter: async (_mId, rows) => ({
          inserted: rows.map((r) => r.eventUuid),
          duplicates: [],
        }),
      })
    } catch (e) {
      caught = e
    }

    expect(caught).not.toBeNull()
    expect(caught.compensatedRefund).toBe(true)
    expect(caught.creditBookBalanced).toBe(true)
    expect(createdCreditRows.map((r) => r.entryType)).toEqual(['reserve_ai', 'refund_ai'])
    expect(payload.updates.some((u: any) => u.data?.aiJobStatus === 'failed')).toBe(true)
  })

  it('keeps compensatedRefund false if the Postgres refund itself fails', async () => {
    const payload = makePayloadMock({ failUpdate: true })
    let createCalls = 0
    payload.create = vi.fn().mockImplementation(async ({ collection, data }: any) => {
      if (collection === 'credit-seat-ledger') {
        createCalls++
        if (createCalls === 2) throw new Error('DB refund unavailable')
      }
      return { id: 1, ...data }
    })

    let caught: any = null
    try {
      await runVideoAiSaga(payload, {
        match: {
          id: 72,
          sportKind: 'rugby',
          homeName: 'Quins',
          awayName: 'Impala',
          agentCompetition: 12,
        },
        actorId: 5,
        chargeCredit: true,
        detections: [{ eventType: 'ruck', videoStartMs: 50_000 }],
        batchWriter: async (_mId, rows) => ({
          inserted: rows.map((r) => r.eventUuid),
          duplicates: [],
        }),
      })
    } catch (e) {
      caught = e
    }

    expect(caught).not.toBeNull()
    expect(caught.compensatedRefund).toBe(false)
  })

  it('degrades gracefully to manual tagging when CV sidecar is unconfigured or circuit opens', async () => {
    delete process.env.CV_SIDECAR_URL
    const r = await triggerPythonCvSidecar({
      matchId: 1,
      sportKind: 'rugby',
      filmUrl: 'https://example.com/match.mp4',
    })
    expect(r.queued).toBe(false)
    expect(r.fallbackManual).toBe(true)
    expect(cvSidecarBreaker.getState()).toBe('CLOSED')
  })
})
