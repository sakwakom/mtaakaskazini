/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { allocateMonotonicLedgerSeqBatch } from './ledger'
import { publishDataEngineEvent, withExponentialBackoff } from './resilience'

export interface BatchLedgerInsertRow {
  eventUuid: string
  agentMatchId: number | string
  sportKind: 'football' | 'rugby'
  teamSide: 'home' | 'away'
  playerSlot?: string | null
  squadPlayerId?: number | string | null
  playerName?: string | null
  category: string
  eventType: string
  outcome?: string | null
  subType?: string | null
  secondaryPlayerSlot?: string | null
  secondaryPlayerName?: string | null
  minute: number
  second: number
  period: '1H' | '2H' | 'ET1' | 'ET2'
  pitchX?: number | null
  pitchY?: number | null
  endX?: number | null
  endY?: number | null
  videoStartMs?: number | null
  videoEndMs?: number | null
  xgValue?: number | null
  xgModelVersion?: string | null
  bbox?: unknown
  confidence?: number | null
  source?: 'manual' | 'ai_cv' | 'import'
  verificationStatus?: 'verified' | 'suggested' | 'rejected'
  ledgerStatus: 'resolved' | 'pending_outcome' | 'revoked'
  linkedEventUuid?: string | null
  revokesEventUuid?: string | null
  supersedesEventUuid?: string | null
  note?: string | null
  recordedBy: number | string
  recordedAt: string
}

export interface BatchFlushResult {
  inserted: string[]
  duplicates: string[]
  batchesExecuted: number
}

export type BatchWriterFn = (
  matchId: string,
  rows: BatchLedgerInsertRow[],
) => Promise<{ inserted: string[]; duplicates: string[] }>

function shardForMatch(matchId: string, workerCount: number): number {
  let h = 2166136261
  for (let i = 0; i < matchId.length; i++) {
    h ^= matchId.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h) % Math.max(1, workerCount)
}

/**
 * Partitioned Worker Pool with Worker-Local Maps:
 * - Each worker shard owns an isolated Map<matchId, Map<eventUuid, row>> (zero lock contention).
 * - Coalesces duplicate eventUuids in memory before issuing a single bulk DB batch write.
 */
export class PartitionedIngestionPool {
  private readonly workerLocalMaps: Map<string, Map<string, BatchLedgerInsertRow>>[]
  private readonly workerChains: Promise<void>[]

  constructor(
    private readonly workerCount = 4,
    private readonly batchSize = 50,
    private readonly writer: BatchWriterFn,
  ) {
    this.workerLocalMaps = Array.from({ length: workerCount }, () => new Map())
    this.workerChains = Array.from({ length: workerCount }, () => Promise.resolve())
  }

  enqueue(matchId: string, rows: BatchLedgerInsertRow[]): number {
    const shard = shardForMatch(matchId, this.workerCount)
    const localMap = this.workerLocalMaps[shard]
    let matchBucket = localMap.get(matchId)
    if (!matchBucket) {
      matchBucket = new Map()
      localMap.set(matchId, matchBucket)
    }
    for (const r of rows) {
      if (!matchBucket.has(r.eventUuid)) {
        matchBucket.set(r.eventUuid, r)
      }
    }
    return shard
  }

