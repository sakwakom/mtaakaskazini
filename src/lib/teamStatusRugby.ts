/**
 * teamStatusRugby.ts
 * Rank adapter for teamStatus.ts: orders a rugby stage with rugbyTables() (KRU rules) and marks
 * teams that are level on EVERY tie-break criterion (and not separated by head-to-head) so the
 * cut line is never guessed.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { rugbyTables, type RugbyOpts, type RugbyRow } from './rugbyStandings'
import type { Ranker, StatusMatch } from './teamStatus'

const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()

function margin(a: string, b: string, ms: StatusMatch[]): number {
  let x = 0
  for (const m of ms) {
    if (m.homeScore == null || m.awayScore == null) continue
    if (key(m.home) === key(a) && key(m.away) === key(b)) x += m.homeScore - m.awayScore
    else if (key(m.home) === key(b) && key(m.away) === key(a)) x += m.awayScore - m.homeScore
  }
  return x
}

export function rugbyRanker(win: number, draw: number, opts: RugbyOpts): Ranker {
  return (stageMatches) =>
    (
      rugbyTables(stageMatches as any[], win, draw, opts).league as unknown as {
        group: string
        rows: RugbyRow[]
      }[]
    ).map((g) => {
      const ms = stageMatches.filter(
        (m) => String(m.group ?? '').trim() === String(g.group ?? '').trim(),
      )
      return {
        group: g.group,
        rows: g.rows.map((r, i) => {
          const n = g.rows[i + 1]
          let tied = false
          if (n) {
            tied =
              r.points === n.points &&
              r.gd === n.gd &&
              r.gf === n.gf &&
              r.tf - r.ta === n.tf - n.ta &&
              r.tf === n.tf
            if (
              tied &&
              g.rows.filter((x) => x.points === r.points).length === 2 &&
              margin(r.team, n.team, ms) !== 0
            )
              tied = false
          }
          return { team: r.team, tiedWithNext: tied }
        }),
      }
    })
}
