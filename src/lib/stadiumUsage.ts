/**
 * stadiumUsage.ts
 * Pure stadium usage maths (no database). usageRows() turns played matches (and old gate reports
 * that have no match) into one row per use of a stadium, with both teams, the score, whether the
 * match was played at a NEUTRAL venue, the competition, the attendance, and the stadium's capacity,
 * ownership and managing authority. A team is identified by its name (team names are unique, and
 * matches, reports and API fixtures all carry it), so teams are never split between records.
 * Rules: every match counts once as use of its stadium, whatever the roles. HOME teams of a
 * stadium (and "most used by") come from non-neutral matches only, so a neutral venue never makes
 * a team its home ground. ATTENDANCE counts only for matches played at a ground as a home match
 * (not neutral): a neutral match still counts as use of the stadium, but its crowd is not part of
 * the stadium's attendance. A team's role in a match is home, away, or neutral (both teams, when
 * the match is neutral). stadiumTotals() counts matches per stadium and, once a stadium has enough
 * finished home matches with attendance entered, its average attendance and average fill as a
 * share of capacity (an aggregate only: never one match's figure). groundsOf() lists every ground
 * one team has used in any role. teamOptions() lists every team that appears in any role. Team
 * records (wins, draws, points) are worked out in lib/stadiumPerformance.ts from these same rows.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'
import { shortComp } from './abbrev'

export const NO_COMP = 'Competition not recorded'
/** Public attendance is an aggregate: shown once a stadium has this many finished home matches with attendance. */
export const MIN_ATTENDANCE_MATCHES = 3
/** Set to false to hide every attendance figure from the public pages. */
export const SHOW_ATTENDANCE_PUBLICLY = true

export type Role = 'home' | 'away' | 'neutral'

export type UsageRow = {
  stadiumId: number
  stadium: string
  location: string
  county: string
  mapUrl: string | null
  capacity: number | null
  ownership: 'public' | 'private' | null
  authorityType: string | null
  authority: string // name of the managing authority or owner
  homeKey: string // lowercased team name
  homeId: number | null // team record, when the match picked one
  home: string
  awayKey: string // '' when unknown (old gate reports have no opponent row)
  awayId: number | null
  away: string
  neutral: boolean
  status: string // match status; "finished" for old gate reports
  homeScore: number | null
  awayScore: number | null
  attendance: number | null
  pointsWin: number // the competition's points for a win
  pointsDraw: number
  compId: number | null
  competition: string
  compGender: 'men' | 'women' | 'mixed' | null
  date: string // Nairobi day, YYYY-MM-DD
  season: string
}

const nairobiDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const asGender = (g: unknown) => (g === 'men' || g === 'women' || g === 'mixed' ? g : null)
const byCountThenName =
  <T extends { matches: number }>(name: (x: T) => string) =>
  (a: T, b: T) =>
    b.matches - a.matches || name(a).localeCompare(name(b))

type Input = {
  st: any
  homeId: number | null
  home: string
  awayId: number | null
  away: string
  iso: string
  season: string
  comp: any
  neutral: boolean
  status: string
  homeScore: number | null
  awayScore: number | null
  attendance: number | null
}

