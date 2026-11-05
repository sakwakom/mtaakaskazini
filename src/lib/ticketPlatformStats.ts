/**
 * ticketPlatformStats.ts
 * Pure ticket platform maths (no database). rowsOf() turns matches (not hidden, not postponed)
 * into one row each and works out HOW THE TICKETS ARE SOLD: free entry; gate only; online with a
 * ticket platform recorded ("platform"); online but no platform recorded; or no ticket details at
 * all. Only "platform" rows are platform usage, and upcoming matches count (the platform is chosen
 * before the match). The home team is the team that uses the platform; a neutral match counts for
 * the platform's and competition's totals but is not credited to any team. Team figures are
 * worked out over the team's home matches, oldest first: a SWITCH is two consecutive home matches
 * on different platforms. Most and least used are counted over the platforms that team has used
 * (a team with one platform shows it as both); ties list every tied platform. Averages (regular
 * price, attendance, gate collection) need MIN_GROUP matches and use attendance and collection
 * only from played, non-neutral matches. Competitions are grouped by their ORGANISER (FKF, KRU...)
 * when set. FREE ENTRY and GATE ONLY matches are analysed too (freeStats, gateOnlyStats,
 * mixedSellers, hireVsFree): each row carries the opponent's league position at kickoff and the
 * minimum venue hire cost of the match (the saved cost, else the stadium's current rate flagged as
 * estimated, else unknown: never 0). Every function takes the rows already filtered by season,
 * competition, organiser, gender and played-or-all. Percentages are rounded to one decimal.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { matchCounty } from './counties'
import { seasonOf } from './season'
import { ownerFree } from './hireOwner'
import { shortComp } from './abbrev'

export const MIN_GROUP = 3
export const MIN_TEAMS = 3
/** Set to false to hide the average attendance and gate collection charts. */
export const SHOW_MONEY_BY_PLATFORM = true
export const NO_ORGANISER = 'Organiser not set'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const ms = (v: unknown) => {
  const t = new Date(String(v)).getTime()
  return Number.isNaN(t) ? null : t
}
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const r1 = (x: number) => Math.round(x * 10) / 10
const pct = (n: number, d: number) => (d ? r1((n / d) * 100) : 0)
export const plural = (n: number, one: string, many: string) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

export type Kind = 'platform' | 'online-no-platform' | 'gate' | 'free' | 'none'
export const KIND_LABEL: Record<Kind, string> = {
  platform: 'Online, platform recorded',
  'online-no-platform': 'Online, platform not recorded',
  gate: 'Gate sales only',
  free: 'Free entry',
  none: 'Ticket details not entered',
}

export type Pos = { pos: number; of: number } | null

export type PRow = {
  matchId: number
  kickoffMs: number
  date: string
  month: string
  season: string
  compId: number | null
  compKey: string
  competition: string
  compIsLeague: boolean
  organiser: string // as written, '' when not set
  organiserKey: string // lowercased, '' when not set
  compGender: 'men' | 'women' | 'mixed' | null
  team: string // the home team
  teamKey: string
  teamId: number | null
  county: string
  away: string
  awayKey: string
  oppPos: Pos // the opponent's league position at kickoff (league competitions only)
  round: string
  neutral: boolean
  played: boolean
  kind: Kind
  platformId: number | null
  platform: string
  attendance: number | null
  collection: number | null
  price: number | null // the regular ticket price
  hire: number | null // minimum venue hire cost: null = unknown
  hireEstimated: boolean // the hire cost is the stadium's current rate, not a figure saved on the match
  clicks: number
}

/**
 * A team's league position on a given day (the table up to the day before). Null for a
 * competition that is not a league, a day with no earlier matches, a table of fewer than
 * MIN_TEAMS teams, or a team not in the table. Ties: points, goal difference, goals scored, name.
 */
