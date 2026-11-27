import { describe, expect, it, vi } from 'vitest'
import { PartitionedIngestionPool, type BatchLedgerInsertRow } from '@/lib/dataEngine/batchWorker'
import {
  BoundedTTLCache,
  CircuitBreaker,
  CircuitOpenError,
  DataEngineRateLimitError,
  debounce,
  enforceDataEngineRateLimit,
  publishDataEngineEvent,
  resetDataEngineRateLimits,
  subscribeDataEngineEvents,
  withExponentialBackoff,
} from '@/lib/dataEngine/resilience'

const makeRow = (eventUuid: string, matchId = 'm1'): BatchLedgerInsertRow => ({
  eventUuid,
  agentMatchId: matchId,
  sportKind: 'football',
  teamSide: 'home',
  category: 'shot',
  eventType: 'shot-in-box',
  minute: 12,
  second: 10,
  period: '1H',
  ledgerStatus: 'resolved',
  recordedBy: 1,
  recordedAt: new Date().toISOString(),
})

describe('Data Engine Resilience, Debounce & Worker-Local Batch Ingestion', () => {
  it('debounces rapid UI note/filter calls into a single trailing execution', async () => {
    vi.useFakeTimers()
    const spy = vi.fn()
    const d = debounce(spy, 250)

    d('a')
    d('ab')
    d('abc')
    expect(spy).not.toHaveBeenCalled()

    vi.advanceTimersByTime(250)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith('abc')
    vi.useRealTimers()
  })

  it('enforces sliding-window rate limits, TTL caching, and Pub/Sub cache invalidation', () => {
    resetDataEngineRateLimits()
    const now = 1_000_000
    enforceDataEngineRateLimit('sync:u1', 2, 10_000, now)
    enforceDataEngineRateLimit('sync:u1', 2, 10_000, now + 100)
    expect(() => enforceDataEngineRateLimit('sync:u1', 2, 10_000, now + 200)).toThrow(
      DataEngineRateLimitError,
    )

    const cache = new BoundedTTLCache(10)
    cache.set('report:9', { goals: 2 }, 5_000)
    expect(cache.get('report:9')).toEqual({ goals: 2 })

    const seen: string[] = []
    const unsub = subscribeDataEngineEvents('match.events.committed', (ev) => seen.push(ev.matchId))
    publishDataEngineEvent({
      topic: 'match.events.committed',
      matchId: '9',
      payload: { count: 3 },
      emittedAt: new Date().toISOString(),
    })
    unsub()
    expect(seen).toEqual(['9'])
  })

  it('opens circuit breaker after threshold failures and recovers in HALF_OPEN after cooldown', async () => {
    const cb = new CircuitBreaker('python-cv', { failureThreshold: 2, cooldownMs: 1_000 })
    await expect(cb.exec(async () => { throw new Error('CV down 1') }, 1000)).rejects.toThrow()
    await expect(cb.exec(async () => { throw new Error('CV down 2') }, 1000)).rejects.toThrow()
    expect(cb.getState(1000)).toBe('OPEN')

    await expect(cb.exec(async () => 'ok', 1000)).rejects.toThrow(CircuitOpenError)
    const recovered = await cb.exec(async () => 'ok', Date.now() + 2_000)
    expect(recovered).toBe('ok')
    expect(cb.getState()).toBe('CLOSED')
  })

  it('retries transient failures with exponential backoff and coalesces worker-local maps into batch DB writes', async () => {
    let tries = 0
    const writer = vi.fn(async (_matchId: string, rows: BatchLedgerInsertRow[]) => {
      tries++
      if (tries === 1) {
        const err: any = new Error('deadlock detected')
        err.code = '40P01'
        throw err
      }
      return { inserted: rows.map((r) => r.eventUuid), duplicates: [] }
    })

    const pool = new PartitionedIngestionPool(4, 50, writer)
    const s1 = pool.enqueue('match-77', [makeRow('u1', 'match-77'), makeRow('u2', 'match-77')])
    const s2 = pool.enqueue('match-77', [makeRow('u2', 'match-77'), makeRow('u3', 'match-77')])
    expect(s1).toBe(s2)

    const res = await pool.flushMatch('match-77')
    expect(res.inserted).toEqual(['u1', 'u2', 'u3'])
    expect(res.batchesExecuted).toBe(1)
    expect(writer).toHaveBeenCalledTimes(2) // 1 transient deadlock retry + 1 bulk write for 3 unique rows

    let attempts = 0
    const val = await withExponentialBackoff(
      async () => {
        attempts++
        if (attempts < 2) throw Object.assign(new Error('timeout'), { status: 503 })
        return 'synced'
      },
      { retries: 3, baseMs: 1, maxMs: 5 },
    )
    expect(val).toBe('synced')
    expect(attempts).toBe(2)
  })
})
