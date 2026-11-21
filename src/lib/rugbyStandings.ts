/**
 * rugbyStandings.ts
 * Pure table maths for rugby leagues (KRU rules). Used by buildTables() when a competition has
 * "Use rugby bonus points" ticked. Only league rounds count here: a match with no round, or a round
 * starting "Gameweek" or "Group". Knock-out matches never touch the log.
 *
 * Points: win and draw points from the competition, +1 for scoring 4+ tries (win, draw or loss),
 * +1 for losing by 7 points or fewer (both numbers are settings). A match with Result type Walkover gives the
 * winner the win plus the try bonus and the loser 0, whatever the tries fields hold. A team's points adjustment
 * (e.g. -2 for a no-show) is added in the League view only.
 * Tries come from the match's home/away tries fields; when blank, from its "try" events.
 * Order: points; if exactly two teams are level on points their head-to-head result; then points
 * difference, points scored, try difference, tries scored, then name. Red and yellow card
 * tie-breaks are not applied yet (they need card events on every match).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { StandingRow } from './standings'
import type { Views } from './standingsViews'

export type RugbyOpts = {
  bonusTries: number
  bonusTryPoints: number
  bonusLossMargin: number
  bonusLossPoints: number
  walkoverPenalty?: number // points taken from the team that forfeits a walkover (default 2)
  adjust?: Record<string, number> // lower-case team name -> points adjustment
}
export type RugbyRow = StandingRow & {
  form?: string
  bonus: number
  tf: number
  ta: number
  adjust: number
}

const key = (s: string) => String(s).trim().toLowerCase()
const done = (m: any) => m.status === 'finished' && m.homeScore != null && m.awayScore != null
const isLeagueRound = (m: any) => {
  const r = String(m.round ?? '').trim()
  return !r || /^(gameweek|group)/i.test(r)
}

export function triesOf(m: any, side: 'home' | 'away'): number {
  const v = side === 'home' ? m.homeTries : m.awayTries
  if (typeof v === 'number') return v
  return (m.events ?? []).filter((e: any) => e.type === 'try' && e.team === side).length
}

const blank = (team: string): RugbyRow => ({
  team: String(team).trim(),
  played: 0,
  won: 0,
  drawn: 0,
  lost: 0,
  gf: 0,
  ga: 0,
  gd: 0,
  points: 0,
  bonus: 0,
  tf: 0,
  ta: 0,
  adjust: 0,
})

function applyR(
  r: RugbyRow,
  f: number,
  a: number,
  tf: number,
  ta: number,
  win: number,
  draw: number,
  o: RugbyOpts,
  wo = false,
) {
  if (wo && f !== a) {
    // walkover: the winner is awarded the win plus the try bonus (deemed 4 tries); the loser gets nothing
    r.played++
    r.gf += f
    r.ga += a
    r.gd = r.gf - r.ga
    if (f > a) {
      r.won++
      r.points += win + o.bonusTryPoints
      r.bonus += o.bonusTryPoints
      r.tf += o.bonusTries
    } else {
      r.lost++
      r.ta += o.bonusTries
      r.bonus -= o.walkoverPenalty ?? 2
      r.points -= o.walkoverPenalty ?? 2
    }
    return
  }
  r.played++
  r.gf += f
  r.ga += a
  r.gd = r.gf - r.ga
  r.tf += tf
  r.ta += ta
  if (f > a) {
    r.won++
    r.points += win
  } else if (f === a) {
    r.drawn++
    r.points += draw
  } else {
    r.lost++
    if (a - f <= o.bonusLossMargin) {
      r.bonus += o.bonusLossPoints
      r.points += o.bonusLossPoints
    }
  }
  if (tf >= o.bonusTries) {
    r.bonus += o.bonusTryPoints
    r.points += o.bonusTryPoints
  }
}

const base = (a: RugbyRow, b: RugbyRow) =>
  b.points - a.points ||
  b.gd - a.gd ||
  b.gf - a.gf ||
  b.tf - b.ta - (a.tf - a.ta) ||
  b.tf - a.tf ||
  a.team.localeCompare(b.team)

/** Points margin of team A over team B across their finished matches (A minus B). */
function h2hMargin(a: string, b: string, ms: any[]): number {
  let margin = 0
  for (const m of ms) {
    if (key(m.home) === key(a) && key(m.away) === key(b)) margin += m.homeScore - m.awayScore
    else if (key(m.home) === key(b) && key(m.away) === key(a)) margin += m.awayScore - m.homeScore
  }
  return margin
}

function sortRows(rows: RugbyRow[], ms: any[], useH2H: boolean): RugbyRow[] {
  rows.sort(base)
  if (!useH2H) return rows
  for (let i = 0; i < rows.length - 1; ) {
    let j = i
    while (j + 1 < rows.length && rows[j + 1].points === rows[i].points) j++
    if (j === i + 1 && h2hMargin(rows[i].team, rows[j].team, ms) < 0) {
      const t = rows[i]
      rows[i] = rows[j]
      rows[j] = t
    }
    i = j + 1
  }
  return rows
}

