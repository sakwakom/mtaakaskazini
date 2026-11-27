import { describe, it, expect } from 'vitest'
import { padEntered, enteredTeams, standingsExtras } from '../../src/lib/standingsExtras'
import { footballRanker } from '../../src/lib/teamStatusFootball'

const T = (name: string, displayName?: string) => ({ id: name, name, displayName })
const row = (team: string, p = 1) => ({ team, played: p, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 })
const views = (rows: any[], group = '') => ({ league: [{ group, rows }], home: [], away: [], form: [] })
let id = 0
const M = (home: string, away: string, hs: number | null, as: number | null, round: string | null, extra: any = {}) => ({
  id: ++id, home, away, homeScore: hs, awayScore: as, status: hs == null ? 'scheduled' : 'finished',
  kickoff: `2026-11-${String(10 + (id % 18)).padStart(2, '0')}T12:00:00Z`, round, ...extra,
})

describe('padEntered', () => {
  it('adds a zero row for entered teams with no match, once, at the bottom', () => {
    const out: any = padEntered(views([row('A'), row('B')]), [['A'], ['B'], ['Zed FC'], ['Zed FC', 'Zed']])
    expect(out.league[0].rows.map((r: any) => r.team)).toEqual(['A', 'B', 'Zed FC'])
    expect(out.league[0].rows[2].played).toBe(0)
  })
  it('matches an entered team by display name too, so no ghost duplicate', () => {
    const out: any = padEntered(views([row('Kisii Kifaru')]), [['Kisii Kifaru RFC', 'Kisii Kifaru']])
    expect(out.league[0].rows.length).toBe(1)
  })
  it('builds the table when nothing has been played yet', () => {
    const out: any = padEntered({ league: [], home: [], away: [], form: [] }, [['B'], ['A']])
    expect(out.league[0].rows.map((r: any) => r.team)).toEqual(['A', 'B'])
  })
  it('leaves grouped tables alone', () => {
    const v = views([row('A')], 'Group A')
    expect(padEntered(v, [['Q']])).toBe(v)
    const two = { league: [{ group: 'A', rows: [] }, { group: 'B', rows: [] }] }
    expect(padEntered(two, [['Q']])).toBe(two)
  })
  it('does nothing without entered teams or for a non-table', () => {
    const v = views([row('A')])
    expect(padEntered(v, [])).toBe(v)
    expect(padEntered([] as any, [['Q']])).toEqual([])
  })
})

describe('enteredTeams', () => {
  it('prefers entryTeams objects, falls back to entries, ignores bare ids', () => {
    expect(enteredTeams({ entryTeams: [T('A'), T('B', 'Bee')] })).toEqual([['A'], ['B', 'Bee']])
    expect(enteredTeams({ entries: [{ team: T('C') }] })).toEqual([['C']])
    expect(enteredTeams({ entryTeams: [1, 2], entries: [{ team: T('C') }] })).toEqual([['C']])
    expect(enteredTeams({ entryTeams: [1, 2] })).toEqual([])
    expect(enteredTeams(null)).toEqual([])
  })
})

describe('standingsExtras', () => {
  it('plain league: pads, no statuses', () => {
    const r = standingsExtras({ eliminationRule: 'none', entryTeams: [T('A'), T('New')] }, [], views([row('A')]))
    expect((r.views as any).league[0].rows.length).toBe(2)
    expect(r.statuses).toEqual({})
  })
  it('rugby stage-then-knockout: top places qualify once the stage is complete', () => {
    const comp = {
      eliminationRule: 'stage-then-knockout', qualifyPlaces: 2, stageMeetings: 1, pointsWin: 4, pointsDraw: 2,
      rugbyPoints: { enabled: true },
      entryTeams: [T('A'), T('B'), T('C'), T('D')],
    }
    const ms = [
      M('A', 'B', 30, 10, 'Gameweek 1', { homeTries: 4, awayTries: 1 }), M('C', 'D', 20, 15, 'Gameweek 1', { homeTries: 2, awayTries: 2 }),
      M('A', 'C', 25, 20, 'Gameweek 2', { homeTries: 3, awayTries: 2 }), M('B', 'D', 22, 12, 'Gameweek 2', { homeTries: 3, awayTries: 1 }),
      M('A', 'D', 40, 5, 'Gameweek 3', { homeTries: 6, awayTries: 0 }), M('B', 'C', 10, 33, 'Gameweek 3', { homeTries: 1, awayTries: 5 }),
    ]
    const r = standingsExtras(comp, ms, views([]))
    expect(r.statuses['a'].status).toBe('qualified')
    expect(r.statuses['c'].status).toBe('qualified')
    expect(r.statuses['b'].status).toBe('out')
    expect(r.statuses['d'].status).toBe('out')
    const partial = standingsExtras(comp, ms.slice(0, 5), views([]))
    expect(partial.statuses).toEqual({})
  })
  it('football single-elimination: loser out, champion crowned', () => {
    const comp = { eliminationRule: 'single-elimination', entryTeams: [T('A'), T('B'), T('C'), T('D')] }
    const ms = [M('A', 'B', 2, 0, 'Semi-final'), M('C', 'D', 0, 1, 'Semi-final'), M('A', 'D', 1, 0, 'Final')]
    const r = standingsExtras(comp, ms, views([]))
    expect(r.statuses['a'].status).toBe('champion')
    expect(r.statuses['d'].status).toBe('runner-up')
    expect(r.statuses['b'].status).toBe('out')
    expect(r.statuses['c'].status).toBe('out')
  })
  it('an admin override works even in a plain league', () => {
    const comp = { eliminationRule: 'none', entries: [{ team: T('Q'), eliminated: true, outRound: 'No-show' }] }
    const r = standingsExtras(comp, [], views([row('Q')]))
    expect(r.statuses['q'].status).toBe('out')
    expect(r.statuses['q'].outRound).toBe('No-show')
  })
  it('never throws on garbage', () => {
    const v = views([row('A')])
    expect(standingsExtras(undefined, undefined as any, v).views).toBe(v)
    expect(standingsExtras({ eliminationRule: 'stage-then-knockout', entryTeams: [T('A')] }, null as any, v).statuses).toEqual({})
  })
})

describe('footballRanker', () => {
  it('orders by points, GD, GF and flags a full tie', () => {
    const ms: any[] = [
      M('A', 'B', 1, 0, 'Gameweek 1'), M('C', 'D', 1, 0, 'Gameweek 1'),
      M('A', 'C', 0, 0, 'Gameweek 2'), M('B', 'D', 0, 0, 'Gameweek 2'),
    ]
    const g = footballRanker(3, 1)(ms)[0].rows
    expect(g.map((r) => r.team)).toEqual(['A', 'C', 'B', 'D'])
    expect(g[0].tiedWithNext).toBe(true)
    expect(g[1].tiedWithNext).toBe(false)
    expect(g[2].tiedWithNext).toBe(true)
  })
})
