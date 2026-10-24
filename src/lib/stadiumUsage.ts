/**
 * stadiumUsage.ts
 * Pure stadium usage maths (no database). usageRows() turns played matches (and old gate reports
 * that have no match) into one row per use of a stadium, with the home team that used it, the
 * competition, and the stadium's ownership and managing authority. A team is identified by its
 * name (team names are unique, and matches, reports and API fixtures all carry it), so teams are
 * never split between records. stadiumTotals() counts matches per stadium, homeTeamsAt() lists the
 * home teams of one stadium, teamOptions() lists every team that has played at home, groundsOf()
 * lists the grounds one team has used as home with the competition of each use, teamCompetitions()
 * counts that team's home matches per competition, and monthlyUse() counts one stadium's matches
 * per month. The number of home teams per stadium is still worked out (StadiumRow.teams) for the
 * admin side and a later export, but the public charts do not show it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'

export const NO_COMP = 'Competition not recorded'

export type UsageRow = {
  stadiumId: number
  stadium: string
  location: string
  county: string
  mapUrl: string | null
  ownership: 'public' | 'private' | null
  authorityType: string | null
  authority: string // name of the managing authority or owner
  homeKey: string // lowercased team name
  homeId: number | null // team record, when the match picked one
  home: string
  compId: number | null
  competition: string
  compGender: 'men' | 'women' | 'mixed' | null
  date: string // Nairobi day, YYYY-MM-DD
  season: string
}

const nairobiDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const asGender = (g: unknown) => (g === 'men' || g === 'women' || g === 'mixed' ? g : null)
const byCountThenName =
  <T extends { matches: number }>(name: (x: T) => string) =>
  (a: T, b: T) =>
    b.matches - a.matches || name(a).localeCompare(name(b))

export function usageRows(matches: any[], reports: any[]): UsageRow[] {
  const out: UsageRow[] = []
  const push = (
    st: any,
    homeId: number | null,
    home: string,
    iso: string,
    season: string,
    comp: any,
  ) => {
    const name = home.trim().replace(/\s+/g, ' ')
    if (!st || typeof st !== 'object' || !name || !iso) return
    const c = comp && typeof comp === 'object' ? comp : null
    out.push({
      stadiumId: st.id,
      stadium: st.name,
      location: st.location ?? '',
      county: st.county ?? '',
      mapUrl: st.mapUrl ?? null,
      ownership: st.ownership === 'public' || st.ownership === 'private' ? st.ownership : null,
      authorityType: st.authorityType ?? null,
      authority: String(st.managingAuthority ?? '').trim(),
      homeKey: name.toLowerCase(),
      homeId,
      home: name,
      compId: c?.id ?? null,
      competition: c?.name ?? '',
      compGender: asGender(c?.gender),
      date: nairobiDay(iso),
      season,
    })
  }
  for (const m of matches) {
    const comp = m.competition && typeof m.competition === 'object' ? m.competition : null
    const team = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    push(
      m.stadium,
      idOf(m.homeTeam) ?? null,
      String(team?.name ?? m.home ?? ''),
      m.kickoff,
      comp?.season || seasonOf(m.kickoff),
      comp,
    )
  }
  // old gate reports with no match: the club is the home side unless it was an away game
  for (const r of reports) {
    const home = r.homeAway === 'away' ? r.opponent : r.club
    push(r.stadium, null, String(home ?? ''), r.date, r.season || seasonOf(r.date), r.competition)
  }
  return out
}

export type StadiumRow = {
  id: number
  name: string
  location: string
  county: string
  ownership: 'public' | 'private' | null
  authorityType: string | null
  authority: string
  matches: number
  teams: number // admin side and export only: not shown on the public charts
  topTeam: string
  topCount: number
  last: string
}

export function stadiumTotals(rows: UsageRow[]): StadiumRow[] {
  const map = new Map<
    number,
    { row: StadiumRow; teams: Map<string, { name: string; n: number }> }
  >()
  for (const r of rows) {
    const e = map.get(r.stadiumId) ?? {
      row: {
        id: r.stadiumId,
        name: r.stadium,
        location: r.location,
        county: r.county,
        ownership: r.ownership,
        authorityType: r.authorityType,
        authority: r.authority,
        matches: 0,
        teams: 0,
        topTeam: '',
        topCount: 0,
        last: '',
      },
      teams: new Map(),
    }
    e.row.matches++
    if (r.date > e.row.last) e.row.last = r.date
    const t = e.teams.get(r.homeKey) ?? { name: r.home, n: 0 }
    t.n++
    e.teams.set(r.homeKey, t)
    map.set(r.stadiumId, e)
  }
  return [...map.values()]
    .map(({ row, teams }) => {
      const top = [...teams.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))[0]
      return { ...row, teams: teams.size, topTeam: top?.name ?? '', topCount: top?.n ?? 0 }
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

export function homeTeamsAt(rows: UsageRow[], stadiumId: number): TeamUse[] {
  const map = new Map<string, TeamUse>()
  for (const r of rows) {
    if (r.stadiumId !== stadiumId) continue
    const t = map.get(r.homeKey) ?? { key: r.homeKey, id: null, name: r.home, matches: 0, last: '' }
    t.matches++
    if (r.homeId != null) t.id = r.homeId
    if (r.date > t.last) t.last = r.date
    map.set(r.homeKey, t)
  }
  return [...map.values()].sort(byCountThenName((t: TeamUse) => t.name))
}

export type TeamOption = { key: string; name: string; matches: number }

/** Every team that has played at home in these rows, for the team filter. */
export function teamOptions(rows: UsageRow[]): TeamOption[] {
  const map = new Map<string, TeamOption>()
  for (const r of rows) {
    const t = map.get(r.homeKey) ?? { key: r.homeKey, name: r.home, matches: 0 }
    t.matches++
    map.set(r.homeKey, t)
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export type GroundUse = {
  id: number
  name: string
  county: string
  matches: number
  last: string
  byComp: Record<string, number> // home matches here, per competition
}

/** The grounds one team has used as home, most used first, with the competition of each use. */
export function groundsOf(rows: UsageRow[], homeKey: string): GroundUse[] {
  const map = new Map<number, GroundUse>()
  for (const r of rows) {
    if (r.homeKey !== homeKey) continue
    const g = map.get(r.stadiumId) ?? {
      id: r.stadiumId,
      name: r.stadium,
      county: r.county,
      matches: 0,
      last: '',
      byComp: {},
    }
    g.matches++
    if (r.date > g.last) g.last = r.date
    const c = r.competition || NO_COMP
    g.byComp[c] = (g.byComp[c] ?? 0) + 1
    map.set(r.stadiumId, g)
  }
  return [...map.values()].sort(byCountThenName((g: GroundUse) => g.name))
}

/** One team's home matches per competition, most first. */
export function teamCompetitions(
  rows: UsageRow[],
  homeKey: string,
): { name: string; matches: number }[] {
  const map = new Map<string, number>()
  for (const r of rows) {
    if (r.homeKey !== homeKey) continue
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
