import { describe, expect, it } from 'vitest'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { generateMatchInsights } from '@/lib/dataEngine/insights'
import { getEventDef, newEventUuid, triggersPendingOutcome } from '@/lib/dataEngine/dictionary'
import { classifyRuckSpeed, deriveAutoChainedEvents, resolveTapAction } from '@/lib/dataEngine/flow'

const base = (over: Partial<LedgerRow>): LedgerRow => ({
  eventUuid: newEventUuid(),
  sportKind: 'football',
  teamSide: 'home',
  category: 'goal',
  eventType: 'goal',
  minute: 10,
  second: 0,
  period: '1H',
  ledgerStatus: 'resolved',
  ...over,
})

describe('Data Engine Ledger Compiler', () => {
  it('generates valid monotonic UUIDv7 strings and detects dual-entry triggers', () => {
    const u1 = newEventUuid(1700000000000)
    const u2 = newEventUuid(1700000005000)
    expect(u1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(u2 > u1).toBe(true)
    expect(triggersPendingOutcome('football', 'shot-in-box', 'on-target')).toBe(true)
    expect(triggersPendingOutcome('football', 'shot-in-box', 'off-target')).toBe(false)
  })

  it('derives football score, own goals, assists, revokes, spatial zones, and teamStats', () => {
    const shotUuid = newEventUuid(1700000001000)
    const revokedGoalUuid = newEventUuid(1700000002000)

    const rows: LedgerRow[] = [
      base({ eventUuid: shotUuid, teamSide: 'home', category: 'shot', eventType: 'shot-in-box', outcome: 'on-target', minute: 12, playerName: 'Ali', pitchX: 84, pitchY: 50 }),
      base({ teamSide: 'home', category: 'goal', eventType: 'goal', subType: 'open-play', linkedEventUuid: shotUuid, minute: 12, playerName: 'Ali', secondaryPlayerName: 'Bora' }),
      base({ eventUuid: revokedGoalUuid, teamSide: 'away', category: 'goal', eventType: 'goal', minute: 20, playerName: 'Chuma' }),
      base({ teamSide: 'away', category: 'revoke', eventType: 'revoke', revokesEventUuid: revokedGoalUuid, minute: 21 }),
      base({ teamSide: 'away', category: 'goal', eventType: 'own-goal', minute: 35, playerName: 'Davu' }),
      base({ teamSide: 'home', category: 'distribution', eventType: 'progressive-pass', outcome: 'complete', minute: 40, playerName: 'Bora' }),
      base({ teamSide: 'home', category: 'distribution', eventType: 'progressive-pass', outcome: 'incomplete', minute: 41, playerName: 'Bora' }),
      base({ teamSide: 'away', category: 'shot', eventType: 'shot-out-box', outcome: 'blocked', minute: 55, playerName: 'Chuma' }),
      base({ teamSide: 'home', category: 'distribution', eventType: 'dribble', outcome: 'won', minute: 62, playerName: 'Ali', pitchX: 84, pitchY: 17 }),
    ]

    const res = compileMatchLedger(rows, 'football')
    expect(res.homeScore).toBe(2)
    expect(res.awayScore).toBe(0)
    expect(res.revokedCount).toBe(2)
    expect(res.globalEvents.map((e) => e.type)).toEqual(['goal', 'own-goal'])
    expect(res.zones.home.attacks.flanks).toEqual({ left: 1, center: 1, right: 0 })

    const shots = res.teamStats.find((s) => s.key === 'shots-on-target')
    expect(shots).toEqual({ key: 'shots-on-target', home: 1, away: 0, homeOf: 1, awayOf: 1 })
    const passes = res.teamStats.find((s) => s.key === 'passes')
    expect(passes).toEqual({ key: 'passes', home: 1, away: 0, homeOf: 2, awayOf: 0 })
  })

  it('derives rugby scores, try sources/origins, set pieces, penalties, possession, and minutes played', () => {
    const rows: LedgerRow[] = [
      base({ sportKind: 'rugby', teamSide: 'home', category: 'meta', eventType: 'possession-state', subType: 'opp-half', outcome: 'in-play', minute: 0, second: 0 }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'meta', eventType: 'possession-state', subType: 'own-half', outcome: 'in-play', minute: 40, second: 0 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'try', subType: 'lineout', minute: 8, playerSlot: 'h8', playerName: 'Kip', pitchX: 85, pitchY: 17 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'conversion', outcome: 'made', minute: 9, playerSlot: 'h10', playerName: 'Sam', pitchX: 85, pitchY: 50 }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'rugby-score', eventType: 'penalty-goal', outcome: 'made', minute: 18, playerSlot: 'a10', playerName: 'Tom', pitchX: 60, pitchY: 50 }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'discipline', eventType: 'penalty-conceded', subType: 'scrum', outcome: 'kick-to-touch', minute: 25 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-setpiece', eventType: 'lineout', subType: 'own-release', outcome: 'won', minute: 22 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-setpiece', eventType: 'lineout', subType: 'own-maul', outcome: 'lost', minute: 28 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'sub', eventType: 'sub', playerSlot: 'h20', playerName: 'Ben', secondaryPlayerSlot: 'h8', secondaryPlayerName: 'Kip', minute: 60 }),
    ]

    const res = compileMatchLedger(rows, 'rugby', {
      rosters: {
        home: [
          { slotId: 'h8', name: 'Kip', shirtNumber: 8, position: 'FWD', isStarter: true },
          { slotId: 'h10', name: 'Sam', shirtNumber: 10, position: 'FH', isStarter: true },
          { slotId: 'h20', name: 'Ben', shirtNumber: 20, position: 'FWD', isStarter: false },
        ],
      },
    })
    expect(res.homeScore).toBe(7)
    expect(res.awayScore).toBe(3)
    expect(res.rugby.home.trySources.lineout).toBe(1)
    expect(res.rugby.home.tryOrigins.inside22).toBe(1)
    expect(res.rugby.home.tryUnits.forwards).toBe(1)
    expect(res.rugby.away.penaltyByFacet.scrum).toBe(1)
    expect(res.rugby.away.penaltyOptions['kick-to-touch']).toBe(1)
    expect(res.kickMap.length).toBe(2)
    expect(res.possession.tracked).toBe(true)
    expect(res.possession.homePossessionPct).toBe(50)

    const kip = res.playerStats.find((p) => p.playerName === 'Kip')
    const ben = res.playerStats.find((p) => p.playerName === 'Ben')
    expect(kip?.minutesPlayed).toBe(60)
    expect(ben?.minutesPlayed).toBe(20)
  })

  it('compiles extended rugby metrics (held-up, penalty-gain, charge-down, step-out, lineout/restart splits, rugby-assist)', () => {
    const rows: LedgerRow[] = [
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'held-up', subType: 'attacking', outcome: 'goal-line-dropout', minute: 5, playerName: 'Kip' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-attack', eventType: 'penalty-gain', subType: 'kick-to-touch', outcome: 'gained', minute: 10, playerName: 'Sam' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-defense', eventType: 'charge-down', subType: 'box-kick', outcome: 'won', minute: 12, playerName: 'Kip' }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'rugby-defense', eventType: 'step-out', subType: 'forced-out', outcome: 'lost', minute: 15, playerName: 'Tom' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-attack', eventType: 'kick-reception', subType: 'clean-catch', outcome: 'retained', minute: 18, playerName: 'Sam' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-setpiece', eventType: 'lineout-throw', subType: 'middle', outcome: 'accurate', minute: 20, playerName: 'Hooker' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-setpiece', eventType: 'lineout-jumper', subType: 'own-throw', outcome: 'won', minute: 20, playerName: 'Lock' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-setpiece', eventType: 'restart-reception', subType: 'clean', outcome: 'won', minute: 25, playerName: 'Kip' }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'rugby-setpiece', eventType: 'restart-retrieval', subType: 'chaser', outcome: 'won', minute: 27, playerName: 'Tom' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-play', eventType: 'advantage-gained', subType: 'penalty', outcome: 'played-on', minute: 30 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'score-against', subType: 'try', outcome: 'conceded', minute: 35 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-attack', eventType: 'rugby-assist', subType: 'try-assist', outcome: 'complete', minute: 42, playerName: 'Sam' }),
    ]
    const res = compileMatchLedger(rows, 'rugby')
    expect(res.homeScore).toBe(0)
    expect(res.sideTotals.home.heldUp).toBe(1)
    expect(res.sideTotals.home.penaltyGains).toBe(1)
    expect(res.sideTotals.home.chargeDownsWon).toBe(1)
    expect(res.sideTotals.away.stepOuts).toBe(1)
    expect(res.rugby.away.turnoversConceded['step-out']).toBe(1)
    expect(res.sideTotals.home.kickReceptionsWon).toBe(1)
    expect(res.sideTotals.home.lineoutThrowsAccurate).toBe(1)
    expect(res.sideTotals.home.lineoutJumpsWon).toBe(1)
    expect(res.sideTotals.home.restartReceptionsWon).toBe(1)
    expect(res.sideTotals.away.restartRetrievalsWon).toBe(1)
    expect(res.sideTotals.home.advantagesGained).toBe(1)
    expect(res.sideTotals.home.scoresAgainst).toBe(1)
    expect(res.sideTotals.home.rugbyAssists).toBe(1)
    const sam = res.playerStats.find((p) => p.playerName === 'Sam')
    expect(sam?.assists).toBe(1)
  })

  it('handles single/double-tap opposite outcomes, auto-assist Pass->Goal chaining, GK splits & Rugby <3s rucks', () => {
    const progPassDef = getEventDef('football', 'progressive-pass')!
    expect(resolveTapAction(progPassDef, 1)).toEqual({ eventType: 'progressive-pass', outcome: 'complete' })
    expect(resolveTapAction(progPassDef, 2)).toEqual({ eventType: 'progressive-pass', outcome: 'complete' })
    const passDef = getEventDef('football', 'pass')!
    expect(resolveTapAction(passDef, 1)).toEqual({ eventType: 'pass', outcome: 'complete' })
    expect(resolveTapAction(passDef, 2)).toEqual({ eventType: 'pass', outcome: 'incomplete' })
    const secondBallDef = getEventDef('football', 'second-ball')!
    expect(resolveTapAction(secondBallDef, 1)).toEqual({ eventType: 'second-ball', outcome: 'won' })
    expect(resolveTapAction(secondBallDef, 2)).toEqual({ eventType: 'second-ball', outcome: 'lost' })
    expect(
      resolveTapAction({ ...getEventDef('football', 'ball-won')!, oppositeEventType: 'ball-lost' }, 2),
    ).toEqual({ eventType: 'ball-lost', outcome: 'lost' })

    const chained = deriveAutoChainedEvents(
      'football',
      {
        eventUuid: newEventUuid(1700000030000),
        teamSide: 'home',
        playerSlot: 'h9',
        playerName: 'Aboubakar',
        eventType: 'goal',
        outcome: 'scored',
        minute: 22,
        second: 15,
        period: '1H',
        recordedAt: new Date().toISOString(),
      },
      [
        {
          eventUuid: newEventUuid(1700000025000),
          teamSide: 'home',
          playerSlot: 'h7',
          playerName: 'Bassogog',
          eventType: 'pass',
          outcome: 'complete',
          minute: 22,
          second: 5,
        },
      ],
    )
    expect(chained.enrichedPrimary.secondaryPlayerName).toBe('Bassogog')
    expect(chained.extraEvents.map((e) => e.eventType)).toEqual(['assist', 'key-pass'])

    const fb = compileMatchLedger(
      [
        base({ eventType: 'gk-goal-kick', category: 'gk', outcome: 'complete', playerName: 'Onana', minute: 5 }),
        base({ eventType: 'gk-run-out', category: 'gk', outcome: 'successful', playerName: 'Onana', minute: 10 }),
        base({ eventType: 'cross-left', category: 'cross', outcome: 'complete', playerName: 'Bassogog', minute: 12 }),
        base({ eventType: 'set-piece-chance', category: 'shot', outcome: 'created', playerName: 'Bassogog', minute: 12 }),
        base({ eventType: 'interception', category: 'defense', subType: 'opp-half', outcome: 'won', playerName: 'Baleba', minute: 14 }),
        base({ eventType: 'progressive-pass', category: 'distribution', outcome: 'complete', playerName: 'Zambo', pitchX: 30, pitchY: 40, endX: 70, endY: 20, minute: 15 }),
      ],
      'football',
    )
    expect(fb.sideTotals.home.gkGoalKicksComplete).toBe(1)
    expect(fb.sideTotals.home.gkRunOutsSuccessful).toBe(1)
    expect(fb.sideTotals.home.crossesLeftComplete).toBe(1)
    expect(fb.timeBuckets[0].homeChances).toBe(1)
    expect(fb.timeBuckets[0].homeDefActions).toBe(1)
    expect(fb.passMap).toHaveLength(1)

    expect(classifyRuckSpeed(10000, 12400)).toBe('under-3s')
    expect(classifyRuckSpeed(10000, 14500)).toBe('over-3s')
    const rb = compileMatchLedger(
      [
        base({ sportKind: 'rugby', eventType: 'ruck', category: 'rugby-play', outcome: 'won', videoStartMs: 1000, videoEndMs: 3200, minute: 3 }),
        base({ sportKind: 'rugby', eventType: 'ruck', category: 'rugby-play', outcome: 'won', videoStartMs: 5000, videoEndMs: 9200, minute: 4 }),
        base({ sportKind: 'rugby', eventType: 'scrum', category: 'rugby-setpiece', outcome: 'tighthead', minute: 8 }),
        base({ sportKind: 'rugby', eventType: 'knock-on', category: 'rugby-defense', outcome: 'lost', minute: 12 }),
        base({ sportKind: 'rugby', eventType: 'lost-in-tackle', category: 'rugby-defense', outcome: 'lost', minute: 14 }),
        base({ sportKind: 'rugby', eventType: 'assist-tackle', category: 'rugby-defense', outcome: 'completed', minute: 16 }),
        base({ sportKind: 'rugby', eventType: 'no8-pickup', category: 'rugby-setpiece', subType: 'blind', outcome: 'gain', minute: 18 }),
        base({ sportKind: 'rugby', eventType: 'base-pass', category: 'rugby-attack', subType: 'scrum', outcome: 'complete', minute: 19 }),
        base({ sportKind: 'rugby', eventType: 'penalty-gain', category: 'rugby-attack', subType: 'goalable-not-taken', minute: 20 }),
      ],
      'rugby',
    )
    expect(rb.rugby.home.ruckSpeed).toEqual({ under3s: 1, over3s: 1 })
    expect(rb.rugby.home.tightheads).toBe(1)
    expect(rb.rugby.home.knockOns).toBe(1)
    expect(rb.rugby.home.lostInTackle).toBe(1)
    expect(rb.rugby.home.assistTackles).toBe(1)
    expect(rb.rugby.home.no8Pickups).toBe(1)
    expect(rb.rugby.home.basePasses).toEqual({ scrum: 1, lineout: 0, ruck: 0, maul: 0, complete: 1, total: 1 })
    expect(rb.rugby.home.goalableNotTaken).toBe(1)
    const ins = generateMatchInsights(rb, 'Kabras', 'KCB')
    expect(ins.passMapTakeaway).toContain('Ruck tempo')
    expect(ins.all).toHaveLength(4)
  })
})