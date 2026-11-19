/**
 * teamResults.ts
 * For each team in a competition's matches: its finished results split into wins, draws and losses,
 * each with the date, opponent, home or away, score from the team's side and round. Keyed by lower-case
 * team name. Pure maths, no database.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Res = { date: string; opp: string; home: boolean; score: string; round: string }
export type TeamRes = { w: Res[]; d: Res[]; l: Res[] }
const key = (s: unknown) => String(s ?? '').trim().toLowerCase()

export function teamResults(matches: any[]): Record<string, TeamRes> {
  const out: Record<string, TeamRes> = {}
  const sorted = [...matches].sort((a, b) => String(a.kickoff).localeCompare(String(b.kickoff)))
  for (const m of sorted) {
    if (m.status !== 'finished' || m.homeScore == null || m.awayScore == null) continue
    const date = new Date(m.kickoff).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
    for (const home of [true, false]) {
      const me = key(home ? m.home : m.away)
      const f = Number(home ? m.homeScore : m.awayScore)
      const a = Number(home ? m.awayScore : m.homeScore)
      if (!out[me]) out[me] = { w: [], d: [], l: [] }
      const r = f > a ? out[me].w : f === a ? out[me].d : out[me].l
      r.push({ date, opp: String(home ? m.away : m.home), home, score: `${f}-${a}`, round: String(m.round ?? '') })
    }
  }
  return out
}