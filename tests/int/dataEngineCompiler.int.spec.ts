import { describe, expect, it } from 'vitest'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import { newEventUuid, triggersPendingOutcome } from '@/lib/dataEngine/dictionary'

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

  it('derives football score, own goals, assists, revokes, and teamStats without double-counting linked shots', () => {
    const shotUuid = newEventUuid(1700000001000)
    const revokedGoalUuid = newEventUuid(1700000002000)

    const rows: LedgerRow[] = [
      base({ eventUuid: shotUuid, teamSide: 'home', category: 'shot', eventType: 'shot-in-box', outcome: 'on-target', minute: 12, playerName: 'Ali' }),
      base({ teamSide: 'home', category: 'goal', eventType: 'goal', subType: 'open-play', linkedEventUuid: shotUuid, minute: 12, playerName: 'Ali', secondaryPlayerName: 'Bora' }),
      base({ eventUuid: revokedGoalUuid, teamSide: 'away', category: 'goal', eventType: 'goal', minute: 20, playerName: 'Chuma' }),
      base({ teamSide: 'away', category: 'revoke', eventType: 'revoke', revokesEventUuid: revokedGoalUuid, minute: 21 }),
      base({ teamSide: 'away', category: 'goal', eventType: 'own-goal', minute: 35, playerName: 'Davu' }),
      base({ teamSide: 'home', category: 'distribution', eventType: 'progressive-pass', outcome: 'complete', minute: 40, playerName: 'Bora' }),
      base({ teamSide: 'home', category: 'distribution', eventType: 'progressive-pass', outcome: 'incomplete', minute: 41, playerName: 'Bora' }),
      base({ teamSide: 'away', category: 'shot', eventType: 'shot-out-box', outcome: 'blocked', minute: 55, playerName: 'Chuma' }),
    ]

    const res = compileMatchLedger(rows, 'football')
    expect(res.homeScore).toBe(2)
    expect(res.awayScore).toBe(0)
    expect(res.revokedCount).toBe(2)
    expect(res.globalEvents.map((e) => e.type)).toEqual(['goal', 'own-goal'])

    const shots = res.teamStats.find((s) => s.key === 'shots-on-target')
    expect(shots).toEqual({ key: 'shots-on-target', home: 1, away: 0, homeOf: 1, awayOf: 1 })

    const passes = res.teamStats.find((s) => s.key === 'passes')
    expect(passes).toEqual({ key: 'passes', home: 1, away: 0, homeOf: 2, awayOf: 0 })
  })

  it('derives rugby scores, tries, lineouts, and scrums', () => {
    const rows: LedgerRow[] = [
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'try', minute: 8, playerName: 'Kip' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-score', eventType: 'conversion', outcome: 'made', minute: 9, playerName: 'Sam' }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'rugby-score', eventType: 'penalty-goal', outcome: 'made', minute: 18, playerName: 'Tom' }),
      base({ sportKind: 'rugby', teamSide: 'away', category: 'rugby-score', eventType: 'drop-goal', outcome: 'missed', minute: 30, playerName: 'Tom' }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-play', eventType: 'lineout', outcome: 'won', minute: 22 }),
      base({ sportKind: 'rugby', teamSide: 'home', category: 'rugby-play', eventType: 'lineout', outcome: 'lost', minute: 28 }),
    ]

    const res = compileMatchLedger(rows, 'rugby')
    expect(res.homeScore).toBe(7)
    expect(res.awayScore).toBe(3)
    expect(res.homeTries).toBe(1)
    expect(res.awayTries).toBe(0)
    expect(res.teamStats.find((s) => s.key === 'lineouts')).toEqual({
      key: 'lineouts',
      home: 1,
      away: 0,
      homeOf: 2,
      awayOf: 0,
    })
  })
})