import { describe, expect, it } from 'vitest'
import { DoubleEntryCreditLedger } from '@/lib/dataEngine/ledger'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { deriveAutoChainedEvents } from '@/lib/dataEngine/flow'
import {
  PITCH_HEIGHT,
  PITCH_WIDTH,
  buildFormationTokens,
  scalePitchY,
} from '@/lib/dataEngine/pitchGeometry'
import {
  PartitionedIngestionPool,
  type BatchLedgerInsertRow,
} from '@/lib/dataEngine/batchWorker'
import {
  FOOTBALL_METRICS,
  RUGBY_METRICS,
  resolveVisualAxesForSport,
  type VisualPlayerAggregate,
} from '@/lib/dataEngine/visualsMetrics'

function createRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s += 0x6d2b79f5
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min
}

function shuffle<T>(rng: () => number, arr: readonly T[]): T[] {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

describe('Data Engine Formal Invariants (Property-Based)', () => {
  it('DoubleEntryCreditLedger preserves zero-sum balance, non-negative accounts, monotonic seq, and replay idempotency', () => {
    const rng = createRng(20261129)
    const accounts = ['treasury', 'comp:1', 'comp:2', 'user:10', 'user:20']

    for (let trial = 0; trial < 50; trial++) {
      const init: Record<string, number> = {}
      let initialTotal = 0
      for (const a of accounts) {
        const v = randInt(rng, 0, 50)
        init[a] = v
        initialTotal += v
      }
      const ledger = new DoubleEntryCreditLedger(init)
      const appliedKeys: string[] = []

      for (let step = 0; step < 30; step++) {
        const fromIdx = randInt(rng, 0, accounts.length - 1)
        const toIdx = (fromIdx + randInt(rng, 1, accounts.length - 1)) % accounts.length
        const fromAccount = accounts[fromIdx]
        const toAccount = accounts[toIdx]
        const amount = randInt(rng, 1, 30)

        // Occasionally replay an already applied key
        if (appliedKeys.length > 0 && rng() < 0.25) {
          const replayKey = appliedKeys[randInt(rng, 0, appliedKeys.length - 1)]
          const preTotal = accounts.reduce((s, a) => s + ledger.getBalance(a), 0)
          const preLen = ledger.getRows().length
          const res = ledger.postPair({
            idempotencyKey: replayKey,
            correlationId: `corr-${trial}-${step}`,
            fromAccount,
            toAccount,
            entryType: 'credit_grant',
            amount,
          })
          expect(res.applied).toBe(false)
          expect(ledger.getRows().length).toBe(preLen)
          expect(accounts.reduce((s, a) => s + ledger.getBalance(a), 0)).toBe(preTotal)
          continue
        }

        const key = `k-${trial}-${step}`
        const fromBal = ledger.getBalance(fromAccount)
        if (amount > fromBal) {
          expect(() =>
            ledger.postPair({
              idempotencyKey: key,
              correlationId: `c-${trial}-${step}`,
              fromAccount,
              toAccount,
              entryType: 'reserve_match',
              amount,
            }),
          ).toThrow(/Insufficient balance/)
        } else {
          const res = ledger.postPair({
            idempotencyKey: key,
            correlationId: `c-${trial}-${step}`,
            fromAccount,
            toAccount,
            entryType: 'credit_grant',
            amount,
          })
          expect(res.applied).toBe(true)
          appliedKeys.push(key)
        }

        expect(ledger.verifyBalanced()).toBe(true)
        let runningTotal = 0
        for (const a of accounts) {
          const bal = ledger.getBalance(a)
          expect(Number.isInteger(bal)).toBe(true)
          expect(bal).toBeGreaterThanOrEqual(0)
          runningTotal += bal
        }
        expect(runningTotal).toBe(initialTotal)
      }

      const rows = ledger.getRows()
      for (let i = 0; i < rows.length; i++) {
        expect(rows[i].seq).toBe(i + 1)
      }
    }
  })

  it('compileMatchLedger is idempotent and order-independent under arbitrary revocations and amendments', () => {
    const rng = createRng(424242)
    const fbTypes = ['pass', 'shot-in-box', 'goal', 'tackle', 'interception', 'yellow-card'] as const
    const rbTypes = ['rugby-pass', 'try', 'conversion', 'tackle', 'ball-carry', 'penalty-conceded'] as const

    for (let trial = 0; trial < 40; trial++) {
      const sport = trial % 2 === 0 ? 'football' : 'rugby'
      const types = sport === 'football' ? fbTypes : rbTypes
      const baseEvents: LedgerRow[] = []

      for (let i = 0; i < 20; i++) {
        const eventType = types[randInt(rng, 0, types.length - 1)]
        const teamSide = rng() < 0.5 ? 'home' : 'away'
        const playerIdx = randInt(rng, 1, 6)
        baseEvents.push({
          eventUuid: `01900000-0000-7000-8000-${String(trial * 100 + i).padStart(12, '0')}`,
          sportKind: sport,
          teamSide,
          playerSlot: `${teamSide}-${playerIdx}`,
          playerName: `${teamSide === 'home' ? 'Home' : 'Away'} P${playerIdx}`,
          category: 'action',
          eventType,
          outcome: eventType === 'conversion' ? (rng() < 0.6 ? 'made' : 'missed') : 'complete',
          minute: randInt(rng, 1, sport === 'rugby' ? 80 : 90),
          second: randInt(rng, 0, 59),
          period: '1H',
          pitchX: randInt(rng, 5, 95),
          pitchY: randInt(rng, 5, 95),
          ledgerStatus: 'resolved',
        })
      }

      const extras: LedgerRow[] = []
      baseEvents.forEach((ev, idx) => {
        if (rng() < 0.2) {
          extras.push({
            eventUuid: `01900000-0000-7000-9000-${String(trial * 100 + idx).padStart(12, '0')}`,
            sportKind: sport,
            teamSide: ev.teamSide,
            category: 'revoke',
            eventType: 'revoke',
            minute: ev.minute,
            revokesEventUuid: ev.eventUuid,
            ledgerStatus: 'resolved',
          })
        } else if (rng() < 0.3) {
          const newIdx = randInt(rng, 7, 11)
          extras.push({
            eventUuid: `01900000-0000-7000-a000-${String(trial * 100 + idx).padStart(12, '0')}`,
            sportKind: sport,
            teamSide: ev.teamSide,
            playerSlot: `${ev.teamSide}-${newIdx}`,
            playerName: `${ev.teamSide === 'home' ? 'Home' : 'Away'} Sub${newIdx}`,
            category: ev.category,
            eventType: ev.eventType,
            minute: ev.minute,
            supersedesEventUuid: ev.eventUuid,
            ledgerStatus: 'resolved',
          })
        }
      })

      const combined = [...baseEvents, ...extras]
      const compiledA = compileMatchLedger(combined, sport)
      const compiledB = compileMatchLedger(shuffle(rng, combined), sport)
      const compiledRepeat = compileMatchLedger(combined, sport)

      expect(compiledB.homeScore).toBe(compiledA.homeScore)
      expect(compiledB.awayScore).toBe(compiledA.awayScore)
      expect(compiledB.homeTries).toBe(compiledA.homeTries)
      expect(compiledB.awayTries).toBe(compiledA.awayTries)
      expect(compiledB.activeEventCount).toBe(compiledA.activeEventCount)
      expect(compiledB.sideTotals).toEqual(compiledA.sideTotals)
      expect(compiledRepeat).toEqual(compiledA)

      const normPlayers = (list: typeof compiledA.playerStats) =>
        [...list].sort((x, y) => x.key.localeCompare(y.key))
      expect(normPlayers(compiledB.playerStats)).toEqual(normPlayers(compiledA.playerStats))

      // Revoking all base events yields zero scores and zero active events
      const allRevokes: LedgerRow[] = baseEvents.map((ev, idx) => ({
        eventUuid: `01900000-0000-7000-f000-${String(trial * 100 + idx).padStart(12, '0')}`,
        sportKind: sport,
        teamSide: ev.teamSide,
        category: 'revoke',
        eventType: 'revoke',
        minute: ev.minute,
        revokesEventUuid: ev.eventUuid,
        ledgerStatus: 'resolved',
      }))
      const zeroed = compileMatchLedger(shuffle(rng, [...baseEvents, ...allRevokes]), sport)
      expect(zeroed.homeScore).toBe(0)
      expect(zeroed.awayScore).toBe(0)
      expect(zeroed.activeEventCount).toBe(0)
    }
  })

  it('deriveAutoChainedEvents always attributes the most recent eligible pass regardless of feed order', () => {
    const rng = createRng(1337)

    for (let trial = 0; trial < 50; trial++) {
      const sport = trial % 2 === 0 ? 'football' : 'rugby'
      const side: 'home' | 'away' = rng() < 0.5 ? 'home' : 'away'
      const oppSide: 'home' | 'away' = side === 'home' ? 'away' : 'home'
      const scorerSlot = `${side}-9`
      const scorerName = 'Striker Nine'
      const scoreSec = randInt(rng, 200, 4800)
      const scoreMin = Math.floor(scoreSec / 60)
      const scoreRemSec = scoreSec % 60

      // Two valid passes within 120s at distinct timestamps
      const olderOffset = randInt(rng, 40, 110)
      const newerOffset = randInt(rng, 1, olderOffset - 1)
      const olderSec = scoreSec - olderOffset
      const newerSec = scoreSec - newerOffset

      const feed = [
        // Stale (>120s)
        {
          eventUuid: `stale-${trial}`,
          teamSide: side,
          playerSlot: `${side}-4`,
          playerName: 'Stale Mid',
          eventType: sport === 'football' ? 'pass' : 'rugby-pass',
          outcome: 'complete',
          minute: Math.floor((scoreSec - 135) / 60),
          second: (scoreSec - 135) % 60,
        },
        // Incomplete closer pass (must be ignored)
        {
          eventUuid: `inc-${trial}`,
          teamSide: side,
          playerSlot: `${side}-5`,
          playerName: 'Incomplete Passer',
          eventType: sport === 'football' ? 'pass' : 'rugby-pass',
          outcome: sport === 'football' ? 'incomplete' : 'bad-pass',
          minute: Math.floor((scoreSec - 1) / 60),
          second: (scoreSec - 1) % 60,
        },
        // Opponent pass (must be ignored)
        {
          eventUuid: `opp-${trial}`,
          teamSide: oppSide,
          playerSlot: `${oppSide}-6`,
          playerName: 'Opponent Mid',
          eventType: sport === 'football' ? 'pass' : 'rugby-pass',
          outcome: 'complete',
          minute: Math.floor((scoreSec - 1) / 60),
          second: (scoreSec - 1) % 60,
        },
        // Older valid pass
        {
          eventUuid: `older-${trial}`,
          teamSide: side,
          playerSlot: `${side}-8`,
          playerName: 'Older Builder',
          eventType: sport === 'football' ? 'progressive-pass' : 'rugby-pass',
          outcome: 'complete',
          minute: Math.floor(olderSec / 60),
          second: olderSec % 60,
        },
        // Most recent valid pass (must win!)
        {
          eventUuid: `newer-${trial}`,
          teamSide: side,
          playerSlot: `${side}-10`,
          playerName: 'True Assister',
          eventType: sport === 'football' ? 'pass' : 'base-pass',
          outcome: 'complete',
          minute: Math.floor(newerSec / 60),
          second: newerSec % 60,
        },
      ]

      const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
        sport,
        {
          eventUuid: `goal-${trial}`,
          teamSide: side,
          playerSlot: scorerSlot,
          playerName: scorerName,
          eventType: sport === 'football' ? 'goal' : 'try',
          outcome: 'scored',
          minute: scoreMin,
          second: scoreRemSec,
          period: '1H',
          recordedAt: new Date().toISOString(),
        },
        shuffle(rng, feed),
      )

      expect(enrichedPrimary.secondaryPlayerName).toBe('True Assister')
      expect(enrichedPrimary.secondaryPlayerSlot).toBe(`${side}-10`)
      const assistType = sport === 'football' ? 'assist' : 'rugby-assist'
      const assistRow = extraEvents.find((e) => e.eventType === assistType)
      expect(assistRow?.playerName).toBe('True Assister')
    }
  })

  it('buildFormationTokens enforces home/away disjointness and canonical 0..100 x 0..64 bounds', () => {
    const rng = createRng(998877)

    for (let trial = 0; trial < 40; trial++) {
      const sport = trial % 2 === 0 ? 'football' : 'rugby'
      const hCount = randInt(rng, 1, 20)
      const aCount = randInt(rng, 1, 20)
      const homeRoster = Array.from({ length: hCount }, (_, i) => ({
        slotId: `home-${i + 1}`,
        name: `Home Player ${i + 1}`,
        shirtNumber: i + 1,
      }))
      const awayRoster = Array.from({ length: aCount }, (_, i) => ({
        slotId: `away-${i + 1}`,
        name: `Away Player ${i + 1}`,
        shirtNumber: i + 1,
      }))

      const tokens = buildFormationTokens(sport, homeRoster, awayRoster)
      const homeTokens = tokens.filter((t) => t.teamSide === 'home')
      const awayTokens = tokens.filter((t) => t.teamSide === 'away')
      const cap = sport === 'rugby' ? 15 : 11

      expect(homeTokens.length).toBe(Math.min(hCount, cap))
      expect(awayTokens.length).toBe(Math.min(aCount, cap))

      const homeIds = new Set(homeTokens.map((t) => t.slotId))
      const awayIds = new Set(awayTokens.map((t) => t.slotId))
      for (const id of homeIds) {
        expect(awayIds.has(id)).toBe(false)
      }

      for (const t of tokens) {
        expect(t.x).toBeGreaterThanOrEqual(0)
        expect(t.x).toBeLessThanOrEqual(PITCH_WIDTH)
        expect(t.y).toBeGreaterThanOrEqual(0)
        expect(t.y).toBeLessThanOrEqual(100)
        const scaledY = scalePitchY(t.y)
        expect(scaledY).toBeGreaterThanOrEqual(0)
        expect(scaledY).toBeLessThanOrEqual(PITCH_HEIGHT)
      }

      for (const t of homeTokens) {
        expect(t.x).toBeLessThanOrEqual(46)
      }
      for (const t of awayTokens) {
        expect(t.x).toBeGreaterThanOrEqual(54)
      }

      const avgHomeX = homeTokens.reduce((s, t) => s + t.x, 0) / homeTokens.length
      const avgAwayX = awayTokens.reduce((s, t) => s + t.x, 0) / awayTokens.length
      expect(avgHomeX).toBeLessThan(avgAwayX)

      const flipped = buildFormationTokens(sport, homeRoster, awayRoster, { flipSides: true })
      expect(flipped.length).toBe(tokens.length)
      flipped.forEach((ft, idx) => {
        expect(ft.x).toBe(100 - tokens[idx].x)
        expect(ft.y).toBe(tokens[idx].y)
      })
    }
  })

  it('PartitionedIngestionPool guarantees zero data loss on writer failure and exactly-once deduplication', async () => {
    const rng = createRng(777111)

    for (let trial = 0; trial < 8; trial++) {
      const committed = new Set<string>()
      let failuresLeft = trial < 5 ? randInt(rng, 1, 2) : 4 // 4 failures exhausts 3 retries on first flush

      const pool = new PartitionedIngestionPool(4, 15, async (_matchId, chunk) => {
        if (failuresLeft > 0) {
          failuresLeft--
          throw Object.assign(new Error('Transient deadlock timeout'), { code: '40001' })
        }
        const inserted: string[] = []
        const duplicates: string[] = []
        for (const r of chunk) {
          if (committed.has(r.eventUuid)) duplicates.push(r.eventUuid)
          else {
            committed.add(r.eventUuid)
            inserted.push(r.eventUuid)
          }
        }
        return { inserted, duplicates }
      })

      const count = randInt(rng, 10, 45)
      const uniqueIds: string[] = []
      const rows: BatchLedgerInsertRow[] = []
      for (let i = 0; i < count; i++) {
        const uuid = `ev-${trial}-${i}`
        uniqueIds.push(uuid)
        const base: BatchLedgerInsertRow = {
          eventUuid: uuid,
          agentMatchId: trial + 1,
          sportKind: 'football',
          teamSide: 'home',
          category: 'action',
          eventType: 'pass',
          minute: i + 1,
          second: 0,
          period: '1H',
          ledgerStatus: 'resolved',
          recordedBy: 1,
          recordedAt: new Date().toISOString(),
        }
        rows.push(base)
        if (rng() < 0.3) rows.push({ ...base }) // duplicate
      }

      const matchId = `match-${trial}`
      pool.enqueue(matchId, shuffle(rng, rows))

      if (trial < 5) {
        const res = await pool.flushMatch(matchId)
        expect(res.inserted.length).toBe(uniqueIds.length)
      } else {
        await expect(pool.flushMatch(matchId)).rejects.toThrow(/Transient deadlock timeout/)
        // Bucket must remain intact so next flush recovers 100% of items!
        failuresLeft = 0
        const recovery = await pool.flushMatch(matchId)
        expect(recovery.inserted.length + committed.size).toBeGreaterThanOrEqual(uniqueIds.length)
      }

      expect(committed.size).toBe(uniqueIds.length)
      for (const id of uniqueIds) {
        expect(committed.has(id)).toBe(true)
      }
    }
  })

  it('VisualsBuilder sport-switch always yields valid xMetric and yMetric for the target sport', () => {
    const rng = createRng(555333)
    const allKeys: (keyof VisualPlayerAggregate)[] = [
      ...FOOTBALL_METRICS.map((m) => m.id),
      ...RUGBY_METRICS.map((m) => m.id),
    ]

    for (let trial = 0; trial < 50; trial++) {
      let curX = allKeys[randInt(rng, 0, allKeys.length - 1)]
      let curY = allKeys[randInt(rng, 0, allKeys.length - 1)]

      for (let step = 0; step < 6; step++) {
        const nextSport = rng() < 0.5 ? 'football' : 'rugby'
        const res = resolveVisualAxesForSport(nextSport, curX, curY)
        const validIds = new Set(
          (nextSport === 'football' ? FOOTBALL_METRICS : RUGBY_METRICS).map((m) => m.id),
        )
        expect(validIds.has(res.xMetric)).toBe(true)
        expect(validIds.has(res.yMetric)).toBe(true)
        if (validIds.has(curX)) expect(res.xMetric).toBe(curX)
        if (validIds.has(curY)) expect(res.yMetric).toBe(curY)
        curX = res.xMetric
        curY = res.yMetric
      }
    }
  })
})