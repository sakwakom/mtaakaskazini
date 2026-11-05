/**
 * coachRecord.ts
 * A coach's record during one stint: finished matches of the team from the start day up to, but not
 * including, the end day (the whole period for a coach still in post): played, won, drawn, lost,
 * goals for and against, clean sheets, points (the competition's own points for a win and a draw),
 * points per game, home and away records, and the team's league position at the end of the stint
 * (or today) in each league competition it played in during the tenure. The position is worked out
 * from the competition's finished matches before the end day. Pure maths, no database.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Stint } from './coachStats'
import { toDay } from './coachStats'
import { positionAt } from './ticketPlatformStats'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
export type Split = { p: number; w: number; d: number; l: number }
export type Rec = Split & {
  gf: number
  ga: number
  cs: number
  pts: number
  home: Split
  away: Split
}
export type Tenure = {
  stint: Stint
  rec: Rec
  ppg: number | null
  finishes: { competition: string; pos: number; of: number }[]
}
const blank = (): Split => ({ p: 0, w: 0, d: 0, l: 0 })

export function tenureOf(
  stint: Stint,
  matches: any[],
  leagueMatches: any[],
  comps: Map<number, any>,
): Tenure {
  const rec: Rec = { ...blank(), gf: 0, ga: 0, cs: 0, pts: 0, home: blank(), away: blank() }
  const compIds = new Set<number>()
  for (const m of matches) {
    if (m.status !== 'finished' || m.homeScore == null || m.awayScore == null) continue
    const home = String(idOf(m.homeTeam)) === String(stint.teamId)
    if (!home && String(idOf(m.awayTeam)) !== String(stint.teamId)) continue
    const day = toDay(m.kickoff)
    if (!day || day < stint.start || (stint.end && day >= stint.end)) continue
    const f = home ? m.homeScore : m.awayScore
    const a = home ? m.awayScore : m.homeScore
    const c = comps.get(Number(idOf(m.competition)))
    const win = typeof c?.pointsWin === 'number' ? c.pointsWin : 3
    const draw = typeof c?.pointsDraw === 'number' ? c.pointsDraw : 1
    const side = home ? rec.home : rec.away
    for (const s of [rec, side]) {
      s.p++
      if (f > a) s.w++
      else if (f === a) s.d++
      else s.l++
    }
    rec.gf += f
    rec.ga += a
    if (a === 0) rec.cs++
    rec.pts += f > a ? win : f === a ? draw : 0
    const cid = Number(idOf(m.competition))
    if (c?.format === 'league') compIds.add(cid)
  }
  const before = stint.end ? Date.parse(`${stint.end}T00:00:00+03:00`) : Date.now() + 86400000
  const key = stint.team.trim().toLowerCase()
  const finishes: Tenure['finishes'] = []
  for (const cid of compIds) {
    const c = comps.get(cid)
    const p = positionAt(leagueMatches, cid, key, before, c?.pointsWin ?? 3, c?.pointsDraw ?? 1)
    if (p) finishes.push({ competition: String(c?.name ?? ''), pos: p.pos, of: p.of })
  }
  return { stint, rec, ppg: rec.p ? Math.round((rec.pts / rec.p) * 100) / 100 : null, finishes }
}