export function positionAt(
  matches: any[],
  compId: number,
  teamKey: string,
  beforeMs: number,
  win: number,
  draw: number,
): Pos {
  type T = { key: string; pts: number; gf: number; ga: number }
  const t = new Map<string, T>()
  const get = (k: string) => {
    let r = t.get(k)
    if (!r) {
      r = { key: k, pts: 0, gf: 0, ga: 0 }
      t.set(k, r)
    }
    return r
  }
  for (const m of matches) {
    if (m.status !== 'finished' || idOf(m.competition) !== compId) continue
    const k = ms(m.kickoff)
    const h = num(m.homeScore)
    const a = num(m.awayScore)
    if (k === null || k >= beforeMs || h === null || a === null) continue
    const hk = clean(m.home).toLowerCase()
    const ak = clean(m.away).toLowerCase()
    if (!hk || !ak) continue
    const H = get(hk)
    const A = get(ak)
    H.gf += h
    H.ga += a
    A.gf += a
    A.ga += h
    if (h > a) H.pts += win
    else if (h < a) A.pts += win
    else {
      H.pts += draw
      A.pts += draw
    }
  }
  if (t.size < MIN_TEAMS || !t.has(teamKey)) return null
  const table = [...t.values()].sort(
    (x, y) =>
      y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.key.localeCompare(y.key),
  )
  return { pos: table.findIndex((r) => r.key === teamKey) + 1, of: table.length }
}

/** Rows from matches read at depth 1; clicks maps a match id to its counted Buy ticket clicks. */
export function rowsOf(matches: any[], clicks: Map<number, number>): PRow[] {
  const out: PRow[] = []
  for (const m of matches) {
    if (m.hidden === true || m.status === 'postponed') continue
    const k = ms(m.kickoff)
    if (k === null) continue
    const c = m.competition && typeof m.competition === 'object' ? m.competition : null
    const ht = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    const at = m.awayTeam && typeof m.awayTeam === 'object' ? m.awayTeam : null
    const st = m.stadium && typeof m.stadium === 'object' ? m.stadium : null
    const team = clean(ht?.name ?? m.home)
    if (!team) continue
    const away = clean(at?.name ?? m.away)
    const p = m.ticketPlatform && typeof m.ticketPlatform === 'object' ? m.ticketPlatform : null
    const ch = m.saleChannel
    let kind: Kind
    if (m.freeEntry === true) kind = 'free'
    else if (ch === 'gate') kind = 'gate'
    else if (p) kind = 'platform'
    else if (ch === 'online' || ch === 'both') kind = 'online-no-platform'
    else kind = 'none'
    const org = clean(c?.organiser)
    const county = matchCounty(ht?.county) ?? clean(ht?.county)
    const savedHire = num(m.venueHireCost)
    const rate = num(st?.hireCost)
    const compId = typeof c?.id === 'number' ? (c.id as number) : null
    out.push({
      matchId: m.id,
      kickoffMs: k,
      date: day(m.kickoff),
      month: day(m.kickoff).slice(0, 7),
      season: c?.season || seasonOf(m.kickoff),
      compId,
      compKey: String(c?.id ?? 'none'),
      competition: c?.name ? shortComp(c.name, c.shortName) : 'Competition not recorded',
      compIsLeague: c?.format === 'league',
      organiser: org,
      organiserKey: org.toLowerCase(),
      compGender:
        c?.gender === 'men' || c?.gender === 'women' || c?.gender === 'mixed' ? c.gender : null,
      team,
      teamKey: team.toLowerCase(),
      teamId: idOf(m.homeTeam) ?? null,
      county: county || 'County not set',
      away,
      awayKey: away.toLowerCase(),
      oppPos:
        c?.format === 'league' && compId !== null && away
          ? positionAt(
              matches,
              compId,
              away.toLowerCase(),
              k,
              num(c.pointsWin) ?? 3,
              num(c.pointsDraw) ?? 1,
            )
          : null,
      round: clean(m.round),
      neutral: m.isNeutral === true,
      played: m.status === 'finished',
      kind,
      platformId: kind === 'platform' ? (p.id as number) : null,
      platform: kind === 'platform' ? clean(p.name) : '',
      attendance: num(m.totalAttendance),
      collection: num(m.gateCollection),
      price: num(m.regular?.price),
      hire: ownerFree(m, st) ? 0 : savedHire !== null ? savedHire : rate,
      hireEstimated: !ownerFree(m, st) && savedHire === null && rate !== null,
      clicks: clicks.get(m.id) ?? 0,
    })
  }
  return out
}

// ---- filters shared by every page ----
export type Filters = {
  season?: string
  organiser?: string
  competition?: number
  gender?: 'men' | 'women' | 'mixed'
  scope: 'all' | 'played'
}

