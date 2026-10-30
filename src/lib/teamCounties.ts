/**
 * teamCounties.ts
 * Pure maths (no database) for counting teams per county. A team takes part in a competition when
 * it appears (home or away) in that competition's matches, so scheduled fixtures count as well as
 * played ones. Teams are identified by name (names are unique and every match carries them).
 * participation() turns matches into "competition -> the teams in it". countyTable() counts, per
 * county, the registered teams, the distinct teams across the competitions in scope, and the teams
 * in each competition. teamsInCounty() lists the teams of one county with the competitions they
 * play in. A team with no county falls under "County not set", and a team from outside Kenya under
 * "Outside Kenya". Pass a gender to count only men's or only women's teams, and a sportId to count
 * only teams of that sport. Older teams with no sport set are not counted as registered when a
 * sport is chosen; they count only where they appear in that sport's competitions.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { isKenya, matchCounty } from './counties'

export const NOT_SET = 'County not set'
export const ABROAD = 'Outside Kenya'

export const nameKey = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const sportOf = (t: any): string | null => {
  const s = idOf(t?.sport)
  return s == null ? null : String(s)
}

/** The county of a team record, in its official spelling. */
export function countyOf(t: any): string {
  const c = matchCounty(t?.county)
  if (c) return c
  const typed = String(t?.county ?? '').trim()
  if (typed) return typed // an older spelling we cannot match: keep it visible
  if (String(t?.country ?? '').trim() && !isKenya(t.country)) return ABROAD
  return NOT_SET
}

/** competition id -> (team name key -> team name as written on the match) */
export type Participation = Map<string, Map<string, string>>

export function participation(matches: any[]): Participation {
  const map: Participation = new Map()
  for (const m of matches) {
    const raw = idOf(m.competition)
    if (raw == null) continue
    const id = String(raw)
    const names = map.get(id) ?? new Map<string, string>()
    for (const n of [m.home, m.away]) {
      const k = nameKey(n)
      if (k && !names.has(k)) names.set(k, String(n).trim().replace(/\s+/g, ' '))
    }
    map.set(id, names)
  }
  return map
}

export type CountyRow = {
  county: string
  registered: number // all teams based in the county (not limited to the competitions in scope)
  inScope: number // distinct teams in any competition in scope
  byComp: Record<string, number> // competition id -> teams in it
}

export function countyTable(
  teams: any[],
  part: Participation,
  compIds: string[],
  gender?: 'men' | 'women',
  sportId?: string,
): CountyRow[] {
  const byKey = new Map<string, any>(teams.map((t) => [nameKey(t.name), t]))
  type Acc = { registered: number; all: Set<string>; comps: Map<string, Set<string>> }
  const acc = new Map<string, Acc>()
  const get = (county: string) => {
    let a = acc.get(county)
    if (!a) {
      a = { registered: 0, all: new Set(), comps: new Map() }
      acc.set(county, a)
    }
    return a
  }

  for (const t of teams) {
    if (gender && t.gender !== gender) continue
    if (sportId && sportOf(t) !== sportId) continue
    get(countyOf(t)).registered++
  }
  for (const id of compIds) {
    for (const k of part.get(id)?.keys() ?? []) {
      const t = byKey.get(k)
      if (gender && (!t || t.gender !== gender)) continue
      // a team of another sport cannot be in this sport's competitions: skip stray old data
      if (sportId && t && sportOf(t) && sportOf(t) !== sportId) continue
      const a = get(t ? countyOf(t) : NOT_SET) // a team with no record has no county
      a.all.add(k)
      const s = a.comps.get(id) ?? new Set<string>()
      s.add(k)
      a.comps.set(id, s)
    }
  }

  const rank = (c: string) => (c === NOT_SET ? 2 : c === ABROAD ? 1 : 0)
  return [...acc.entries()]
    .map(([county, a]) => ({
      county,
      registered: a.registered,
      inScope: a.all.size,
      byComp: Object.fromEntries([...a.comps.entries()].map(([id, s]) => [id, s.size])),
    }))
    .sort(
      (x, y) =>
        rank(x.county) - rank(y.county) ||
        y.inScope - x.inScope ||
        y.registered - x.registered ||
        x.county.localeCompare(y.county),
    )
}

export type CountyTeam = {
  id: number | null // null: the team appears on matches but has no team record
  key: string
  name: string
  gender: string | null
  competitions: string[]
}

export function teamsInCounty(
  teams: any[],
  part: Participation,
  compNames: Map<string, string>,
  compIds: string[],
  county: string,
  gender?: 'men' | 'women',
  sportId?: string,
): CountyTeam[] {
  const byKey = new Map<string, any>(teams.map((t) => [nameKey(t.name), t]))
  const playsIn = (k: string) =>
    compIds.filter((id) => part.get(id)?.has(k)).map((id) => compNames.get(id) ?? id)
  const out: CountyTeam[] = []
  const placed = new Set<string>()

  for (const t of teams) {
    if (gender && t.gender !== gender) continue
    if (countyOf(t) !== county) continue
    const k = nameKey(t.name)
    const plays = playsIn(k)
    if (sportId) {
      const s = sportOf(t)
      // another sport's team is left out; an older team with no sport shows only if it plays here
      if (s ? s !== sportId : !plays.length) continue
    }
    placed.add(k)
    out.push({ id: t.id, key: k, name: t.name, gender: t.gender ?? null, competitions: plays })
  }
  if (county === NOT_SET && !gender) {
    for (const id of compIds)
      for (const [k, name] of part.get(id) ?? []) {
        if (byKey.has(k) || placed.has(k)) continue
        placed.add(k)
        out.push({ id: null, key: k, name, gender: null, competitions: playsIn(k) })
      }
  }
  return out.sort(
    (a, b) => b.competitions.length - a.competitions.length || a.name.localeCompare(b.name),
  )
}
