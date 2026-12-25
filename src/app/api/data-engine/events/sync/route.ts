/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import {
  PartitionedIngestionPool,
  bulkInsertMatchEvents,
  type BatchLedgerInsertRow,
} from '@/lib/dataEngine/batchWorker'
import {
  getEventDef,
  triggersPendingOutcome,
  type EngineSportKind,
} from '@/lib/dataEngine/dictionary'
import {
  computeShotXg,
  enqueueOutboxEvent,
  normalizeVideoTiming,
  runInAtomicTransaction,
} from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { recompileAgentMatch } from '@/lib/dataEngine/promote'
import { canAccessAgentMatch } from '@/lib/dataEngine/scope'
import {
  sortEventsChronologically,
  validateEventIngestion,
  type ValidatableEvent,
} from '@/lib/dataEngine/validation'
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'
import { getPayloadClient } from '@/lib/articles'
import { logAppError, logAuditEvent } from '@/lib/observability/logger'

interface IncomingEvent {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerSlot?: string
  squadPlayerId?: number | string
  playerName?: string
  eventType: string
  outcome?: string
  subType?: string
  secondaryPlayerSlot?: string
  secondaryPlayerName?: string
  minute: number
  second?: number
  period?: '1H' | '2H' | 'ET1' | 'ET2'
  pitchX?: number
  pitchY?: number
  endX?: number
  endY?: number
  videoStartMs?: number
  videoEndMs?: number
  bbox?: unknown
  confidence?: number
  source?: 'manual' | 'ai_cv' | 'import'
  verificationStatus?: 'verified' | 'suggested' | 'rejected'
  supersedesEventUuid?: string
  note?: string
  linkedEventUuid?: string
  revokesEventUuid?: string
  recordedAt?: string
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAgent(user)) return jsonError('Agent role required.', 403)

    const body = await req.json().catch(() => null)
    const agentMatchId = body?.agentMatchId
    const events: IncomingEvent[] = Array.isArray(body?.events) ? body.events : []
    if (!agentMatchId || !events.length) return jsonError('agentMatchId and events[] are required.')
    if (events.length > 200) return jsonError('Maximum 200 events per sync batch.')

    try {
      await enforceRateLimit(`sync:${user.id}:${String(agentMatchId)}`, 120, 60_000)
    } catch (err) {
      if (err instanceof RateLimitError) {
        return NextResponse.json(
          { error: err.message, requestId },
          { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
        )
      }
      throw err
    }

    const am: any = await payload
      .findByID({ collection: 'agent-matches', id: agentMatchId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!am) return jsonError('Agent match not found.', 404)
    if (!(await canAccessAgentMatch(payload, user, am))) {
      return jsonError('Not assigned to this match.', 403)
    }

    const sportKind = (am.sportKind || 'football') as EngineSportKind
    const rejected: { eventUuid?: string; code?: string; reason: string }[] = []
    const batchRows: BatchLedgerInsertRow[] = []

    // Load existing ledger rows once per sync batch for synchronous sequence & state validation
    const existingRes = await payload.find({
      collection: 'match-event-ledger',
      where: { agentMatch: { equals: am.id } },
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    const runningLedger: ValidatableEvent[] = ((existingRes.docs ?? []) as any[]).map((d) => ({
      eventUuid: d.eventUuid,
      teamSide: d.teamSide,
      playerSlot: d.playerSlot,
      playerName: d.playerName,
      secondaryPlayerSlot: d.secondaryPlayerSlot,
      secondaryPlayerName: d.secondaryPlayerName,
      eventType: d.eventType,
      outcome: d.outcome,
      subType: d.subType,
      minute: Number(d.minute ?? 0),
      second: Number(d.second ?? 0),
      period: d.period || '1H',
      pitchX: d.pitchX,
      pitchY: d.pitchY,
      linkedEventUuid: d.linkedEventUuid,
      revokesEventUuid: d.revokesEventUuid,
      supersedesEventUuid: d.supersedesEventUuid,
      ledgerStatus: d.ledgerStatus,
      verificationStatus: d.verificationStatus,
      recordedAt: d.recordedAt,
    }))

    // Sort incoming non-revoke events chronologically so paired shot->goal->assist or yellow->red
    // events in the same batch validate cleanly regardless of array order.
    const validOrderEvents = [...events].sort((a, b) => {
      const aRev = a?.revokesEventUuid ? 1 : 0
      const bRev = b?.revokesEventUuid ? 1 : 0
      if (aRev !== bRev) return aRev - bRev
      const aMin = Number(a?.minute ?? 0)
      const bMin = Number(b?.minute ?? 0)
      const aSec = Number(a?.second ?? 0)
      const bSec = Number(b?.second ?? 0)
      const orderMap: Record<string, number> = { '1H': 1, '2H': 2, ET1: 3, ET2: 4 }
      const pd = (orderMap[a?.period || '1H'] ?? 1) - (orderMap[b?.period || '1H'] ?? 1)
      if (pd !== 0) return pd
      return aMin * 60 + aSec - (bMin * 60 + bSec)
    })

    for (const ev of validOrderEvents) {
      if (!ev?.eventUuid || typeof ev.eventUuid !== 'string') {
        rejected.push({ code: 'INVALID_PAYLOAD', reason: 'Missing eventUuid' })
        continue
      }
      if (ev.teamSide !== 'home' && ev.teamSide !== 'away') {
        rejected.push({
          eventUuid: ev.eventUuid,
          code: 'INVALID_PAYLOAD',
          reason: 'teamSide must be "home" or "away".',
        })
        continue
      }
      const minute = Number(ev.minute ?? 0)
      const second = Number(ev.second ?? 0)

      const timing = normalizeVideoTiming(ev.videoStartMs, ev.videoEndMs)
      if (ev.revokesEventUuid) {
        if (!Number.isFinite(minute) || minute < 0 || minute > 150 || !Number.isFinite(second) || second < 0 || second > 59) {
          rejected.push({ eventUuid: ev.eventUuid, code: 'CLOCK_BOUNDS', reason: 'Invalid timestamp bounds.' })
          continue
        }
        const revokeRow: BatchLedgerInsertRow = {
          eventUuid: ev.eventUuid,
          agentMatchId: am.id,
          sportKind,
          teamSide: ev.teamSide,
          category: 'revoke',
          eventType: 'revoke',
          minute,
          second,
          period: ev.period || '1H',
          videoStartMs: timing.videoStartMs,
          videoEndMs: timing.videoEndMs,
          source: ev.source || 'manual',
          verificationStatus: 'verified',
          ledgerStatus: 'resolved',
          revokesEventUuid: ev.revokesEventUuid,
          note: ev.note ?? null,
          recordedBy: user.id,
          recordedAt: ev.recordedAt || new Date().toISOString(),
        }
        batchRows.push(revokeRow)
        runningLedger.push(revokeRow)
        continue
      }

      const cand: ValidatableEvent = {
        eventUuid: ev.eventUuid,
        teamSide: ev.teamSide,
        playerSlot: ev.playerSlot ?? null,
        playerName: ev.playerName ?? null,
        secondaryPlayerSlot: ev.secondaryPlayerSlot ?? null,
        secondaryPlayerName: ev.secondaryPlayerName ?? null,
        eventType: ev.eventType,
        outcome: ev.outcome ?? null,
        subType: ev.subType ?? null,
        minute,
        second,
        period: ev.period || '1H',
        pitchX: ev.pitchX ?? null,
        pitchY: ev.pitchY ?? null,
        linkedEventUuid: ev.linkedEventUuid ?? null,
        supersedesEventUuid: ev.supersedesEventUuid ?? null,
        verificationStatus: ev.verificationStatus || 'verified',
        recordedAt: ev.recordedAt || new Date().toISOString(),
      }
      const validation = validateEventIngestion(sportKind, cand, sortEventsChronologically(runningLedger))
      if (!validation.ok) {
        const firstErr = validation.errors[0]
        rejected.push({
          eventUuid: ev.eventUuid,
          code: firstErr.code,
          reason: firstErr.message,
        })
        continue
      }

      const def = getEventDef(sportKind, ev.eventType)
      if (!def) {
        rejected.push({
          eventUuid: ev.eventUuid,
          code: 'OUT_OF_SCOPE_OUTCOME',
          reason: `Unknown ${sportKind} eventType "${ev.eventType}"`,
        })
        continue
      }

      const isPending = triggersPendingOutcome(sportKind, ev.eventType, ev.outcome)
      const isFootballShot = sportKind === 'football' && def.category === 'shot'
      const xg = isFootballShot
        ? computeShotXg({ x: ev.pitchX, y: ev.pitchY, subType: ev.subType })
        : { xgValue: null, xgModelVersion: null }

      const insertRow: BatchLedgerInsertRow = {
        eventUuid: ev.eventUuid,
        agentMatchId: am.id,
        sportKind,
        teamSide: ev.teamSide,
        playerSlot: ev.playerSlot ?? null,
        squadPlayerId: ev.squadPlayerId ?? null,
        playerName: ev.playerName ?? null,
        category: def.category,
        eventType: def.eventType,
        outcome: ev.outcome ?? null,
        subType: ev.subType ?? null,
        secondaryPlayerSlot: ev.secondaryPlayerSlot ?? null,
        secondaryPlayerName: ev.secondaryPlayerName ?? null,
        minute,
        second,
        period: ev.period || '1H',
        pitchX: ev.pitchX ?? null,
        pitchY: ev.pitchY ?? null,
        endX: ev.endX ?? null,
        endY: ev.endY ?? null,
        videoStartMs: timing.videoStartMs,
        videoEndMs: timing.videoEndMs,
        xgValue: xg.xgValue,
        xgModelVersion: xg.xgModelVersion,
        bbox: ev.bbox ?? null,
        confidence: typeof ev.confidence === 'number' ? ev.confidence : null,
        source: ev.source || 'manual',
        verificationStatus: ev.verificationStatus || 'verified',
        ledgerStatus: isPending ? 'pending_outcome' : 'resolved',
        linkedEventUuid: ev.linkedEventUuid ?? null,
        supersedesEventUuid: ev.supersedesEventUuid ?? null,
        note: ev.note ?? null,
        recordedBy: user.id,
        recordedAt: cand.recordedAt || new Date().toISOString(),
      }
      batchRows.push(insertRow)
      runningLedger.push(cand)
    }

    if (batchRows.length === 0 && rejected.length > 0) {
      await logAuditEvent(payload, {
        category: 'validation-rejection',
        action: 'events.sync_rejected',
        summary: `Rejected all ${rejected.length} event(s) for match ${am.id}: ${rejected[0].reason}`,
        entityId: am.id,
        entityUuid: rejected[0].eventUuid ?? null,
        ruleCode: rejected[0].code ?? null,
        actorUser: user.id,
        actorEmail: user.email ?? null,
        afterSnapshot: {
          acceptedCount: 0,
          rejectedCount: rejected.length,
          sample: rejected.slice(0, 10),
        },
      })
      return NextResponse.json(
        {
          error: rejected[0].reason,
          accepted: [],
          duplicates: [],
          rejected,
          requestId,
        },
        { status: 422 },
      )
    }

    if (rejected.length > 0) {
      await logAuditEvent(payload, {
        category: 'validation-rejection',
        action: 'events.sync_partial_rejection',
        summary: `Rejected ${rejected.length} of ${events.length} event(s) for match ${am.id}`,
        entityId: am.id,
        entityUuid: rejected[0].eventUuid ?? null,
        ruleCode: rejected[0].code ?? null,
        actorUser: user.id,
        actorEmail: user.email ?? null,
        afterSnapshot: {
          queuedCount: batchRows.length,
          rejectedCount: rejected.length,
          sample: rejected.slice(0, 10),
        },
      })
    }

    let accepted: string[] = []
    let duplicates: string[] = []
    let outboxOk = true

    if (batchRows.length > 0) {
      await runInAtomicTransaction(payload, async ({ transactionID }) => {
        const pool = new PartitionedIngestionPool(4, 50, (mId, rows) =>
          bulkInsertMatchEvents(payload, mId, rows, { transactionID }),
        )
        pool.enqueue(String(am.id), batchRows)
        const flushRes = await pool.flushMatch(String(am.id))
        accepted = flushRes.inserted
        duplicates = flushRes.duplicates

        if (accepted.length > 0) {
          const outboxRes = await enqueueOutboxEvent(payload, {
            eventType: 'EventsBatchCommitted',
            topic: 'match.events.committed',
            aggregateId: am.id,
            data: { acceptedCount: accepted.length, userId: user.id },
            transactionID,
          })
          outboxOk = outboxRes.ok
        }
      })
    }

    // Compile the shadow match for the agent's own preview. NEVER writes the
    // global `matches` collection — promotion is an editor/admin action.
    const { compiled } = await recompileAgentMatch(payload, am.id)
    const includeCompiled = new URL(req.url).searchParams.get('includeCompiled') === 'true'

    return NextResponse.json({
      accepted,
      duplicates,
      rejected,
      pendingOutcomes: compiled.pendingOutcomes,
      homeScore: compiled.homeScore,
      awayScore: compiled.awayScore,
      homeTries: compiled.homeTries,
      awayTries: compiled.awayTries,
      promotedMatchId: null,
      persisted: { outbox: outboxOk },
      ...(includeCompiled ? { compiled } : {}),
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Event sync failed.'
    logDataEngine('error', 'events.sync_failed', { requestId, error: message })
    const obsPayload = await getPayloadClient().catch(() => null)
    await logAppError(obsPayload, {
      severity: 'critical',
      source: 'sync-worker',
      layer: 'api-error',
      route: '/api/data-engine/events/sync',
      requestId,
      message,
      stackTrace: err instanceof Error ? err.stack : undefined,
    })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
