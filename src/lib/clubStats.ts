/**
 * clubStats.ts
 * Pure maths for the club profile (no database, no imports from the app except seasonOf). Everything
 * the page shows is worked out here from rows the loader fetched:
 *   seasons      seasonKey() names a match's season, startYear() sorts them, seasonRange() gives its dates
 *   league       yearsInLeague() counts consecutive seasons in one series; tablePosition() finds the club
 *                in a table
 *   results      sideOf(), resultOf(), recent(), nextUp()
 *   players      playerStats() gives goals, assists, cards, appearances, minutes and clean sheets per
 *                player; goalsByCompetition() builds the scorers-by-competition table; top() ranks a stat
 *   squad        groupSquad() groups players by position; overlaps() tests a club-history spell
 *   call-ups     calledUp() counts the club's players named in national team call-ups
 * Own goals never count for the scorer. Rugby counts tries in place of goals. A match with no line-up
 * gives no appearances or clean sheets (nothing is guessed).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'

export const idOf = (v: any): any => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
export const asList = (v: any): any[] => (Array.isArray(v) ? v : [])
const key = (s: unknown) => String(s ?? '').trim().toLowerCase()

/* ---------- seasons ---------- */
export const seasonKey = (comp: any, kickoff: string): string =>
  String(comp?.season ?? '').trim() || seasonOf(kickoff)

export const startYear = (season: string): number => {
  const m = /(\d{4})/.exec(String(season))
  return m ? Number(m[1]) : 0
}

export const sortSeasons = (list: string[]): string[] =>
  [...new Set(list.filter(Boolean))].sort((a, b) => startYear(b) - startYear(a) || b.localeCompare(a))

/** Start and end of a season ("2025/26" is 1 Jul 2025 to 30 Jun 2026; "2026" is the calendar year). */
export function seasonRange(season: string): { from: Date; to: Date } {
  const y = startYear(season)
  if (!y) return { from: new Date(0), to: new Date(8.64e15) }
  return /\d{4}\s*[/-]\s*\d{2,4}/.test(season)
    ? { from: new Date(Date.UTC(y, 6, 1)), to: new Date(Date.UTC(y + 1, 5, 30, 23, 59, 59)) }
    : { from: new Date(Date.UTC(y, 0, 1)), to: new Date(Date.UTC(y, 11, 31, 23, 59, 59)) }
}

/** Consecutive seasons ending at `current` (or the latest season before it) in which the club played. */
export function yearsInLeague(played: string[], current: string): { years: number; since: string } {
  const years = [...new Set(played.map(startYear).filter(Boolean))].sort((a, b) => b - a)
  const label = new Map(played.map((s) => [startYear(s), s]))
  let at = startYear(current)
  if (!years.includes(at)) at = years.find((y) => y <= at) ?? 0
  if (!at) return { years: 0, since: '' }
  let n = 0
  while (years.includes(at - n)) n++
  return { years: n, since: label.get(at - n + 1) ?? '' }
}

/* ---------- sides and results ---------- */
export type Side = 'home' | 'away'

export function sideOf(m: any, teamId: any, teamName: string): Side | null {
  if (idOf(m.homeTeam) != null && String(idOf(m.homeTeam)) === String(teamId)) return 'home'
  if (idOf(m.awayTeam) != null && String(idOf(m.awayTeam)) === String(teamId)) return 'away'
  if (key(m.home) === key(teamName)) return 'home'
  if (key(m.away) === key(teamName)) return 'away'
  return null
}

const finished = (m: any) =>
  m.status === 'finished' && m.homeScore != null && m.awayScore != null

export function resultOf(m: any, side: Side): 'W' | 'D' | 'L' | null {
  if (!finished(m)) return null
  const f = Number(side === 'home' ? m.homeScore : m.awayScore)
  const a = Number(side === 'home' ? m.awayScore : m.homeScore)
  return f > a ? 'W' : f === a ? 'D' : 'L'
}

export const byKickoff = (a: any, b: any) => String(a.kickoff).localeCompare(String(b.kickoff))

/** The latest n finished matches, newest first. */
export const recent = (matches: any[], n: number): any[] =>
  matches.filter(finished).sort((a, b) => byKickoff(b, a)).slice(0, n)

/** The live match, else the next scheduled one. */
export function nextUp(matches: any[], now = Date.now()): any | null {
  const live = matches.find((m) => m.status === 'live' || m.status === 'halftime')
  if (live) return live
  return (
    matches
      .filter((m) => m.status === 'scheduled' && Date.parse(m.kickoff) >= now - 3 * 3_600_000)
      .sort(byKickoff)[0] ?? null
  )
}

export const formString = (matches: any[], teamId: any, teamName: string, n = 5): string =>
  recent(matches, n)
    .reverse()
    .map((m) => resultOf(m, sideOf(m, teamId, teamName) ?? 'home') ?? '')
    .join('')

/* ---------- league table ---------- */
export type TablePos = { group: string; pos: number; total: number; row: any; rows: any[] }