export function qs(path: string, f: Filters, extra: Record<string, string | undefined> = {}) {
  const u = new URLSearchParams()
  if (f.season) u.set('season', f.season)
  if (f.organiser) u.set('organiser', f.organiser)
  if (f.competition) u.set('competition', String(f.competition))
  if (f.gender) u.set('gender', f.gender)
  if (f.scope === 'played') u.set('scope', 'played')
  for (const [k, v] of Object.entries(extra)) if (v) u.set(k, v)
  const s = u.toString()
  return s ? `${path}?${s}` : path
}

export const onPlatform = (rows: PRow[]) => rows.filter((r) => r.kind === 'platform')

/** The winner(s) of a list: their names joined, the top value, and whether it is a tie. */
export function lead(items: { name: string; value: number }[]) {
  if (!items.length) return null
  const top = Math.max(...items.map((i) => i.value))
  const w = items.filter((i) => i.value === top)
  return { names: w.map((i) => i.name).join(' / '), value: top, tied: w.length > 1 }
}

// ---- platforms ----
export type PlatformStat = {
  id: number
  name: string
  matches: number
  share: number // % of all matches that have a platform
  teams: number // distinct home teams (neutral matches are not credited to a team)
  competitions: number
  played: number
  clicks: number
  clicksPerMatch: number | null // only from MIN_GROUP matches
}

export function platformStats(rows: PRow[]): PlatformStat[] {
  const on = onPlatform(rows)
  const by = new Map<number, PRow[]>()
  for (const r of on) by.set(r.platformId as number, [...(by.get(r.platformId as number) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const clicks = list.reduce((n, r) => n + r.clicks, 0)
      return {
        id: list[0].platformId as number,
        name: list[0].platform,
        matches: list.length,
        share: pct(list.length, on.length),
        teams: new Set(list.filter((r) => !r.neutral).map((r) => r.teamKey)).size,
        competitions: new Set(list.map((r) => r.compKey)).size,
        played: list.filter((r) => r.played).length,
        clicks,
        clicksPerMatch:
          list.length >= MIN_GROUP ? Math.round((clicks / list.length) * 100) / 100 : null,
      }
    })
    .sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name))
}

/** How tickets are sold across all rows: every kind, with its count (data coverage). */
export function coverage(rows: PRow[]) {
  const order: Kind[] = ['platform', 'online-no-platform', 'gate', 'free', 'none']
  return order.map((k) => ({
    kind: k,
    label: KIND_LABEL[k],
    n: rows.filter((r) => r.kind === k).length,
  }))
}

// ---- competitions ----
export type CompRow = {
  compKey: string
  competition: string
  organiser: string
  total: number
  platforms: { id: number; name: string; matches: number; share: number; rank: number }[]
  leader: string
  leaderMatches: number
  leaderShare: number
  tied: boolean
}

/** Per competition: every platform, its matches, share and rank (ties share a rank), and the leader. */
export function compPlatforms(rows: PRow[]): CompRow[] {
  const by = new Map<string, PRow[]>()
  for (const r of onPlatform(rows)) by.set(r.compKey, [...(by.get(r.compKey) ?? []), r])
  const out: CompRow[] = []
  for (const list of by.values()) {
    const per = new Map<number, { id: number; name: string; matches: number }>()
    for (const r of list) {
      const p = per.get(r.platformId as number) ?? {
        id: r.platformId as number,
        name: r.platform,
        matches: 0,
      }
      p.matches++
      per.set(p.id, p)
    }
    const sorted = [...per.values()].sort(
      (a, b) => b.matches - a.matches || a.name.localeCompare(b.name),
    )
    let rank = 0
    let prev = -1
    const platforms = sorted.map((p, i) => {
      if (p.matches !== prev) {
        rank = i + 1
        prev = p.matches
      }
      return { ...p, share: pct(p.matches, list.length), rank }
    })
    const top = platforms.filter((p) => p.rank === 1)
    out.push({
      compKey: list[0].compKey,
      competition: list[0].competition,
      organiser: list[0].organiser,
      total: list.length,
      platforms,
      leader: top.map((p) => p.name).join(' / '),
      leaderMatches: top[0].matches,
      leaderShare: pct(top[0].matches, list.length),
      tied: top.length > 1,
    })
  }
  return out.sort((a, b) => b.total - a.total || a.competition.localeCompare(b.competition))
}