const groupOf = (m: any) => String(m.group ?? '').trim()
const sortedGroups = <T>(g: Map<string, T>) =>
  [...g.entries()].sort(([a], [b]) => a.localeCompare(b))

function table(
  ms: any[],
  side: 'both' | 'home' | 'away',
  win: number,
  draw: number,
  o: RugbyOpts,
  adjust: boolean,
) {
  const groups = new Map<string, Map<string, RugbyRow>>()
  for (const m of ms) {
    const g = groupOf(m)
    const t = groups.get(g) ?? new Map<string, RugbyRow>()
    groups.set(g, t)
    const sides: ('home' | 'away')[] = side === 'both' ? ['home', 'away'] : [side]
    for (const s of sides) {
      const name = s === 'home' ? m.home : m.away
      const r = t.get(key(name)) ?? blank(name)
      t.set(key(name), r)
      const f = s === 'home' ? m.homeScore : m.awayScore
      const a = s === 'home' ? m.awayScore : m.homeScore
      applyR(
        r,
        f,
        a,
        triesOf(m, s),
        triesOf(m, s === 'home' ? 'away' : 'home'),
        win,
        draw,
        o,
        m.resultType === 'walkover',
      )
    }
  }
  return sortedGroups(groups).map(([group, t]) => {
    const rows = [...t.values()]
    if (adjust)
      for (const r of rows) {
        const adj = o.adjust?.[key(r.team)] ?? 0
        r.adjust = adj
        r.points += adj
      }
    const inGroup = ms.filter((m) => groupOf(m) === group)
    return { group, rows: sortRows(rows, inGroup, side === 'both') }
  })
}

function formTable(ms: any[], win: number, draw: number, o: RugbyOpts, n = 5) {
  const groups = new Map<
    string,
    Map<string, { k: string; f: number; a: number; tf: number; ta: number; wo: boolean }[]>
  >()
  const names = new Map<string, string>()
  for (const m of ms) {
    const g = groupOf(m)
    const t = groups.get(g) ?? new Map()
    groups.set(g, t)
    for (const s of ['home', 'away'] as const) {
      const name = s === 'home' ? m.home : m.away
      names.set(key(name), String(name).trim())
      const list = t.get(key(name)) ?? []
      list.push({
        k: String(m.kickoff ?? ''),
        f: s === 'home' ? m.homeScore : m.awayScore,
        a: s === 'home' ? m.awayScore : m.homeScore,
        tf: triesOf(m, s),
        ta: triesOf(m, s === 'home' ? 'away' : 'home'),
        wo: m.resultType === 'walkover',
      })
      t.set(key(name), list)
    }
  }
  return sortedGroups(groups).map(([group, t]) => ({
    group,
    rows: [...t.entries()]
      .map(([k, list]) => {
        const last = [...list].sort((x, y) => x.k.localeCompare(y.k)).slice(-n)
        const r = blank(names.get(k) ?? k)
        for (const x of last) applyR(r, x.f, x.a, x.tf, x.ta, win, draw, o, x.wo)
        r.form = last.map((x) => (x.f > x.a ? 'W' : x.f === x.a ? 'D' : 'L')).join('')
        return r
      })
      .sort(base),
  }))
}

export function rugbyTables(matches: any[], win: number, draw: number, o: RugbyOpts): Views {
  const ms = matches.filter(done).filter(isLeagueRound)
  return {
    league: table(ms, 'both', win, draw, o, true) as any,
    home: table(ms, 'home', win, draw, o, false) as any,
    away: table(ms, 'away', win, draw, o, false) as any,
    form: formTable(ms, win, draw, o) as any,
  }
}

/** Rugby settings from a competition record (load it at depth 1 so entries.team is populated). Undefined = not a rugby table. */
export function rugbyOptsOf(comp: any): RugbyOpts | undefined {
  const rp = comp?.rugbyPoints
  if (!rp?.enabled) return undefined
  return {
    bonusTries: rp.bonusTries ?? 4,
    bonusTryPoints: rp.bonusTryPoints ?? 1,
    bonusLossMargin: rp.bonusLossMargin ?? 7,
    bonusLossPoints: rp.bonusLossPoints ?? 1,
    walkoverPenalty: rp.walkoverPenalty ?? 2,
    adjust: Object.fromEntries(
      ((comp.entries ?? []) as any[])
        .filter((e) => e && typeof e.team === 'object' && e.team && Number(e.pointsAdjust))
        .map((e) => [String(e.team.name).trim().toLowerCase(), Number(e.pointsAdjust)]),
    ) as Record<string, number>,
  }
}
