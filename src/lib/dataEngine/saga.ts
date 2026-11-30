/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import type { Payload } from 'payload'
import { idOf } from './auth'
import {
  PartitionedIngestionPool,
  bulkInsertMatchEvents,
  type BatchLedgerInsertRow,
} from './batchWorker'
import { getEventDef, newEventUuid, type EngineSportKind } from './dictionary'
import {
  DoubleEntryCreditLedger,
  enqueueOutboxEvent,
  normalizeVideoTiming,
  persistCreditAdjustment,
  runInAtomicTransaction,
} from './ledger'
import { isBillingEnforced } from './tiers'
import { recompileAndSyncAgentMatch } from './promote'
import { shouldAutoPublishCompetition } from './rbacFbac'
import {
  CircuitBreaker,
  CircuitOpenError,
  publishDataEngineEvent,
  withExponentialBackoff,
} from './resilience'

export interface CvDetectionInput {
  clientEventId?: string
  eventType: string
  teamSide?: 'home' | 'away'
  period?: '1H' | '2H' | 'ET1' | 'ET2'
  minute?: number
  second?: number
  videoStartMs: number
  videoEndMs?: number
  confidence?: number
  bbox?: { label?: string; x: number; y: number; w: number; h: number; confidence?: number }
  pitchX?: number
  pitchY?: number
}

export interface VideoAiSagaResult {
  correlationId: string
  inserted: string[]
  duplicates: string[]
  autoPromoted: boolean
  promotedMatchId: string | number | null
  compensatedRefund: boolean
}

export const cvSidecarBreaker = new CircuitBreaker('python-cv-sidecar', {
  failureThreshold: 5,
  cooldownMs: 30_000,
})

