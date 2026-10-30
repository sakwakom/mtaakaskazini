/**
 * stadiumPerformance.ts
 * Pure team performance maths (no database) on top of the usage rows from lib/stadiumUsage.ts.
 * appearances() turns each match into one appearance per team, with the team's ROLE (home, away,
 * or neutral for both teams when the match is neutral), its goals for and against, and its points.
 * Only finished matches with both scores entered count in a RECORD; a live match, or a finished
 * match with no score, still counts as use of the ground (the "used" figure) but not as played.
 * Points are the competition's own win and draw points (3 and 1 when unset); a penalty shootout
 * stays a draw. recordOf() gives played, wins, draws, losses, goals, goal difference, points,
 * clean sheets, points per game, win %, and goals for and against per game. byRole() compares a
 * team's record at home, away and at neutral venues; roleGaps() gives the points-per-game
 * difference between roles; teamGrounds() gives how a team performs on each ground, split by
 * role; teamsAtGround() gives how every team has performed on one ground. A record from fewer
 * than MIN_SAMPLE matches is flagged as small. Old gate reports have no opponent or score, so
 * they never enter a record.
 */
import { roleOf, type Role, type UsageRow } from './stadiumUsage'

export const MIN_SAMPLE = 5

export const ROLES: { value: Role; label: string }[] = [
  { value: 'home', label: 'Home' },
  { value: 'away', label: 'Away' },
  { value: 'neutral', label: 'Neutral' },
]

export type Appearance = {
  stadiumId: number
  stadium: string
  county: string
  teamKey: string
  team: string
  teamId: number | null
  role: Role
  competition: string
  date: string
  season: string
  played: boolean // finished with both scores: counts in a record
  gf: number // goals for (0 when not played)
  ga: number
  pts: number // the competition's points for the result (0 when not played)
}

export function appearances(rows: UsageRow[]): Appearance[] {
  const out: Appearance[] = []
  for (const r of rows) {
    const scored = r.status === 'finished' && r.homeScore !== null && r.awayScore !== null
    const side = (
      teamKey: string,
      teamId: number | null,
      team: string,
      role: Role,
      forGoals: number | null,
      againstGoals: number | null,
    ) => {
      const gf = scored ? (forGoals ?? 0) : 0
      const ga = scored ? (againstGoals ?? 0) : 0
      out.push({
        stadiumId: r.stadiumId,
        stadium: r.stadium,
        county: r.county,
        teamKey,
        team,
        teamId,
        role,
        competition: r.competition,
        date: r.date,
        season: r.season,
        played: scored,
        gf,
        ga,
        pts: scored ? (gf > ga ? r.pointsWin : gf === ga ? r.pointsDraw : 0) : 0,
      })
    }
    side(r.homeKey, r.homeId, r.home, r.neutral ? 'neutral' : 'home', r.homeScore, r.awayScore)
    if (r.awayKey && r.awayKey !== r.homeKey)
      side(r.awayKey, r.awayId, r.away, r.neutral ? 'neutral' : 'away', r.awayScore, r.homeScore)
  }
  return out
}

export type Rec = {
  used: number // every appearance, played or not
  p: number // played: finished with both scores
  w: number
  d: number
  l: number
  gf: number
  ga: number
  gd: number
  pts: number
  cs: number // clean sheets: matches with no goal conceded
  ppg: number | null // points per game
  winPct: number | null
  gfpg: number | null
  gapg: number | null
  small: boolean // fewer than MIN_SAMPLE played
}

const r1 = (x: number) => Math.round(x * 10) / 10
const r2 = (x: number) => Math.round(x * 100) / 100

export function recordOf(list: Appearance[]): Rec {
  let p = 0
  let w = 0
  let d = 0
  let l = 0
  let gf = 0
  let ga = 0
  let pts = 0
  let cs = 0
  for (const a of list) {
    if (!a.played) continue
    p++
    gf += a.gf
    ga += a.ga
    pts += a.pts
    if (a.gf > a.ga) w++
    else if (a.gf === a.ga) d++
    else l++
    if (a.ga === 0) cs++
  }
  return {
    used: list.length,
    p,
    w,
    d,
    l,
    gf,
    ga,
    gd: gf - ga,
    pts,
    cs,
    ppg: p ? r2(pts / p) : null,
    winPct: p ? r1((w / p) * 100) : null,
    gfpg: p ? r2(gf / p) : null,
    gapg: p ? r2(ga / p) : null,
    small: p < MIN_SAMPLE,
  }
}

