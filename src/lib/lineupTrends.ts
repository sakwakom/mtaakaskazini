/**
 * lineupTrends.ts
 * Pure maths for one team's line-ups across a competition. sheetsOf() returns the team's line-ups for
 * finished matches, oldest first, each with the starting players (goalkeeper, starters, players 12 to
 * 15) and the bench. summary() gives each player's role per match (S start, B bench, - not in the
 * sheet), starts, bench appearances, start share, the current and longest run of starts. movers() uses
 * the last 3 line-ups against the earlier ones (needs 6): DROPPED started at least half of the earlier
 * line-ups and none of the last 3; PROMOTED started under a quarter of the earlier ones but 2 or more
 * of the last 3. changes() counts the players in each starting side who were not in the previous one.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const idOf = (v: any): any => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []
const ids = (rows: any) =>
  asList(rows)
    .map((r) => idOf(r?.player))
    .filter(Boolean)
    .map(String)
const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
export const WINDOW = 3

export type Sheet = {
  matchId: number
  ms: number
  date: string
  opp: string
  start: Set<string>
  bench: Set<string>
  complete: boolean
}

export function teamCounts(matches: any[], lineups: any[]) {
  const by = new Map<string, { team: string; n: number }>()
  const m2 = new Map<string, any>(matches.map((m) => [String(m.id), m]))
  for (const l of lineups) {
    const m = m2.get(String(idOf(l.match)))
    if (!m || m.status !== 'finished') continue
    const name = String(l.side === 'away' ? m.away : m.home).trim()
    const e = by.get(key(name)) ?? { team: name, n: 0 }
    e.n++
    by.set(key(name), e)
  }
  return [...by.entries()]
    .map(([k, v]) => ({ key: k, ...v }))
    .filter((t) => t.n >= 2)
    .sort((a, b) => b.n - a.n || a.team.localeCompare(b.team))
}

export function sheetsOf(matches: any[], lineups: any[], teamKey: string): Sheet[] {
  const m2 = new Map<string, any>(matches.map((m) => [String(m.id), m]))
  const out: Sheet[] = []
  for (const l of lineups) {
    const m = m2.get(String(idOf(l.match)))
    if (!m || m.status !== 'finished') continue
    const home = l.side !== 'away'
    if (key(home ? m.home : m.away) !== teamKey) continue
    out.push({
      matchId: m.id,
      ms: Date.parse(m.kickoff),
      complete: l.complete === true,
      date: new Date(m.kickoff).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Africa/Nairobi',
      }),
      opp: String(home ? m.away : m.home),
      start: new Set(
        [idOf(l.goalkeeper), ...ids(l.starting), ...ids(l.startingMore)]
          .filter(Boolean)
          .map(String),
      ),
      bench: new Set(ids(l.substitutes)),
    })
  }
  return out.sort((a, b) => a.ms - b.ms)
}

export type PlayerRun = {
  id: string
  roles: ('S' | 'B' | '-')[]
  starts: number
  bench: number
  share: number
  current: number
  longest: number
}

export function summary(sheets: Sheet[]): PlayerRun[] {
  const all = new Set<string>()
  for (const s of sheets) {
    s.start.forEach((p) => all.add(p))
    s.bench.forEach((p) => all.add(p))
  }
  return [...all]
    .map((id) => {
      const roles = sheets.map(
        (s) => (s.start.has(id) ? 'S' : s.bench.has(id) ? 'B' : '-') as 'S' | 'B' | '-',
      )
      let longest = 0,
        run = 0
      for (const r of roles) {
        run = r === 'S' ? run + 1 : 0
        longest = Math.max(longest, run)
      }
      let current = 0
      for (let i = roles.length - 1; i >= 0 && roles[i] === 'S'; i--) current++
      const starts = roles.filter((r) => r === 'S').length
      return {
        id,
        roles,
        starts,
        bench: roles.filter((r) => r === 'B').length,
        share: Math.round((starts / sheets.length) * 100),
        current,
        longest,
      }
    })
    .sort((a, b) => b.starts - a.starts || b.bench - a.bench)
}

export function movers(runs: PlayerRun[], n: number) {
  if (n < WINDOW * 2) return { dropped: [] as PlayerRun[], promoted: [] as PlayerRun[] }
  const early = n - WINDOW
  const cnt = (r: PlayerRun, a: number, b: number) =>
    r.roles.slice(a, b).filter((x) => x === 'S').length
  return {
    dropped: runs.filter((r) => cnt(r, 0, early) >= early / 2 && cnt(r, early, n) === 0),
    promoted: runs.filter((r) => cnt(r, 0, early) < early / 4 && cnt(r, early, n) >= 2),
  }
}

export function changes(sheets: Sheet[]) {
  return sheets.slice(1).map((s, i) => {
    const prev = sheets[i]
    return {
      sheet: s,
      number: i + 2,
      inn: [...s.start].filter((p) => !prev.start.has(p)),
      out: [...prev.start].filter((p) => !s.start.has(p)),
    }
  })
}
