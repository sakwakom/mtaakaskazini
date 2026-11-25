import { describe, it, expect } from 'vitest'
import { roundKind } from '../../src/lib/rounds'
import { teamStatuses, cutLine, type StatusMatch, type Ranker } from '../../src/lib/teamStatus'

let id = 0
const M = (
  home: string,
  away: string,
  hs: number | null,
  as: number | null,
  round: string | null,
  extra: Partial<StatusMatch> = {},
): StatusMatch => ({
  id: ++id,
  home,
  away,
  homeScore: hs,
  awayScore: as,
  status: hs == null ? 'scheduled' : 'finished',
  kickoff: `2026-11-${String(10 + id).padStart(2, '0')}T12:00:00Z`,
  round,
  ...extra,
})
const by = (r: ReturnType<typeof teamStatuses>, t: string) => r.find((x) => x.team === t)!

describe('roundKind', () => {
  it('classifies rounds', () => {
    expect(roundKind('Gameweek 3')).toBe('league')
    expect(roundKind('Group stage matchday 2')).toBe('group')
    expect(roundKind(null)).toBe('none')
    expect(roundKind('Quarter-final')).toBe('knockout')
    expect(roundKind('Third round')).toBe('knockout')
    expect(roundKind('Third-place play-off')).toBe('placement')
    expect(roundKind('Promotion play-off')).toBe('side')
    expect(roundKind('Relegation play-off')).toBe('side')
    expect(roundKind('Play-off', 'stage-then-knockout')).toBe('knockout')
    expect(roundKind('Play-off', 'single-elimination')).toBe('unknown')
    expect(roundKind('Play-off')).toBe('unknown')
  })
})

describe('rule none', () => {
  it('nobody is out except by override', () => {
    const r = teamStatuses({
      rule: 'none',
      teams: ['A', 'B'],
      matches: [M('A', 'B', 1, 0, 'Gameweek 1')],
      overrides: [{ team: 'B', eliminated: true, outRound: 'Gameweek 9' }],
    })
    expect(by(r, 'A').status).toBe('active')
    expect(by(r, 'B').status).toBe('out')
    expect(by(r, 'B').outRound).toBe('Gameweek 9')
  })
})

describe('single-elimination', () => {
  const teams = ['A', 'B', 'C', 'D']
  it('loser of a decided tie is out, level without shoot-out advances nobody', () => {
    const r = teamStatuses({
      rule: 'single-elimination',
      teams,
      matches: [M('A', 'B', 2, 0, 'Semi-final'), M('C', 'D', 1, 1, 'Semi-final')],
    })
    expect(by(r, 'B').status).toBe('out')
    expect(by(r, 'B').outRound).toBe('Semi-finals')
    expect(by(r, 'C').status).toBe('active')
    expect(by(r, 'D').status).toBe('active')
  })
  it('shoot-out decides, final gives champion and runner-up, third place changes nothing', () => {
    const r = teamStatuses({
      rule: 'single-elimination',
      teams,
      matches: [
        M('A', 'B', 2, 0, 'Semi-final'),
        M('C', 'D', 1, 1, 'Semi-final', { homePens: 3, awayPens: 4 }),
        M('A', 'D', 0, 1, 'Final'),
        M('B', 'C', 3, 0, 'Third-place play-off'),
      ],
    })
    expect(by(r, 'D').status).toBe('champion')
    expect(by(r, 'A').status).toBe('runner-up')
    expect(by(r, 'C').status).toBe('out')
    expect(by(r, 'B').status).toBe('out')
  })
  it('two legs: aggregate decides, away goals do not count', () => {
    const r = teamStatuses({
      rule: 'single-elimination',
      teams: ['A', 'B'],
      matches: [
        M('A', 'B', 1, 0, 'First round', { leg: 1 }),
        M('B', 'A', 2, 1, 'First round', { leg: 2 }),
      ],
    })
    expect(by(r, 'A').status).toBe('active')
    expect(by(r, 'B').status).toBe('active')
    const r2 = teamStatuses({
      rule: 'single-elimination',
      teams: ['A', 'B'],
      matches: [
        M('A', 'B', 1, 0, 'First round', { leg: 1 }),
        M('B', 'A', 1, 0, 'First round', { leg: 2, homePens: 5, awayPens: 4 }),
      ],
    })
    expect(by(r2, 'A').status).toBe('out')
  })
})

