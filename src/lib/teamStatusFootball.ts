/**
 * teamStatusFootball.ts
 * Rank adapter for teamStatus.ts (football and any other points table): points, goal difference, goals for,
 * then name, the same order as the standings table. Teams level on points, goal difference AND goals for
 * are marked tiedWithNext so the cut line is never guessed.
 */
import type { Ranker, StatusMatch } from './teamStatus'

const k = (s: unknown) => String(s ?? '').trim().toLowerCase()

export function footballRanker(win: number, draw: number): Ranker {
  return (stageMatches: StatusMatch[]) => {
    const groups = new Map<string, Map<string, { team: string; pts: number; gf: number; ga: number }>>()
    for (const m of stageMatches) {
      if (m.status !== 'finished' || m.homeScore == null || m.awayScore == null) continue
      const g = String(m.group ?? '').trim()
      const t = groups.get(g) ?? new Map<string, { team: string; pts: number; gf: number; ga: number }>()
      groups.set(g, t)
      const side = (name: string, f: number, a: number) => {
        const r = t.get(k(name)) ?? { team: String(name).trim(), pts: 0, gf: 0, ga: 0 }
        t.set(k(name), r)
        r.gf += f
        r.ga += a
        r.pts += f > a ? win : f === a ? draw : 0
      }
      side(m.home, m.homeScore, m.awayScore)
      side(m.away, m.awayScore, m.homeScore)
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([group, t]) => {
        const rows = [...t.values()].sort(
          (x, y) => y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf || x.team.localeCompare(y.team),
        )
        return {
          group,
          rows: rows.map((r, i) => {
            const n = rows[i + 1]
            return { team: r.team, tiedWithNext: !!n && n.pts === r.pts && n.gf - n.ga === r.gf - r.ga && n.gf === r.gf }
          }),
        }
      })
  }
}