export type OrganiserStat = {
  organiser: string
  total: number // matches with a platform in this organiser's competitions
  chosen: number // of which on the chosen platform
  share: number // chosen / total, %
  competitions: number
}

/** The chosen platform's use across all competitions of each organiser (all FKF leagues together). */
export function organiserStats(rows: PRow[], platformId: number): OrganiserStat[] {
  const by = new Map<string, PRow[]>()
  for (const r of onPlatform(rows)) by.set(r.organiserKey, [...(by.get(r.organiserKey) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const chosen = list.filter((r) => r.platformId === platformId).length
      return {
        organiser: list[0].organiser || NO_ORGANISER,
        total: list.length,
        chosen,
        share: pct(chosen, list.length),
        competitions: new Set(list.map((r) => r.compKey)).size,
      }
    })
    .sort(
      (a, b) => b.chosen - a.chosen || b.total - a.total || a.organiser.localeCompare(b.organiser),
    )
}

/** The chosen platform's matches by the county of the home team (neutral matches are left out). */
export function countyFor(rows: PRow[], platformId: number) {
  const by = new Map<string, number>()
  for (const r of onPlatform(rows)) {
    if (r.neutral || r.platformId !== platformId) continue
    by.set(r.county, (by.get(r.county) ?? 0) + 1)
  }
  return [...by.entries()]
    .map(([county, n]) => ({ county, n }))
    .sort((a, b) => b.n - a.n || a.county.localeCompare(b.county))
}

/** The chosen platform's matches in men's, women's and mixed competitions. */
export function genderFor(rows: PRow[], platformId: number) {
  const label = (g: PRow['compGender']) =>
    g === 'men'
      ? "Men's competitions"
      : g === 'women'
        ? "Women's competitions"
        : g === 'mixed'
          ? 'Mixed competitions'
          : 'Competition gender not set'
  const by = new Map<string, number>()
  for (const r of onPlatform(rows))
    if (r.platformId === platformId)
      by.set(label(r.compGender), (by.get(label(r.compGender)) ?? 0) + 1)
  return [...by.entries()]
    .map(([name, n]) => ({ name, n }))
    .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
}

// ---- teams ----
export type TeamStat = {
  key: string
  name: string
  teamId: number | null
  county: string
  matches: number // home matches on a platform
  used: { id: number; name: string; n: number }[] // most used first
  platformsUsed: number
  switches: number
  top: string
  topN: number
  least: string
  leastN: number
  onlyOne: boolean
  loyalty: number // % of the team's matches on its most used platform
}
export type Switch = { from: string; to: string; n: number }

export function teamStats(rows: PRow[]): { teams: TeamStat[]; switches: Switch[] } {
  const by = new Map<string, PRow[]>()
  for (const r of onPlatform(rows)) {
    if (r.neutral) continue // a neutral match is not credited to a team
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  }
  const pairs = new Map<string, Switch>()
  const teams: TeamStat[] = []
  for (const list of by.values()) {
    const seq = [...list].sort((a, b) => a.kickoffMs - b.kickoffMs)
    let switches = 0
    for (let i = 1; i < seq.length; i++) {
      if (seq[i].platformId !== seq[i - 1].platformId) {
        switches++
        const key = `${seq[i - 1].platform}>${seq[i].platform}`
        const p = pairs.get(key) ?? { from: seq[i - 1].platform, to: seq[i].platform, n: 0 }
        p.n++
        pairs.set(key, p)
      }
    }
    const per = new Map<number, { id: number; name: string; n: number }>()
    for (const r of seq) {
      const u = per.get(r.platformId as number) ?? {
        id: r.platformId as number,
        name: r.platform,
        n: 0,
      }
      u.n++
      per.set(u.id, u)
    }
    const used = [...per.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name))
    const max = used[0].n
    const min = used[used.length - 1].n
    teams.push({
      key: seq[0].teamKey,
      name: seq[0].team,
      teamId: seq.find((r) => r.teamId != null)?.teamId ?? null,
      county: seq[0].county,
      matches: seq.length,
      used,
      platformsUsed: used.length,
      switches,
      top: used
        .filter((u) => u.n === max)
        .map((u) => u.name)
        .join(' / '),
      topN: max,
      least: used
        .filter((u) => u.n === min)
        .map((u) => u.name)
        .join(' / '),
      leastN: min,
      onlyOne: used.length === 1,
      loyalty: pct(max, seq.length),
    })
  }
  return {
    teams: teams.sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name)),
    switches: [...pairs.values()].sort(
      (a, b) => b.n - a.n || `${a.from}${a.to}`.localeCompare(`${b.from}${b.to}`),
    ),
  }
}