describe('stage-then-knockout', () => {
  const teams = ['A', 'B', 'C', 'D']
  const league = [
    M('A', 'B', 1, 0, 'Gameweek 1'),
    M('C', 'D', 1, 0, 'Gameweek 1'),
    M('A', 'C', 1, 0, 'Gameweek 2'),
    M('B', 'D', 1, 0, 'Gameweek 2'),
    M('A', 'D', 1, 0, 'Gameweek 3'),
    M('B', 'C', 1, 0, 'Gameweek 3'),
  ]
  const order =
    (tie = false): Ranker =>
    () => [
      {
        group: '',
        rows: [{ team: 'A' }, { team: 'B', tiedWithNext: tie }, { team: 'C' }, { team: 'D' }],
      },
    ]
  const base = { rule: 'stage-then-knockout' as const, teams, qualifyPlaces: 2, stageMeetings: 1 }

  it('stays active while the stage is incomplete (a pair has not met, or a match is unfinished)', () => {
    const r = teamStatuses({ ...base, matches: league.slice(0, 5), rank: order() })
    expect(r.every((x) => x.status === 'active')).toBe(true)
    const r2 = teamStatuses({
      ...base,
      matches: [...league.slice(0, 5), M('B', 'C', null, null, 'Gameweek 3')],
      rank: order(),
    })
    expect(r2.every((x) => x.status === 'active')).toBe(true)
  })
  it('needs every pair to meet stageMeetings times', () => {
    const r = teamStatuses({ ...base, stageMeetings: 2, matches: league, rank: order() })
    expect(r.every((x) => x.status === 'active')).toBe(true)
  })
  it('qualifies the top places and puts the rest out', () => {
    const r = teamStatuses({ ...base, matches: league, rank: order() })
    expect(by(r, 'A').status).toBe('qualified')
    expect(by(r, 'B').status).toBe('qualified')
    expect(by(r, 'C').status).toBe('out')
    expect(by(r, 'C').outRound).toBe('League stage')
  })
  it('never guesses a tie at the cut line; an override settles it', () => {
    const r = teamStatuses({ ...base, matches: league, rank: order(true) })
    expect(by(r, 'A').status).toBe('qualified')
    expect(by(r, 'B').status).toBe('tbc')
    expect(by(r, 'C').status).toBe('tbc')
    expect(by(r, 'D').status).toBe('out')
    const r2 = teamStatuses({
      ...base,
      matches: league,
      rank: order(true),
      overrides: [{ team: 'C', eliminated: true }],
    })
    expect(by(r2, 'B').status).toBe('qualified')
    expect(by(r2, 'C').status).toBe('out')
  })
  it('knockouts: play-off loser out, final decides, Play-off counts only under this rule', () => {
    const ko = [M('A', 'B', 2, 1, 'Semi-final'), M('B', 'A', 0, 1, 'Final')]
    const r = teamStatuses({
      ...base,
      matches: [...league, M('A', 'B', 2, 1, 'Semi-final'), M('A', 'B', 1, 0, 'Final')],
      rank: order(),
    })
    expect(by(r, 'A').status).toBe('champion')
    expect(by(r, 'B').status).toBe('runner-up')
    expect(ko.length).toBe(2)
    const p = teamStatuses({
      ...base,
      matches: [...league, M('A', 'B', 0, 1, 'Play-off')],
      rank: order(),
    })
    expect(by(p, 'A').status).toBe('out')
    const q = teamStatuses({
      rule: 'single-elimination',
      teams,
      matches: [M('A', 'B', 0, 1, 'Play-off')],
    })
    expect(by(q, 'A').status).toBe('active')
  })
  it('extra qualifiers: best next-placed team across groups', () => {
    const g = (grp: string, a: string, b: string, c: string): StatusMatch[] => [
      M(a, b, 1, 0, 'Group stage matchday 1', { group: grp }),
      M(a, c, 1, 0, 'Group stage matchday 2', { group: grp }),
      M(b, c, 1, 0, 'Group stage matchday 3', { group: grp }),
    ]
    const rank: Ranker = () => [
      { group: 'A', rows: [{ team: 'A1' }, { team: 'A2' }, { team: 'A3' }] },
      { group: 'B', rows: [{ team: 'B1' }, { team: 'B2' }, { team: 'B3' }] },
    ]
    const r = teamStatuses({
      rule: 'stage-then-knockout',
      teams: [],
      qualifyPlaces: 1,
      extraQualifiers: 1,
      matches: [...g('A', 'A1', 'A2', 'A3'), ...g('B', 'B1', 'B2', 'B3')],
      rank,
      rankNextPlaced: (c) =>
        c
          .map((x) => ({ team: x.team === 'B2' ? 'B2' : x.team }))
          .sort((x) => (x.team === 'B2' ? -1 : 1)),
    })
    expect(by(r, 'A1').status).toBe('qualified')
    expect(by(r, 'B2').status).toBe('qualified')
    expect(by(r, 'A2').status).toBe('out')
    expect(by(r, 'A3').status).toBe('out')
    const r2 = teamStatuses({
      rule: 'stage-then-knockout',
      teams: [],
      qualifyPlaces: 1,
      extraQualifiers: 1,
      matches: [...g('A', 'A1', 'A2', 'A3'), ...g('B', 'B1', 'B2', 'B3')],
      rank,
    })
    expect(by(r2, 'A2').status).toBe('tbc')
  })
})

describe('cutLine', () => {
  it('splits cleanly without a tie', () => {
    const c = cutLine([{ team: 'A' }, { team: 'B' }, { team: 'C' }], 2)
    expect(c.qualified).toEqual(['A', 'B'])
    expect(c.out).toEqual(['C'])
  })
})