  async flushMatch(matchId: string): Promise<BatchFlushResult> {
    const shard = shardForMatch(matchId, this.workerCount)
    const run = async (): Promise<BatchFlushResult> => {
      const localMap = this.workerLocalMaps[shard]
      const snapshotBucket = localMap.get(matchId)
      if (!snapshotBucket || snapshotBucket.size === 0) {
        return { inserted: [], duplicates: [], batchesExecuted: 0 }
      }
      // Swap out the bucket cleanly before yielding so concurrent enqueue()
      // calls write into a fresh bucket instead of racing our deletions (S-1).
      localMap.set(matchId, new Map())
      const items = Array.from(snapshotBucket.values())
      const inserted: string[] = []
      const duplicates: string[] = []
      let batchesExecuted = 0

      try {
        for (let i = 0; i < items.length; i += this.batchSize) {
          const chunk = items.slice(i, i + this.batchSize)
          const res = await withExponentialBackoff(() => this.writer(matchId, chunk), {
            retries: 3,
            baseMs: 80,
            timeoutMs: 8_000,
            label: `batchWrite(match=${matchId})`,
          })
          inserted.push(...res.inserted)
          duplicates.push(...res.duplicates)
          batchesExecuted++
          for (const row of chunk) snapshotBucket.delete(row.eventUuid)
        }
      } catch (err) {
        // Restore any uncommitted snapshot rows into the active bucket for lossless retry.
        const currentBucket = localMap.get(matchId) ?? new Map<string, BatchLedgerInsertRow>()
        for (const row of snapshotBucket.values()) {
          if (!currentBucket.has(row.eventUuid)) currentBucket.set(row.eventUuid, row)
        }
        if (currentBucket.size > 0) localMap.set(matchId, currentBucket)
        throw err
      }

      if ((localMap.get(matchId)?.size ?? 0) === 0) {
        localMap.delete(matchId)
      }

      if (inserted.length > 0) {
        publishDataEngineEvent({
          topic: 'match.events.committed',
          matchId,
          payload: { count: inserted.length, shard },
          emittedAt: new Date().toISOString(),
        })
      }

      return { inserted, duplicates, batchesExecuted }
    }

    const resultPromise = this.workerChains[shard].then(run)
    this.workerChains[shard] = resultPromise.then(
      () => undefined,
      () => undefined,
    )
    return resultPromise
  }
}

/**
 * Executes a single bulk INSERT ... ON CONFLICT (event_uuid) DO NOTHING against Postgres
 * when a raw pool is exposed, or falls back to Payload creates when mocked/non-pool.
 */