/** One team's home matches on a platform, oldest first, for the gameweek timeline. */
export function teamTimeline(rows: PRow[], teamKey: string) {
  return onPlatform(rows)
    .filter((r) => r.teamKey === teamKey && !r.neutral)
    .sort((a, b) => a.kickoffMs - b.kickoffMs)
    .map((r) => ({
      matchId: r.matchId,
      date: r.date,
      round: r.round,
      away: r.away,
      platform: r.platform,
      played: r.played,
    }))
}

// ---- trends and prices ----
/** The chosen platform's matches each month, and its share of all platform matches that month. */
export function monthlyFor(rows: PRow[], platformId: number) {
  const on = onPlatform(rows)
  return [...new Set(on.map((r) => r.month))].sort().map((month) => {
    const inMonth = on.filter((r) => r.month === month)
    const n = inMonth.filter((r) => r.platformId === platformId).length
    return { month, n, total: inMonth.length, share: pct(n, inMonth.length) }
  })
}

/** The most used platform each month (ties list every tied platform). */
export function monthlyLeaders(rows: PRow[]) {
  const on = onPlatform(rows)
  return [...new Set(on.map((r) => r.month))].sort().map((month) => {
    const inMonth = on.filter((r) => r.month === month)
    const per = new Map<string, number>()
    for (const r of inMonth) per.set(r.platform, (per.get(r.platform) ?? 0) + 1)
    const l = lead([...per.entries()].map(([name, value]) => ({ name, value })))!
    return { month, leader: l.names, n: l.value, total: inMonth.length, tied: l.tied }
  })
}

export type Mean = { n: number; avg: number | null }
export type PlatformMeans = {
  id: number
  name: string
  price: Mean
  attendance: Mean
  collection: Mean
}

const mean = (vals: number[]): Mean => ({
  n: vals.length,
  avg: vals.length >= MIN_GROUP ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null,
})

