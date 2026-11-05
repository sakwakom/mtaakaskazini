/**
 * venueSpend.ts
 * Pure venue spend maths (no database). rowsOf() turns finished matches that have a stadium into
 * spend rows. WHO PAYS: the home team of a non-neutral match; a neutral match is charged to no
 * team (it is left out, like attendance). WHAT COUNTS: finished matches only (live and scheduled
 * spend is not final), where the home team is known. The cost of a match is the hire cost saved on
 * the match; an older match with none takes the stadium's CURRENT rate and is flagged as an
 * estimate; with neither it has an UNKNOWN cost, is left out of the totals and counted in
 * `unknown`, never shown as 0. Every figure is a MINIMUM spend: security, generator, ambulance and
 * other provisions are not in the data. byTeam() totals a team's spend per competition and across
 * all competitions. compare() puts several teams side by side, per competition and in total.
 * gateVsSpend() compares a team's spend with its gate collection, and only returns a team once it
 * has MIN_GATE_MATCHES home matches that have BOTH a cost and a gate collection recorded (a free-
 * entry match counts as 0 collected; a match with no collection recorded is left out). Net is
 * collection minus spend and cover is collection divided by spend: both are minimums because spend
 * is. Gate collection is staff-only data elsewhere, so the page shows only these aggregates.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { seasonOf } from './season'
import { ownerFree } from './hireOwner'
import { shortComp } from './abbrev'

export const MIN_GATE_MATCHES = 5
/** Set to false to hide every gate collection figure from the public page. */
export const SHOW_GATE_PUBLICLY = true
export const NO_COMP = 'Competition not recorded'

export type SpendRow = {
  matchId: number
  teamKey: string // lowercased home team name
  team: string
  teamId: number | null
  stadiumId: number
  stadium: string
  compId: number | null
  competition: string
  compGender: 'men' | 'women' | 'mixed' | null
  season: string
  date: string // Nairobi day, YYYY-MM-DD
  cost: number | null // null = unknown
  estimated: boolean // the cost is the stadium's current rate, not a figure saved on the match
  collection: number | null // gate collection; 0 for free entry; null = not recorded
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

export type Rows = { rows: SpendRow[]; neutral: number }

/** Spend rows from matches read at depth 1 (stadium, competition and teams as objects). */
export function rowsOf(matches: any[]): Rows {
  const rows: SpendRow[] = []
  let neutral = 0
  for (const m of matches) {
    if (m.status !== 'finished') continue
    const st = m.stadium && typeof m.stadium === 'object' ? m.stadium : null
    if (!st) continue
    if (m.isNeutral === true) {
      neutral++
      continue
    }
    const ht = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    const team = clean(ht?.name ?? m.home)
    if (!team || !m.kickoff) continue
    const c = m.competition && typeof m.competition === 'object' ? m.competition : null
    const saved = num(m.venueHireCost)
    const rate = num(st.hireCost)
    const owned = ownerFree(m, st)
    const cost = owned ? 0 : saved !== null ? saved : rate
    const free = m.freeEntry === true
    const coll = num(m.gateCollection)
    rows.push({
      matchId: m.id,
      teamKey: team.toLowerCase(),
      team,
      teamId: idOf(m.homeTeam) ?? null,
      stadiumId: st.id,
      stadium: String(st.name ?? ''),
      compId: c?.id ?? null,
      competition: c?.name ? shortComp(c.name, c.shortName) : '',
      compGender: asGender(c?.gender),
      season: c?.season || seasonOf(m.kickoff),
      date: nairobiDay(m.kickoff),
      cost,
      estimated: !owned && saved === null && rate !== null,
      collection: free ? 0 : coll,
    })
  }
  return { rows, neutral }
}

export type CompSpend = { competition: string; matches: number; spend: number; unknown: number }

export type TeamSpend = {
  key: string
  name: string
  matches: number // home matches that are charged to the team
  known: number // of which have a known cost
  unknown: number // of which have no known cost: left out of the spend
  estimated: number // of the known ones, how many use the stadium's current rate
  spend: number // minimum spend over the known ones
  avg: number | null // spend per match with a known cost
  byComp: CompSpend[] // per competition, most spend first
}

export function byTeam(rows: SpendRow[]): TeamSpend[] {
  const map = new Map<string, { name: string; comps: Map<string, CompSpend>; rows: SpendRow[] }>()
  for (const r of rows) {
    const t = map.get(r.teamKey) ?? {
      name: r.team,
      comps: new Map<string, CompSpend>(),
      rows: [] as SpendRow[],
    }
    t.rows.push(r)
    const cn = r.competition || NO_COMP
    const c = t.comps.get(cn) ?? { competition: cn, matches: 0, spend: 0, unknown: 0 }
    c.matches++
    if (r.cost === null) c.unknown++
    else c.spend += r.cost
    t.comps.set(cn, c)
    map.set(r.teamKey, t)
  }
  return [...map.entries()]
    .map(([key, t]) => {
      const known = t.rows.filter((r) => r.cost !== null)
      const spend = known.reduce((n, r) => n + (r.cost as number), 0)
      return {
        key,
        name: t.name,
        matches: t.rows.length,
        known: known.length,
        unknown: t.rows.length - known.length,
        estimated: known.filter((r) => r.estimated).length,
        spend,
        avg: known.length ? Math.round(spend / known.length) : null,
        byComp: [...t.comps.values()].sort(
          (a, b) => b.spend - a.spend || a.competition.localeCompare(b.competition),
        ),
      }
    })
    .sort((a, b) => b.spend - a.spend || a.name.localeCompare(b.name))
}

export type Compare = {
  competitions: string[] // every competition any chosen team played in, most total spend first
  teams: {
    key: string
    name: string
    total: number
    matches: number
    unknown: number
    cells: Record<string, number>
  }[]
}

/** The chosen teams side by side: spend per competition and in total. Keys are lowercased team names. */
export function compare(all: TeamSpend[], keys: string[]): Compare {
  const picked = keys
    .map((k) => all.find((t) => t.key === k))
    .filter((t): t is TeamSpend => Boolean(t))
  const compTotals = new Map<string, number>()
  for (const t of picked)
    for (const c of t.byComp)
      compTotals.set(c.competition, (compTotals.get(c.competition) ?? 0) + c.spend)
  const competitions = [...compTotals.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name]) => name)
  return {
    competitions,
    teams: picked.map((t) => ({
      key: t.key,
      name: t.name,
      total: t.spend,
      matches: t.matches,
      unknown: t.unknown,
      cells: Object.fromEntries(t.byComp.map((c) => [c.competition, c.spend])),
    })),
  }
}

