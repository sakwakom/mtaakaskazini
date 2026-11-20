/**
 * standingsViews.ts
 * Pure table maths for the Standings sub tabs. buildTables() returns four views of a competition:
 * LEAGUE (all results), HOME (only each team's home results), AWAY (only away results) and FORM
 * (each team's last 5 finished matches, with a W D L string, oldest first). One table per group
 * (zone). Points, goal difference, goals for, then name decide the order. parsePositions() reads
 * the "Relegated positions" text of a competition ("13-14", "15,16", "18") into table positions.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { standings, type StandingRow } from './standings'
import { rugbyTables, type RugbyOpts } from './rugbyStandings'

export type Row = StandingRow & { form?: string }
export type Tables = { group: string; rows: Row[] }[]
export type Views = { league: Tables; home: Tables; away: Tables; form: Tables }

const key = (s: string) => s.trim().toLowerCase()
const done = (m: any) => m.status === 'finished' && m.homeScore != null && m.awayScore != null
const blank = (team: string): Row => ({
  team: team.trim(),
  played: 0,
  won: 0,
  drawn: 0,
  lost: 0,
  gf: 0,
  ga: 0,
  gd: 0,
  points: 0,
})
const apply = (r: Row, f: number, a: number, win: number, draw: number) => {
  r.played++
  r.gf += f
  r.ga += a
  r.gd = r.gf - r.ga
  if (f > a) {
    r.won++
    r.points += win
  } else if (f === a) {
    r.drawn++
    r.points += draw
  } else r.lost++
}
const order = (a: Row, b: Row) =>
  b.points - a.points || b.gd - a.gd || b.gf - a.gf || a.team.localeCompare(b.team)

/** Home or away only: a team is credited only with its results on that side. */
function bySide(matches: any[], side: 'home' | 'away', win: number, draw: number): Tables {
  const groups = new Map<string, Map<string, Row>>()
  for (const m of matches.filter(done)) {
    const g = String(m.group ?? '').trim()
    const t = groups.get(g) ?? new Map<string, Row>()
    groups.set(g, t)
    const name = side === 'home' ? m.home : m.away
    const r = t.get(key(name)) ?? blank(name)
    t.set(key(name), r)
    if (side === 'home') apply(r, m.homeScore, m.awayScore, win, draw)
    else apply(r, m.awayScore, m.homeScore, win, draw)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, t]) => ({ group, rows: [...t.values()].sort(order) }))
}

/** Last n finished matches of each team, home and away together. */
function form(matches: any[], win: number, draw: number, n = 5): Tables {
  const groups = new Map<string, Map<string, { k: string; f: number; a: number }[]>>()
  for (const m of matches.filter(done)) {
    const g = String(m.group ?? '').trim()
    const t = groups.get(g) ?? new Map()
    groups.set(g, t)
    for (const [name, f, a] of [
      [m.home, m.homeScore, m.awayScore],
      [m.away, m.awayScore, m.homeScore],
    ] as [string, number, number][]) {
      const list = t.get(key(name)) ?? []
      list.push({ k: String(m.kickoff ?? ''), f, a })
      t.set(key(name), list)
      void name
    }
  }
  const names = new Map<string, string>()
  for (const m of matches) {
    names.set(key(m.home), String(m.home).trim())
    names.set(key(m.away), String(m.away).trim())
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, t]) => ({
      group,
      rows: [...t.entries()]
        .map(([k, list]) => {
          const last = [...list].sort((x, y) => x.k.localeCompare(y.k)).slice(-n)
          const r: Row = blank(names.get(k) ?? k)
          for (const x of last) apply(r, x.f, x.a, win, draw)
          r.form = last.map((x) => (x.f > x.a ? 'W' : x.f === x.a ? 'D' : 'L')).join('')
          return r
        })
        .sort(order),
    }))
}

export function buildTables(matches: any[], win = 3, draw = 1, rugby?: RugbyOpts): Views {
  if (rugby) return rugbyTables(matches, win, draw, rugby)
  return {
    league: standings(matches, win, draw),
    home: bySide(matches, 'home', win, draw),
    away: bySide(matches, 'away', win, draw),
    form: form(matches, win, draw),
  }
}

/** "13-14, 18" or "15,16" to [13, 14, 18] / [15, 16]. Anything else is ignored. */
export function parsePositions(text: unknown): number[] {
  const out = new Set<number>()
  for (const part of String(text ?? '').split(/[,;\s]+/)) {
    const m = /^(\d{1,2})(?:-(\d{1,2}))?$/.exec(part.trim())
    if (!m) continue
    const a = Number(m[1])
    const b = m[2] ? Number(m[2]) : a
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i)
  }
  return [...out].sort((x, y) => x - y)
}

/** "3" means the first or last three places of a table of `total` teams; "13-14" or "1,2" are exact positions. */
export function zonePositions(text: unknown, total: number, from: 'top' | 'bottom'): number[] {
  const s = String(text ?? '').trim()
  if (/^\d{1,2}$/.test(s)) {
    const n = Math.min(Number(s), total)
    return from === 'top' ? Array.from({ length: n }, (_, i) => i + 1) : Array.from({ length: n }, (_, i) => total - n + 1 + i)
  }
  return parsePositions(s)
}

/** "3" means the first or last three places of a table of `total` teams; "13-14" or "1,2" are exact positions. */
