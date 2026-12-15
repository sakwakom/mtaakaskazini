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
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'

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
    const rejected: { eventUuid?: string; reason: string }[] = []
    const batchRows: BatchLedgerInsertRow[] = []

    for (const ev of events) {
      if (!ev?.eventUuid || typeof ev.eventUuid !== 'string') {
        rejected.push({ reason: 'Missing eventUuid' })
        continue
      }
      if (ev.teamSide !== 'home' && ev.teamSide !== 'away') {
        rejected.push({
          eventUuid: ev.eventUuid,
          reason: 'teamSide must be "home" or "away".',
        })
        continue
      }
      const minute = Number(ev.minute ?? 0)
      if (!Number.isFinite(minute) || minute < 0 || minute > 150) {
        rejected.push({ eventUuid: ev.eventUuid, reason: 'Minute must be between 0 and 150.' })
        continue
      }
      const second = Number(ev.second ?? 0)
      if (!Number.isFinite(second) || second < 0 || second > 59) {
        rejected.push({ eventUuid: ev.eventUuid, reason: 'Second must be between 0 and 59.' })
        continue
      }

      const timing = normalizeVideoTiming(ev.videoStartMs, ev.videoEndMs)
      if (ev.revokesEventUuid) {
        batchRows.push({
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
        })
        continue
      }

      const def = getEventDef(sportKind, ev.eventType)
      if (!def) {
        rejected.push({
          eventUuid: ev.eventUuid,
          reason: `Unknown ${sportKind} eventType "${ev.eventType}"`,
        })
        continue
      }
      if (ev.outcome != null && ev.outcome !== '' && def.outcomes && !def.outcomes.includes(ev.outcome)) {
        rejected.push({
          eventUuid: ev.eventUuid,
          reason: `Invalid outcome "${ev.outcome}" for eventType "${ev.eventType}"`,
        })
        continue
      }
      if (ev.subType != null && ev.subType !== '' && def.subTypes && !def.subTypes.includes(ev.subType)) {
        rejected.push({
          eventUuid: ev.eventUuid,
          reason: `Invalid subType "${ev.subType}" for eventType "${ev.eventType}"`,
        })
        continue
      }

      const isPending = triggersPendingOutcome(sportKind, ev.eventType, ev.outcome)
      const isFootballShot = sportKind === 'football' && def.category === 'shot'
      const xg = isFootballShot
        ? computeShotXg({ x: ev.pitchX, y: ev.pitchY, subType: ev.subType })
        : { xgValue: null, xgModelVersion: null }

      batchRows.push({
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
        recordedAt: ev.recordedAt || new Date().toISOString(),
      })
    }

    if (batchRows.length === 0 && rejected.length > 0) {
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
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