export function tablePosition(tables: { group: string; rows: any[] }[], names: string[]): TablePos | null {
  const want = new Set(names.map(key).filter(Boolean))
  for (const t of tables) {
    const i = t.rows.findIndex((r) => want.has(key(r.team)))
    if (i >= 0) return { group: t.group, pos: i + 1, total: t.rows.length, row: t.rows[i], rows: t.rows }
  }
  return null
}

/** Rows to show in a mini table: the top rows plus a window around the club. */
export function windowRows(rows: any[], pos: number, top = 3, around = 2): { row: any; pos: number }[] {
  const keep = new Set<number>()
  for (let i = 1; i <= Math.min(top, rows.length); i++) keep.add(i)
  for (let i = pos - around; i <= pos + around; i++) if (i >= 1 && i <= rows.length) keep.add(i)
  if (rows.length <= 12) for (let i = 1; i <= rows.length; i++) keep.add(i)
  return [...keep].sort((a, b) => a - b).map((p) => ({ row: rows[p - 1], pos: p }))
}

/* ---------- player stats ---------- */
export type PStat = {
  key: string
  id: string | null
  name: string
  goals: number
  assists: number
  yellow: number
  red: number
  apps: number
  starts: number
  minutes: number
  cleanSheets: number
}
export type StatKey = 'goals' | 'assists' | 'minutes' | 'apps' | 'yellow' | 'red' | 'cleanSheets'

export const FOOTBALL_STATS: { key: StatKey; label: string; short: string }[] = [
  { key: 'goals', label: 'Goals', short: 'G' },
  { key: 'assists', label: 'Assists', short: 'A' },
  { key: 'cleanSheets', label: 'Clean sheets', short: 'CS' },
  { key: 'apps', label: 'Appearances', short: 'Apps' },
  { key: 'minutes', label: 'Minutes played', short: 'Min' },
  { key: 'yellow', label: 'Yellow cards', short: 'YC' },
  { key: 'red', label: 'Red cards', short: 'RC' },
]
export const RUGBY_STATS: { key: StatKey; label: string; short: string }[] = [
  { key: 'goals', label: 'Tries', short: 'T' },
  { key: 'apps', label: 'Appearances', short: 'Apps' },
  { key: 'minutes', label: 'Minutes played', short: 'Min' },
  { key: 'yellow', label: 'Yellow cards', short: 'YC' },
  { key: 'red', label: 'Red cards', short: 'RC' },
]

const SCORING = (rugby: boolean) => (rugby ? ['try'] : ['goal', 'penalty'])

/**
 * Per-player totals for this club from finished matches.
 * `pm` is the output of playerMinutes(): a Map keyed by squad id with apps, starts and minutes.
 * `names` maps squad ids to names. `lineups` give each match's goalkeeper for clean sheets.
 */
export function playerStats(
  matches: any[],
  teamId: any,
  teamName: string,
  opts: { rugby: boolean; names: Map<string, string>; pm?: Map<string, any>; lineups?: any[] },
): Map<string, PStat> {
  const out = new Map<string, PStat>()
  const get = (id: string | null, typed: string): PStat => {
    const k = id ? `ref:${id}` : `txt:${key(typed)}`
    let r = out.get(k)
    if (!r) {
      r = {
        key: k, id, name: (id && opts.names.get(id)) || typed || 'Unknown',
        goals: 0, assists: 0, yellow: 0, red: 0, apps: 0, starts: 0, minutes: 0, cleanSheets: 0,
      }
      out.set(k, r)
    }
    return r
  }
  const scoring = SCORING(opts.rugby)
  for (const m of matches.filter(finished)) {
    const side = sideOf(m, teamId, teamName)
    if (!side) continue
    for (const e of asList(m.events)) {
      const ref = idOf(e.playerRef)
      const typed = String(e.player ?? '').trim()
      const mine = e.team === side
      if (mine && (ref != null || typed)) {
        const p = () => get(ref != null ? String(ref) : null, typed)
        if (scoring.includes(e.type)) p().goals++
        else if (e.type === 'assist') p().assists++
        else if (e.type === 'yellow') p().yellow++
        else if (e.type === 'red' || e.type === 'second-yellow') p().red++
      }
      const a = idOf(e.assistRef)
      if (mine && a != null && scoring.includes(e.type)) get(String(a), '').assists++
    }
  }
  for (const [id, v] of opts.pm ?? []) {
    if (!opts.names.has(String(id)) && !out.has(`ref:${id}`)) continue
    const r = get(String(id), '')
    r.apps = v.apps
    r.starts = v.starts
    r.minutes = v.minutes
  }
  const done = new Map(matches.filter(finished).map((m) => [String(m.id), m]))
  for (const l of opts.lineups ?? []) {
    const m = done.get(String(idOf(l.match)))
    const side = m ? sideOf(m, teamId, teamName) : null
    if (!m || !side || l.side !== side) continue
    const conceded = Number(side === 'home' ? m.awayScore : m.homeScore)
    const gk = idOf(l.goalkeeper)
    if (conceded === 0 && gk != null) get(String(gk), '').cleanSheets++
  }
  return out
}