export async function bulkInsertMatchEvents(
  payload: Payload,
  _matchId: string,
  rows: BatchLedgerInsertRow[],
  opts?: { transactionID?: string | number },
): Promise<{ inserted: string[]; duplicates: string[] }> {
  if (!rows.length) return { inserted: [], duplicates: [] }

  const db = (payload as any)?.db
  const txSession = opts?.transactionID && db?.sessions ? db.sessions[opts.transactionID] : null
  const pool = txSession && typeof txSession.query === 'function' ? txSession : db?.pool
  const reqOpts = opts?.transactionID ? { req: { transactionID: opts.transactionID } as any } : {}

  const seqs = await allocateMonotonicLedgerSeqBatch(payload, rows.length)

  if (pool && typeof pool.query === 'function') {
    const cols = [
      'event_uuid',
      'agent_match_id',
      'sport_kind',
      'team_side',
      'player_slot',
      'squad_player_id',
      'player_name',
      'category',
      'event_type',
      'outcome',
      'sub_type',
      'secondary_player_slot',
      'secondary_player_name',
      'minute',
      'second',
      'period',
      'pitch_x',
      'pitch_y',
      'end_x',
      'end_y',
      'video_start_ms',
      'video_end_ms',
      'xg_value',
      'xg_model_version',
      'bbox',
      'confidence',
      'source',
      'verification_status',
      'ledger_status',
      'linked_event_uuid',
      'revokes_event_uuid',
      'supersedes_event_uuid',
      'note',
      'seq',
      'recorded_by_id',
      'recorded_at',
    ]
    const values: any[] = []
    const tuples: string[] = []

    rows.forEach((r, idx) => {
      const base = idx * cols.length
      const ph = cols.map((_, cIdx) => `$${base + cIdx + 1}`).join(', ')
      tuples.push(`(${ph})`)
      values.push(
        r.eventUuid,
        Number(r.agentMatchId),
        r.sportKind,
        r.teamSide,
        r.playerSlot ?? null,
        r.squadPlayerId != null ? Number(r.squadPlayerId) : null,
        r.playerName ?? null,
        r.category,
        r.eventType,
        r.outcome ?? null,
        r.subType ?? null,
        r.secondaryPlayerSlot ?? null,
        r.secondaryPlayerName ?? null,
        r.minute,
        r.second,
        r.period,
        r.pitchX ?? null,
        r.pitchY ?? null,
        r.endX ?? null,
        r.endY ?? null,
        r.videoStartMs ?? null,
        r.videoEndMs ?? null,
        r.xgValue ?? null,
        r.xgModelVersion ?? null,
        r.bbox != null ? JSON.stringify(r.bbox) : null,
        r.confidence ?? null,
        r.source ?? 'manual',
        r.verificationStatus ?? 'verified',
        r.ledgerStatus,
        r.linkedEventUuid ?? null,
        r.revokesEventUuid ?? null,
        r.supersedesEventUuid ?? null,
        r.note ?? null,
        seqs[idx],
        Number(r.recordedBy),
        r.recordedAt,
      )
    })

    const sqlText = `INSERT INTO "match_event_ledger" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES ${tuples.join(', ')} ON CONFLICT ("event_uuid") DO NOTHING RETURNING "event_uuid"`
    const res = await pool.query(sqlText, values)
    const insertedSet = new Set<string>((res?.rows ?? []).map((x: any) => String(x.event_uuid)))
    const inserted = rows.filter((r) => insertedSet.has(r.eventUuid)).map((r) => r.eventUuid)
    const duplicates = rows.filter((r) => !insertedSet.has(r.eventUuid)).map((r) => r.eventUuid)
    return { inserted, duplicates }
  }

  // Fallback for Payload mocks / non-pool environments
  const inserted: string[] = []
  const duplicates: string[] = []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const dup = await payload.find({
      collection: 'match-event-ledger' as any,
      where: { eventUuid: { equals: r.eventUuid } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
      ...reqOpts,
    })
    if (dup.docs.length) {
      duplicates.push(r.eventUuid)
      continue
    }
    await payload.create({
      collection: 'match-event-ledger' as any,
      data: {
        eventUuid: r.eventUuid,
        agentMatch: r.agentMatchId,
        sportKind: r.sportKind,
        teamSide: r.teamSide,
        playerSlot: r.playerSlot ?? undefined,
        squadPlayer: r.squadPlayerId ?? undefined,
        playerName: r.playerName ?? undefined,
        category: r.category,
        eventType: r.eventType,
        outcome: r.outcome ?? undefined,
        subType: r.subType ?? undefined,
        secondaryPlayerSlot: r.secondaryPlayerSlot ?? undefined,
        secondaryPlayerName: r.secondaryPlayerName ?? undefined,
        minute: r.minute,
        second: r.second,
        period: r.period,
        pitchX: r.pitchX ?? undefined,
        pitchY: r.pitchY ?? undefined,
        endX: r.endX ?? undefined,
        endY: r.endY ?? undefined,
        videoStartMs: r.videoStartMs ?? undefined,
        videoEndMs: r.videoEndMs ?? undefined,
        xgValue: r.xgValue ?? undefined,
        xgModelVersion: r.xgModelVersion ?? undefined,
        bbox: r.bbox ?? undefined,
        confidence: r.confidence ?? undefined,
        source: r.source ?? 'manual',
        verificationStatus: r.verificationStatus ?? 'verified',
        ledgerStatus: r.ledgerStatus,
        linkedEventUuid: r.linkedEventUuid ?? undefined,
        revokesEventUuid: r.revokesEventUuid ?? undefined,
        supersedesEventUuid: r.supersedesEventUuid ?? undefined,
        note: r.note ?? undefined,
        seq: seqs[i],
        recordedBy: r.recordedBy,
        recordedAt: r.recordedAt,
      } as any,
      overrideAccess: true,
      ...reqOpts,
    })
    inserted.push(r.eventUuid)
  }

  return { inserted, duplicates }
}