export function usageRows(matches: any[], reports: any[]): UsageRow[] {
  const out: UsageRow[] = []
  const push = (i: Input) => {
    const home = clean(i.home)
    const away = clean(i.away)
    const st = i.st
    if (!st || typeof st !== 'object' || !home || !i.iso) return
    if (String((st as { name?: unknown }).name ?? '').startsWith('Ground to be confirmed')) return
    const c = i.comp && typeof i.comp === 'object' ? i.comp : null
    const cap = num(st.capacity)
    out.push({
      stadiumId: st.id,
      stadium: st.name,
      location: st.location ?? '',
      county: st.county ?? '',
      mapUrl: st.mapUrl ?? null,
      capacity: cap !== null && cap > 0 ? cap : null,
      ownership: st.ownership === 'public' || st.ownership === 'private' ? st.ownership : null,
      authorityType: st.authorityType ?? null,
      authority: String(st.managingAuthority ?? '').trim(),
      homeKey: home.toLowerCase(),
      homeId: i.homeId,
      home,
      awayKey: away.toLowerCase(),
      awayId: i.awayId,
      away,
      neutral: i.neutral,
      status: i.status,
      homeScore: i.homeScore,
      awayScore: i.awayScore,
      attendance: i.attendance,
      pointsWin: num(c?.pointsWin) ?? 3,
      pointsDraw: num(c?.pointsDraw) ?? 1,
      compId: c?.id ?? null,
      competition: c?.name ? shortComp(c.name, c.shortName) : '',
      compGender: asGender(c?.gender),
      date: nairobiDay(i.iso),
      season: i.season,
    })
  }

  for (const m of matches) {
    const comp = m.competition && typeof m.competition === 'object' ? m.competition : null
    const ht = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    const at = m.awayTeam && typeof m.awayTeam === 'object' ? m.awayTeam : null
    push({
      st: m.stadium,
      homeId: idOf(m.homeTeam) ?? null,
      home: String(ht?.name ?? m.home ?? ''),
      awayId: idOf(m.awayTeam) ?? null,
      away: String(at?.name ?? m.away ?? ''),
      iso: m.kickoff,
      season: comp?.season || seasonOf(m.kickoff),
      comp,
      neutral: m.isNeutral === true,
      status: String(m.status ?? ''),
      homeScore: num(m.homeScore),
      awayScore: num(m.awayScore),
      attendance: num(m.totalAttendance),
    })
  }

  // old gate reports with no match: the club is the home side unless it was an away game.
  // They count as use of the stadium and of the home team's ground, but have no opponent row,
  // no score and no neutral flag, so they never enter a team record.
  for (const r of reports) {
    const away = r.homeAway === 'away'
    push({
      st: r.stadium,
      homeId: null,
      home: String(away ? (r.opponent ?? '') : (r.club ?? '')),
      awayId: null,
      away: '',
      iso: r.date,
      season: r.season || seasonOf(r.date),
      comp: r.competition,
      neutral: false,
      status: 'finished',
      homeScore: null,
      awayScore: null,
      attendance: num(r.totalAttendance),
    })
  }
  return out
}

/** The role of a team in one row: home, away, neutral (both sides, when the match is neutral), or null. */
export function roleOf(r: UsageRow, teamKey: string): Role | null {
  if (r.homeKey === teamKey) return r.neutral ? 'neutral' : 'home'
  if (r.awayKey && r.awayKey === teamKey) return r.neutral ? 'neutral' : 'away'
  return null
}

export type StadiumRow = {
  id: number
  name: string
  location: string
  county: string
  capacity: number | null
  ownership: 'public' | 'private' | null
  authorityType: string | null
  authority: string
  matches: number // every match played there, in any role
  neutral: number // of which neutral-venue matches
  teams: number // distinct HOME teams (neutral matches excluded): admin side and export only
  topTeam: string // most frequent home team (neutral matches excluded)
  topCount: number
  last: string
  attMatches: number // finished HOME (non-neutral) matches with an attendance entered
  avgAttendance: number | null // only once attMatches >= MIN_ATTENDANCE_MATCHES
  avgPct: number | null // average fill as a % of capacity, each match capped at 100
}

export function stadiumTotals(rows: UsageRow[]): StadiumRow[] {
  type Acc = {
    row: StadiumRow
    teams: Map<string, { name: string; n: number }>
    att: number[]
    pct: number[]
  }
  const map = new Map<number, Acc>()
  for (const r of rows) {
    const e: Acc = map.get(r.stadiumId) ?? {
      row: {
        id: r.stadiumId,
        name: r.stadium,
        location: r.location,
        county: r.county,
        capacity: r.capacity,
        ownership: r.ownership,
        authorityType: r.authorityType,
        authority: r.authority,
        matches: 0,
        neutral: 0,
        teams: 0,
        topTeam: '',
        topCount: 0,
        last: '',
        attMatches: 0,
        avgAttendance: null,
        avgPct: null,
      },
      teams: new Map(),
      att: [],
      pct: [],
    }
    e.row.matches++
    if (r.neutral) e.row.neutral++
    if (r.date > e.row.last) e.row.last = r.date
    if (!r.neutral) {
      const t = e.teams.get(r.homeKey) ?? { name: r.home, n: 0 }
      t.n++
      e.teams.set(r.homeKey, t)
      // attendance counts only for home matches (a neutral match's crowd is not the ground's)
      if (r.status === 'finished' && r.attendance !== null && r.attendance >= 0) {
        e.att.push(r.attendance)
        if (r.capacity) e.pct.push(Math.min(100, (r.attendance / r.capacity) * 100))
      }
    }
    map.set(r.stadiumId, e)
  }
  const mean = (a: number[]) => a.reduce((p, c) => p + c, 0) / a.length
  return [...map.values()]
    .map(({ row, teams, att, pct }) => {
      const top = [...teams.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))[0]
      const show = SHOW_ATTENDANCE_PUBLICLY && att.length >= MIN_ATTENDANCE_MATCHES
      return {
        ...row,
        teams: teams.size,
        topTeam: top?.name ?? '',
        topCount: top?.n ?? 0,
        attMatches: att.length,
        avgAttendance: show ? Math.round(mean(att)) : null,
        avgPct: show && pct.length === att.length ? Math.round(mean(pct) * 10) / 10 : null,
      }
    })
    .sort(byCountThenName((s: StadiumRow) => s.name))
}

