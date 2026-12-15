/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { logDataEngine } from './logger'
import { publishDataEngineEvent, type DataEngineDomainEvent } from './resilience'
import { revalidateMatchCaches } from './revalidate'

const MAX_OUTBOX_ATTEMPTS = 5

const DOMAIN_TOPICS = new Set<DataEngineDomainEvent['topic']>([
  'match.events.committed',
  'match.state.changed',
  'cv.job.updated',
  'match.promoted',
])

export interface OutboxDrainResult {
  processed: number
  dispatched: number
  retried: number
  deadLettered: number
  errors: { id: string | number; error: string }[]
}

async function dispatchOutboxRecord(record: any): Promise<void> {
  const topic = String(record.topic || '')
  const aggregateId = String(record.aggregateId || '')
  const data = (record.payload && typeof record.payload === 'object' ? record.payload : {}) as Record<
    string,
    unknown
  >

  if (DOMAIN_TOPICS.has(topic as DataEngineDomainEvent['topic'])) {
    publishDataEngineEvent({
      topic: topic as DataEngineDomainEvent['topic'],
      matchId: aggregateId,
      payload: data,
      emittedAt: new Date().toISOString(),
    })
  }

  if (topic === 'match.promoted') {
    revalidateMatchCaches({
      agentMatchId: aggregateId,
      promotedMatchId: (data.promotedMatchId as string | number | null) ?? null,
    })
  }

  if (topic === 'cv.active_learning.sample') {
    const expiresAt = typeof data.expiresAt === 'string' ? Date.parse(data.expiresAt) : NaN
    if (Number.isFinite(expiresAt) && expiresAt <= Date.now()) {
      logDataEngine('info', 'outbox.active_learning.expired', {
        outboxId: record.id,
        aggregateId,
      })
      return
    }
    const sinkUrl =
      process.env.ACTIVE_LEARNING_WEBHOOK_URL?.trim() ||
      (process.env.CV_SIDECAR_URL
        ? `${process.env.CV_SIDECAR_URL.replace(/\/$/, '')}/active-learning`
        : '')
    if (sinkUrl) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 5_000)
      try {
        const res = await fetch(sinkUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(process.env.AI_CV_WEBHOOK_SECRET
              ? { 'X-CV-Secret': process.env.AI_CV_WEBHOOK_SECRET }
              : {}),
          },
          body: JSON.stringify({
            agentMatchId: aggregateId,
            ...data,
          }),
          signal: ctrl.signal,
        })
        if (!res.ok) {
          throw new Error(`CV active-learning sink returned HTTP ${res.status}`)
        }
      } finally {
        clearTimeout(timer)
      }
    }
  }
}

export async function drainOutboxEvents(
  payload: Payload,
  opts?: { limit?: number },
): Promise<OutboxDrainResult> {
  const nowIso = new Date().toISOString()
  const limit = Math.min(100, Math.max(1, opts?.limit ?? 50))

  const res = await payload.find({
    collection: 'outbox-events' as any,
    where: {
      and: [
        { status: { equals: 'pending' } },
        {
          or: [
            { nextAttemptAt: { exists: false } },
            { nextAttemptAt: { less_than_equal: nowIso } },
          ],
        },
      ],
    },
    sort: 'createdAt',
    limit,
    depth: 0,
    overrideAccess: true,
  })

  const docs = (res.docs ?? []) as any[]
  const summary: OutboxDrainResult = {
    processed: docs.length,
    dispatched: 0,
    retried: 0,
    deadLettered: 0,
    errors: [],
  }

  for (const doc of docs) {
    const attempts = Math.max(0, Number(doc.attempts ?? 0)) + 1
    try {
      await dispatchOutboxRecord(doc)
      await payload.update({
        collection: 'outbox-events' as any,
        id: doc.id,
        data: {
          status: 'dispatched',
          attempts,
          dispatchedAt: new Date().toISOString(),
          lastError: null,
        } as any,
        overrideAccess: true,
      })
      summary.dispatched++
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      const isDeadLetter = attempts >= MAX_OUTBOX_ATTEMPTS
      const backoffMs = Math.min(300_000, 5_000 * Math.pow(2, attempts - 1))
      await payload.update({
        collection: 'outbox-events' as any,
        id: doc.id,
        data: {
          status: isDeadLetter ? 'failed' : 'pending',
          attempts,
          lastError: msg.slice(0, 500),
          ...(isDeadLetter ? {} : { nextAttemptAt: new Date(Date.now() + backoffMs).toISOString() }),
        } as any,
        overrideAccess: true,
      })
      if (isDeadLetter) summary.deadLettered++
      else summary.retried++
      summary.errors.push({ id: doc.id, error: msg })
      logDataEngine('error', 'outbox.drain.item_failed', {
        id: doc.id,
        topic: doc.topic,
        attempts,
        deadLettered: isDeadLetter,
        error: msg,
      })
    }
  }

  return summary
}