/** Average regular price, attendance and gate collection per platform (each needs MIN_GROUP matches). */
export function platformMeans(rows: PRow[]): PlatformMeans[] {
  const by = new Map<number, PRow[]>()
  for (const r of onPlatform(rows))
    by.set(r.platformId as number, [...(by.get(r.platformId as number) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const home = list.filter((r) => r.played && !r.neutral)
      return {
        id: list[0].platformId as number,
        name: list[0].platform,
        price: mean(list.map((r) => r.price).filter((v): v is number => v !== null)),
        attendance: mean(home.map((r) => r.attendance).filter((v): v is number => v !== null)),
        collection: mean(home.map((r) => r.collection).filter((v): v is number => v !== null)),
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}

// ---- free entry and gate-only ----
export const BANDS = [
  { label: 'Opponent in the top 3', min: 1, max: 3 },
  { label: 'Opponent 4th to 6th', min: 4, max: 6 },
  { label: 'Opponent 7th to 10th', min: 7, max: 10 },
  { label: 'Opponent 11th and below', min: 11, max: 999 },
]

/** The rows of one kind (free entry or gate only). */
export const ofKind = (rows: PRow[], kind: Kind) => rows.filter((r) => r.kind === kind)

/** Of the matches in `list`, the opponent-position bands, and how many have no position. */
export function bandsOf(list: PRow[]) {
  return {
    bands: BANDS.map((b) => ({
      label: b.label,
      n: list.filter((r) => r.oppPos && r.oppPos.pos >= b.min && r.oppPos.pos <= b.max).length,
    })),
    unknown: list.filter((r) => !r.oppPos).length,
  }
}

export type KindCount = { name: string; key: string; n: number; total: number; share: number }

/** Per competition: how many matches were of this kind, out of all matches in it. */
export function kindByCompetition(rows: PRow[], kind: Kind): KindCount[] {
  const by = new Map<string, PRow[]>()
  for (const r of rows) by.set(r.compKey, [...(by.get(r.compKey) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const n = list.filter((r) => r.kind === kind).length
      return {
        name: list[0].competition,
        key: list[0].compKey,
        n,
        total: list.length,
        share: pct(n, list.length),
      }
    })
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n || b.share - a.share || a.name.localeCompare(b.name))
}

/** Per team (home, non-neutral matches): how many were of this kind, out of all its home matches. */
export function kindByTeam(rows: PRow[], kind: Kind): KindCount[] {
  const by = new Map<string, PRow[]>()
  for (const r of rows) {
    if (r.neutral) continue
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  }
  return [...by.values()]
    .map((list) => {
      const n = list.filter((r) => r.kind === kind).length
      return {
        name: list[0].team,
        key: list[0].teamKey,
        n,
        total: list.length,
        share: pct(n, list.length),
      }
    })
    .filter((c) => c.n > 0)
    .sort((a, b) => b.n - a.n || b.share - a.share || a.name.localeCompare(b.name))
}

export type HireSplit = {
  label: string
  matches: number // home matches in the group
  known: number // with a known hire cost
  unknown: number
  estimated: number
  spend: number // minimum spend over the known ones
  avg: number | null // spend per match with a known cost (needs MIN_GROUP)
}

/** Minimum venue hire spend on free-entry matches against matches that charged for entry. Neutral matches are charged to no team. */
export function hireVsFree(rows: PRow[]): HireSplit[] {
  const home = rows.filter((r) => !r.neutral)
  const group = (label: string, list: PRow[]): HireSplit => {
    const known = list.filter((r) => r.hire !== null)
    const spend = known.reduce((n, r) => n + (r.hire as number), 0)
    return {
      label,
      matches: list.length,
      known: known.length,
      unknown: list.length - known.length,
      estimated: known.filter((r) => r.hireEstimated).length,
      spend,
      avg: known.length >= MIN_GROUP ? Math.round(spend / known.length) : null,
    }
  }
  return [
    group(
      'Free entry',
      home.filter((r) => r.kind === 'free'),
    ),
    group(
      'Gate only',
      home.filter((r) => r.kind === 'gate'),
    ),
    group(
      'Online, platform recorded',
      home.filter((r) => r.kind === 'platform'),
    ),
  ]
}

export type TeamHire = {
  name: string
  key: string
  matches: number
  spend: number
  unknown: number
}

/** Per team: the minimum hire spend on its free-entry home matches (known costs only). */
export function freeHireByTeam(rows: PRow[]): TeamHire[] {
  const by = new Map<string, PRow[]>()
  for (const r of rows) {
    if (r.neutral || r.kind !== 'free') continue
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  }
  return [...by.values()]
    .map((list) => {
      const known = list.filter((r) => r.hire !== null)
      return {
        name: list[0].team,
        key: list[0].teamKey,
        matches: list.length,
        spend: known.reduce((n, r) => n + (r.hire as number), 0),
        unknown: list.length - known.length,
      }
    })
    .sort((a, b) => b.spend - a.spend || a.name.localeCompare(b.name))
}

export type Mixed = {
  name: string
  key: string
  gateOnly: number
  platform: number
  total: number // gate-only plus platform home matches
  gateShare: number // % of those on gate only
  mixed: boolean // some of each
}

/** Per team: home matches that were gate-only against matches on a ticket platform. Free entry and unrecorded matches are left out. */
export function mixedSellers(rows: PRow[]): Mixed[] {
  const by = new Map<string, PRow[]>()
  for (const r of rows) {
    if (r.neutral || (r.kind !== 'gate' && r.kind !== 'platform')) continue
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  }
  return [...by.values()]
    .map((list) => {
      const g = list.filter((r) => r.kind === 'gate').length
      const p = list.length - g
      return {
        name: list[0].team,
        key: list[0].teamKey,
        gateOnly: g,
        platform: p,
        total: list.length,
        gateShare: pct(g, list.length),
        mixed: g > 0 && p > 0,
      }
    })
    .sort(
      (a, b) =>
        Number(b.mixed) - Number(a.mixed) || b.total - a.total || a.name.localeCompare(b.name),
    )
}