export type GateVsSpend = {
  key: string
  name: string
  matches: number // home matches with both a known cost and a recorded collection
  spend: number // minimum spend over those matches
  collected: number
  net: number // collected - spend (a minimum net: spend is a minimum)
  cover: number | null // collected / spend
  avgSpend: number
  avgCollected: number
  loss: number // how many of those matches collected less than the minimum spend
}

/** Teams with at least MIN_GATE_MATCHES home matches that have both figures. */
export function gateVsSpend(rows: SpendRow[]): GateVsSpend[] {
  const by = new Map<string, SpendRow[]>()
  for (const r of rows) {
    if (r.cost === null || r.collection === null) continue
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  }
  const out: GateVsSpend[] = []
  for (const [key, list] of by) {
    if (list.length < MIN_GATE_MATCHES) continue
    const spend = list.reduce((n, r) => n + (r.cost as number), 0)
    const collected = list.reduce((n, r) => n + (r.collection as number), 0)
    out.push({
      key,
      name: list[0].team,
      matches: list.length,
      spend,
      collected,
      net: collected - spend,
      cover: spend > 0 ? Math.round((collected / spend) * 100) / 100 : null,
      avgSpend: Math.round(spend / list.length),
      avgCollected: Math.round(collected / list.length),
      loss: list.filter((r) => (r.collection as number) < (r.cost as number)).length,
    })
  }
  return out.sort((a, b) => b.net - a.net || a.name.localeCompare(b.name))
}

/** How many of these rows have an unknown cost, and how many use the stadium's current rate. */
export function dataNotes(rows: SpendRow[]) {
  return {
    total: rows.length,
    unknown: rows.filter((r) => r.cost === null).length,
    estimated: rows.filter((r) => r.estimated).length,
  }
}