export type TeamUse = {
  key: string
  id: number | null
  name: string
  matches: number
  last: string
}

/** The home teams of one stadium. Neutral-venue matches are not home use, so they are left out. */
export function homeTeamsAt(rows: UsageRow[], stadiumId: number): TeamUse[] {
  const map = new Map<string, TeamUse>()
  for (const r of rows) {
    if (r.stadiumId !== stadiumId || r.neutral) continue
    const t = map.get(r.homeKey) ?? { key: r.homeKey, id: null, name: r.home, matches: 0, last: '' }
    t.matches++
    if (r.homeId != null) t.id = r.homeId
    if (r.date > t.last) t.last = r.date
    map.set(r.homeKey, t)
  }
  return [...map.values()].sort(byCountThenName((t: TeamUse) => t.name))
}

export type TeamOption = { key: string; name: string; matches: number }

/** Every team that appears in these rows in any role (home, away or neutral), for the team filter. */
export function teamOptions(rows: UsageRow[]): TeamOption[] {
  const map = new Map<string, TeamOption>()
  const add = (key: string, name: string) => {
    if (!key) return
    const t = map.get(key) ?? { key, name, matches: 0 }
    t.matches++
    map.set(key, t)
  }
  for (const r of rows) {
    add(r.homeKey, r.home)
    add(r.awayKey, r.away)
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export type GroundUse = {
  id: number
  name: string
  county: string
  matches: number // every use by this team, in any role
  home: number
  away: number
  neutral: number
  last: string
  byComp: Record<string, number> // uses here, per competition
}

/** The grounds one team has used in any role, most used first. */
export function groundsOf(rows: UsageRow[], teamKey: string): GroundUse[] {
  const map = new Map<number, GroundUse>()
  for (const r of rows) {
    const role = roleOf(r, teamKey)
    if (!role) continue
    const g = map.get(r.stadiumId) ?? {
      id: r.stadiumId,
      name: r.stadium,
      county: r.county,
      matches: 0,
      home: 0,
      away: 0,
      neutral: 0,
      last: '',
      byComp: {},
    }
    g.matches++
    g[role]++
    if (r.date > g.last) g.last = r.date
    const c = r.competition || NO_COMP
    g.byComp[c] = (g.byComp[c] ?? 0) + 1
    map.set(r.stadiumId, g)
  }
  return [...map.values()].sort(byCountThenName((g: GroundUse) => g.name))
}

/** One team's matches per competition (any role), most first. */
export function teamCompetitions(
  rows: UsageRow[],
  teamKey: string,
): { name: string; matches: number }[] {
  const map = new Map<string, number>()
  for (const r of rows) {
    if (!roleOf(r, teamKey)) continue
    const c = r.competition || NO_COMP
    map.set(c, (map.get(c) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([name, matches]) => ({ name, matches }))
    .sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name))
}

export function monthlyUse(
  rows: UsageRow[],
  stadiumId: number,
): { month: string; matches: number }[] {
  const months = new Map<string, number>()
  for (const r of rows) {
    if (r.stadiumId !== stadiumId) continue
    const month = r.date.slice(0, 7)
    months.set(month, (months.get(month) ?? 0) + 1)
  }
  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, matches]) => ({ month, matches }))
}
