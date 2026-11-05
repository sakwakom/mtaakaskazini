/**
 * compCharts.ts
 * Pure maths for per-competition charts. triesByTeam() counts rugby tries (events of type "try") per
 * team in finished matches. quarterByTeam() counts each team's goals in the four quarters of a match
 * (1-22, 23-45, 46-67, 68+): own goals are credited to the side that benefited, and goals with no
 * minute are left out. favourites are teams with at least 3 timed goals and the quarter where they
 * score most (the first one wins a tie).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { QUARTERS } from './teamStats'

const done = (m: any) => m.status === 'finished' && m.homeScore != null && m.awayScore != null

export function triesByTeam(matches: any[]): { team: string; n: number }[] {
  const map = new Map<string, { team: string; n: number }>()
  for (const m of matches.filter(done))
    for (const e of m.events ?? []) {
      if (e.type !== 'try' || (e.team !== 'home' && e.team !== 'away')) continue
      const name = String(e.team === 'home' ? m.home : m.away).trim()
      const r = map.get(name.toLowerCase()) ?? { team: name, n: 0 }
      r.n++
      map.set(name.toLowerCase(), r)
    }
  return [...map.values()].sort((a, b) => b.n - a.n || a.team.localeCompare(b.team))
}

export function quarterByTeam(matches: any[], limit = 20) {
  const map = new Map<string, { team: string; q: number[] }>()
  for (const m of matches.filter(done))
    for (const e of m.events ?? []) {
      if (!['goal', 'penalty', 'own-goal'].includes(e.type) || typeof e.minute !== 'number')
        continue
      if (e.team !== 'home' && e.team !== 'away') continue
      const side = e.type === 'own-goal' ? (e.team === 'home' ? 'away' : 'home') : e.team
      const name = String(side === 'home' ? m.home : m.away).trim()
      const r = map.get(name.toLowerCase()) ?? { team: name, q: [0, 0, 0, 0] }
      r.q[e.minute <= 22 ? 0 : e.minute <= 45 ? 1 : e.minute <= 67 ? 2 : 3]++
      map.set(name.toLowerCase(), r)
    }
  const teams = [...map.values()]
    .map((t) => ({ ...t, total: t.q.reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team))
    .slice(0, limit)
  return {
    rows: teams.map((t) => t.team),
    values: teams.map((t) => t.q),
    favourites: teams
      .filter((t) => t.total >= 3)
      .map((t) => {
        const i = t.q.indexOf(Math.max(...t.q))
        return { team: t.team, quarter: QUARTERS[i], n: t.q[i], total: t.total }
      }),
  }
}