function deterministicUuidForCv(matchId: string | number, clientEventId: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(`cv:${String(matchId)}:${clientEventId}`)
    .digest('hex')
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-7${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

export async function triggerPythonCvSidecar(params: {
  matchId: string | number
  sportKind: EngineSportKind
  filmUrl: string
}): Promise<{ queued: boolean; fallbackManual: boolean; reason?: string }> {
  const sidecarUrl = process.env.CV_SIDECAR_URL
  if (!sidecarUrl) {
    return {
      queued: false,
      fallbackManual: true,
      reason: 'CV_SIDECAR_URL not configured; Film Room remains ready for manual tagging.',
    }
  }

  try {
    await cvSidecarBreaker.exec(() =>
      withExponentialBackoff(
        async () => {
          const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/jobs/analyze`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(process.env.AI_CV_WEBHOOK_SECRET
                ? { 'X-CV-Secret': process.env.AI_CV_WEBHOOK_SECRET }
                : {}),
            },
            body: JSON.stringify({
              agentMatchId: params.matchId,
              sportKind: params.sportKind,
              filmUrl: params.filmUrl,
            }),
          })
          if (!res.ok) {
            const err: any = new Error(`CV sidecar HTTP ${res.status}`)
            err.status = res.status
            throw err
          }
          return res.json().catch(() => ({}))
        },
        { retries: 2, baseMs: 150, timeoutMs: 5_000, label: 'triggerPythonCvSidecar' },
      ),
    )
    return { queued: true, fallbackManual: false }
  } catch (err: any) {
    return {
      queued: false,
      fallbackManual: true,
      reason:
        err instanceof CircuitOpenError
          ? err.message
          : `CV sidecar unavailable (${err?.message || 'error'}); falling back to manual tagging.`,
    }
  }
}

/**
 * Orchestrated Video AI Saga:
 * 1. ReserveCredit (compensate: RefundCredit)
 * 2. Ingest AI CV detections via Worker-Local Pool + Bulk Write
 * 3. Recompile & check competition.autoPublishOnComplete -> PromoteToLive OR MoveToReview
 * 4. Emit Outbox + Pub/Sub notifications
 */
export async function runVideoAiSaga(
  payload: Payload,
  params: {
    match: any
    actorId: string | number
    detections: CvDetectionInput[]
    chargeCredit?: boolean
    batchWriter?: (
      matchId: string,
      rows: BatchLedgerInsertRow[],
    ) => Promise<{ inserted: string[]; duplicates: string[] }>
  },
): Promise<VideoAiSagaResult> {
  const { match, actorId, detections } = params
  const correlationId = newEventUuid()
  const sportKind: EngineSportKind = match.sportKind === 'rugby' ? 'rugby' : 'football'
  const acId = idOf(match.agentCompetition)

  const accountKey = acId ? `comp:${acId}` : `user:${actorId}`
  const targetCollection: 'users' | 'agent-competitions' = acId ? 'agent-competitions' : 'users'
  const targetId = acId ?? actorId
  const holderDoc: any = await payload
    .findByID({ collection: targetCollection, id: targetId, depth: 0, overrideAccess: true })
    .catch(() => null)

  if (isBillingEnforced() && params.chargeCredit && !holderDoc) {
    throw new Error('Unable to verify credit balance for AI CV processing.')
  }

  const rawBalance = Number(holderDoc?.creditBalance ?? (isBillingEnforced() ? 0 : 1))
  const effectiveBalance = !isBillingEnforced() ? Math.max(1, Math.floor(rawBalance)) : Math.max(0, Math.floor(rawBalance))

  const book = new DoubleEntryCreditLedger({
    [accountKey]: effectiveBalance,
    'escrow:ai_cv': 0,
  })

  let creditReserved = false
  let compensatedRefund = false

  if (params.chargeCredit) {
    book.postPair({
      idempotencyKey: `ai-reserve:${match.id}:${correlationId}`,
      correlationId,
      fromAccount: accountKey,
      toAccount: 'escrow:ai_cv',
      entryType: 'reserve_ai',
      amount: 1,
      actorId,
      agentCompetitionId: acId,
      agentMatchId: match.id,
    })
    creditReserved = true
  }

  try {
    const batchRows: BatchLedgerInsertRow[] = []
    for (let i = 0; i < detections.length; i++) {
      const d = detections[i]
      const def = getEventDef(sportKind, d.eventType)
      if (!def) continue

      const timing = normalizeVideoTiming(d.videoStartMs, d.videoEndMs ?? d.videoStartMs + 3000)
      const startSec = Math.floor((timing.videoStartMs ?? 0) / 1000)
      const minute = d.minute ?? Math.min(150, Math.floor(startSec / 60))
      const second = d.second ?? startSec % 60
      const key = d.clientEventId || `${d.eventType}:${timing.videoStartMs}:${i}`

      batchRows.push({
        eventUuid: deterministicUuidForCv(match.id, key),
        agentMatchId: match.id,
        sportKind,
        teamSide: d.teamSide === 'away' ? 'away' : 'home',
        category: def.category,
        eventType: def.eventType,
        outcome: def.outcomes?.[0] ?? null,
        minute,
        second,
        period: d.period || '1H',
        pitchX: d.pitchX ?? (d.bbox ? Math.round(d.bbox.x * 100) : null),
        pitchY: d.pitchY ?? (d.bbox ? Math.round(d.bbox.y * 100) : null),
        videoStartMs: timing.videoStartMs,
        videoEndMs: timing.videoEndMs,
        bbox: d.bbox ?? null,
        confidence: typeof d.confidence === 'number' ? d.confidence : (d.bbox?.confidence ?? 0.85),
        source: 'ai_cv',
        verificationStatus: 'suggested',
        ledgerStatus: 'resolved',
        note: 'AI CV Detection (Review in Film Room)',
        recordedBy: actorId,
        recordedAt: new Date().toISOString(),
      })
    }

    let inserted: string[] = []
    let duplicates: string[] = []
    if (batchRows.length > 0) {
      const writer =
        params.batchWriter ?? ((mId, rows) => bulkInsertMatchEvents(payload, mId, rows))
      const pool = new PartitionedIngestionPool(4, 50, writer)
      pool.enqueue(String(match.id), batchRows)
      const res = await pool.flushMatch(String(match.id))
      inserted = res.inserted
      duplicates = res.duplicates
    }

    let autoPromoted = false
    if (!match.isSandbox && acId) {
      const ac: any = await payload
        .findByID({ collection: 'agent-competitions', id: acId, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (shouldAutoPublishCompetition(ac)) autoPromoted = true
    }

    await runInAtomicTransaction(payload, async ({ transactionID }) => {
      await payload.update({
        collection: 'agent-matches',
        id: match.id,
        data: {
          aiJobStatus: 'completed',
          taggingState: autoPromoted ? 'live' : 'tagging',
          ...(autoPromoted ? { approvalStatus: 'approved', liveSyncApproved: true } : {}),
        } as any,
        overrideAccess: true,
        ...(transactionID ? { req: { transactionID } as any } : {}),
      })

      await enqueueOutboxEvent(payload, {
        eventType: 'AICVCompleted',
        topic: 'cv.job.updated',
        aggregateId: match.id,
        data: { correlationId, insertedCount: inserted.length, autoPromoted },
        transactionID,
      })

      if (creditReserved) {
        book.postPair({
          idempotencyKey: `ai-commit:${match.id}:${correlationId}`,
          correlationId,
          fromAccount: 'escrow:ai_cv',
          toAccount: 'treasury:ai_cv_consumed',
          entryType: 'commit_ai',
          amount: 1,
          actorId,
          agentCompetitionId: acId,
          agentMatchId: match.id,
        })
        if (rawBalance > 0) {
          await persistCreditAdjustment(payload, {
            targetCollection,
            targetId,
            delta: -1,
            entryType: 'commit_ai',
            correlationId,
            idempotencyKey: `ai-commit-db:${match.id}:${correlationId}`,
            actorId,
            agentMatchId: match.id,
            transactionID,
          })
        }
      }
    })

    const { promotedMatchId } = await recompileAndSyncAgentMatch(payload, match.id, {
      forcePromote: autoPromoted,
    })

    publishDataEngineEvent({
      topic: 'cv.job.updated',
      matchId: String(match.id),
      payload: { aiJobStatus: 'completed', insertedCount: inserted.length, autoPromoted },
      emittedAt: new Date().toISOString(),
    })

    return {
      correlationId,
      inserted,
      duplicates,
      autoPromoted,
      promotedMatchId,
      compensatedRefund,
    }
  } catch (err) {
    // Saga Compensation: Refund reserved AI credit & mark aiJobStatus failed
    if (creditReserved) {
      book.postPair({
        idempotencyKey: `ai-refund:${match.id}:${correlationId}`,
        correlationId,
        fromAccount: 'escrow:ai_cv',
        toAccount: accountKey,
        entryType: 'refund_ai',
        amount: 1,
        actorId,
        agentCompetitionId: acId,
        agentMatchId: match.id,
      })
      compensatedRefund = true
    }
    await payload
      .update({
        collection: 'agent-matches',
        id: match.id,
        data: { aiJobStatus: 'failed' } as any,
        overrideAccess: true,
      })
      .catch(() => {})
    publishDataEngineEvent({
      topic: 'cv.job.updated',
      matchId: String(match.id),
      payload: { aiJobStatus: 'failed', compensatedRefund },
      emittedAt: new Date().toISOString(),
    })
    throw Object.assign(err instanceof Error ? err : new Error(String(err)), {
      compensatedRefund,
      creditBookBalanced: book.verifyBalanced(),
    })
  }
}