export type TopRow = { rank: number; stat: PStat; value: number }

export function top(stats: Map<string, PStat>, by: StatKey, n = 3): TopRow[] {
  return [...stats.values()]
    .filter((p) => p[by] > 0)
    .sort((a, b) => b[by] - a[by] || b.apps - a.apps || a.name.localeCompare(b.name))
    .slice(0, n)
    .map((stat, i) => ({ rank: i + 1, stat, value: stat[by] }))
}

/** Scorers across competitions: one row per player, one column per competition, then the total. */
export function goalsByCompetition(
  matches: any[],
  teamId: any,
  teamName: string,
  rugby: boolean,
  names: Map<string, string>,
  compName: (id: any) => string,
) {
  const scoring = SCORING(rugby)
  const rows = new Map<string, { key: string; id: string | null; name: string; by: Record<string, number>; total: number }>()
  const comps = new Map<string, string>()
  for (const m of matches.filter(finished)) {
    const side = sideOf(m, teamId, teamName)
    if (!side) continue
    const cid = String(idOf(m.competition))
    for (const e of asList(m.events)) {
      if (e.team !== side || !scoring.includes(e.type)) continue
      const ref = idOf(e.playerRef)
      const typed = String(e.player ?? '').trim()
      if (ref == null && !typed) continue
      const k = ref != null ? `ref:${ref}` : `txt:${key(typed)}`
      const r = rows.get(k) ?? {
        key: k, id: ref != null ? String(ref) : null,
        name: (ref != null && names.get(String(ref))) || typed || 'Unknown', by: {}, total: 0,
      }
      r.by[cid] = (r.by[cid] ?? 0) + 1
      r.total++
      rows.set(k, r)
      comps.set(cid, compName(m.competition))
    }
  }
  const order = [...comps.entries()]
    .map(([id, name]) => ({ id, name, total: [...rows.values()].reduce((n, r) => n + (r.by[id] ?? 0), 0) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  return {
    comps: order,
    rows: [...rows.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)),
  }
}

/* ---------- squad ---------- */
export const POSITION_GROUPS: { label: string; codes: string[] }[] = [
  { label: 'Goalkeepers', codes: ['GK'] },
  { label: 'Defenders', codes: ['RB', 'CB', 'LB'] },
  { label: 'Midfielders', codes: ['MID'] },
  { label: 'Forwards', codes: ['LW', 'RW', 'S'] },
]

export function groupSquad<T extends { position?: string | null; shirtNumber?: number | null; name?: string }>(
  players: T[],
): { label: string; players: T[] }[] {
  const known = new Set(POSITION_GROUPS.flatMap((g) => g.codes))
  const sort = (l: T[]) =>
    [...l].sort(
      (a, b) =>
        (a.shirtNumber ?? 999) - (b.shirtNumber ?? 999) || String(a.name).localeCompare(String(b.name)),
    )
  const groups = POSITION_GROUPS.map((g) => ({
    label: g.label,
    players: sort(players.filter((p) => g.codes.includes(String(p.position)))),
  }))
  const rest = players.filter((p) => !known.has(String(p.position)))
  if (rest.length) groups.push({ label: groups.some((g) => g.players.length) ? 'Other' : 'Players', players: sort(rest) })
  return groups.filter((g) => g.players.length)
}

/** Does a club-history spell overlap a date range? An empty "to" means still there. */
export function overlaps(spell: { fromDate?: string | null; toDate?: string | null }, r: { from: Date; to: Date }): boolean {
  const from = spell.fromDate ? new Date(spell.fromDate) : new Date(0)
  const to = spell.toDate ? new Date(spell.toDate) : new Date(8.64e15)
  return from <= r.to && to >= r.from
}

/* ---------- national team call-ups ---------- */
/**
 * Club players named (status "called") in call-ups dated inside `range`.
 * `canon` maps any squad record id to the id that stands for the person (samePerson links), so a
 * player called on a national record still counts for his club.
 */
export function calledUp(
  callUps: any[],
  clubPlayerIds: string[],
  canon: (id: string) => string,
  range: { from: Date; to: Date },
): { count: number; byTeam: Map<string, number>; ids: Set<string> } {
  const mine = new Set(clubPlayerIds.map((id) => canon(String(id))))
  const ids = new Set<string>()
  const per = new Map<string, Set<string>>()
  for (const c of callUps) {
    const d = new Date(c.date)
    if (!(d >= range.from && d <= range.to)) continue
    for (const r of asList(c.players)) {
      if ((r.status ?? 'called') !== 'called') continue
      const pid = idOf(r.player)
      if (pid == null) continue
      const who = canon(String(pid))
      if (!mine.has(who)) continue
      ids.add(who)
      const t = String(idOf(c.team))
      per.set(t, (per.get(t) ?? new Set()).add(who))
    }
  }
  return { count: ids.size, byTeam: new Map([...per].map(([t, s]) => [t, s.size])), ids }
}

/* ---------- misc ---------- */
export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function compact(list: (string | null | undefined | false)[]): string[] {
  return list.filter(Boolean) as string[]
}