export type RoleRow = { role: Role | 'all'; label: string; rec: Rec }

/** One list of appearances split into home, away and neutral, plus the total. */
export function byRole(list: Appearance[]): RoleRow[] {
  return [
    ...ROLES.map((r) => ({
      role: r.value as Role | 'all',
      label: r.label,
      rec: recordOf(list.filter((a) => a.role === r.value)),
    })),
    { role: 'all' as Role | 'all', label: 'All matches', rec: recordOf(list) },
  ]
}

export type Gap = { gap: number; reliable: boolean } | null

/**
 * Points per game of the first role minus the second, worked from points and games played (not
 * from the rounded PPG). Reliable only when both records have at least MIN_SAMPLE matches.
 */
export function roleGaps(rows: RoleRow[]) {
  const get = (role: Role) => rows.find((r) => r.role === role)?.rec
  const gap = (a?: Rec, b?: Rec): Gap =>
    a && b && a.p > 0 && b.p > 0
      ? { gap: r2(a.pts / a.p - b.pts / b.p), reliable: !a.small && !b.small }
      : null
  const home = get('home')
  const away = get('away')
  const neutral = get('neutral')
  return {
    homeVsAway: gap(home, away),
    homeVsNeutral: gap(home, neutral),
    neutralVsAway: gap(neutral, away),
  }
}

export type GroundPerf = {
  id: number
  name: string
  county: string
  last: string
  all: Rec
  home: Rec
  away: Rec
  neutral: Rec
}

/** How one team performs on each ground it has used, split by role. Most used first. */
export function teamGrounds(apps: Appearance[], teamKey: string): GroundPerf[] {
  const by = new Map<number, Appearance[]>()
  for (const a of apps) {
    if (a.teamKey !== teamKey) continue
    by.set(a.stadiumId, [...(by.get(a.stadiumId) ?? []), a])
  }
  return [...by.values()]
    .map((list) => ({
      id: list[0].stadiumId,
      name: list[0].stadium,
      county: list[0].county,
      last: list.reduce((m, a) => (a.date > m ? a.date : m), ''),
      all: recordOf(list),
      home: recordOf(list.filter((a) => a.role === 'home')),
      away: recordOf(list.filter((a) => a.role === 'away')),
      neutral: recordOf(list.filter((a) => a.role === 'neutral')),
    }))
    .sort((a, b) => b.all.used - a.all.used || a.name.localeCompare(b.name))
}

export type TeamPerf = {
  key: string
  name: string
  id: number | null
  all: Rec
  home: Rec
  away: Rec
  neutral: Rec
}

/** How every team has performed on one ground, split by role. Most used first. */
export function teamsAtGround(apps: Appearance[], stadiumId: number): TeamPerf[] {
  const by = new Map<string, Appearance[]>()
  for (const a of apps) {
    if (a.stadiumId !== stadiumId) continue
    by.set(a.teamKey, [...(by.get(a.teamKey) ?? []), a])
  }
  return [...by.values()]
    .map((list) => ({
      key: list[0].teamKey,
      name: list[0].team,
      id: list.find((a) => a.teamId != null)?.teamId ?? null,
      all: recordOf(list),
      home: recordOf(list.filter((a) => a.role === 'home')),
      away: recordOf(list.filter((a) => a.role === 'away')),
      neutral: recordOf(list.filter((a) => a.role === 'neutral')),
    }))
    .sort((a, b) => b.all.used - a.all.used || a.name.localeCompare(b.name))
}

/** A team's appearances in one role-aware list, ready for byRole(): optionally limited to one ground. */
export function teamAppearances(
  apps: Appearance[],
  teamKey: string,
  stadiumId?: number,
): Appearance[] {
  return apps.filter(
    (a) => a.teamKey === teamKey && (stadiumId == null || a.stadiumId === stadiumId),
  )
}

export { roleOf }
