/**
 * teamStatus.ts
 * Pure maths (no database): where does each entered team stand in a competition?
 * Statuses: active, qualified, out, runner-up, champion, tbc (to be confirmed). Computed on the fly, never stored.
 * Admin override rows (eliminated / outRound) always win.
 *
 * Rules (competition.eliminationRule):
 *   none                 leagues: nobody is eliminated (only an override can mark a team out).
 *   single-elimination   any lost tie eliminates. A level match / level aggregate needs the shoot-out fields
 *                        (homePens, awayPens); until they are entered nobody advances ("winner not entered").
 *   stage-then-knockout  the stage (league or groups) is complete only when every pair in a group met
 *                        stageMeetings times and every stage match is finished. Then the top qualifyPlaces of
 *                        each group qualify (plus extraQualifiers: the best next-placed teams across groups),
 *                        the rest are out. A tie on every criterion at the cut line is NEVER guessed: those
 *                        teams are "tbc" until an override marks enough of them out. After the stage, a lost
 *                        knockout tie = out; the Final decides champion and runner-up.
 * Placement (third-place) and side (promotion / relegation play-off) fixtures never change a status.
 * The table order comes from the injected `rank` function (football and rugby order differently).
 */
import { buildBracket } from './bracket'
import { roundKind, isStageKind, type EliminationRule } from './rounds'

export type Status = 'active' | 'qualified' | 'out' | 'runner-up' | 'champion' | 'tbc'

export type StatusMatch = {
  id: number
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  status: string
  kickoff?: string
  round?: string | null
  group?: string | null
  leg?: number | null
  homePens?: number | null
  awayPens?: number | null
  note?: string | null
}
export type StatusOverride = { team: string; eliminated?: boolean; outRound?: string | null }
export type RankedRow = { team: string; tiedWithNext?: boolean }
export type RankedGroup = { group: string; rows: RankedRow[] }
export type Ranker = (stageMatches: StatusMatch[]) => RankedGroup[]
/** Orders the next-placed team of every group against each other. Null = cannot be ranked. */
export type NextPlacedRanker = (
  candidates: { team: string; group: string }[],
  stageMatches: StatusMatch[],
) => RankedRow[] | null

export type StatusInput = {
  rule: EliminationRule
  teams: string[]
  matches: StatusMatch[]
  qualifyPlaces?: number | null
  extraQualifiers?: number | null
  stageMeetings?: number | null
  overrides?: StatusOverride[]
  rank?: Ranker
  rankNextPlaced?: NextPlacedRanker
}
export type TeamStatus = { team: string; status: Status; reason: string; outRound: string | null }

const k = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
const groupOf = (m: StatusMatch) => String(m.group ?? '').trim()
const isFinished = (m: StatusMatch) =>
  m.status === 'finished' && m.homeScore != null && m.awayScore != null

/** Splits a ranked table at the cut line. Never guesses a tie that crosses the line. */
export function cutLine(rows: RankedRow[], places: number) {
  const n = rows.length
  const p = Math.max(0, Math.min(places, n))
  const names = (a: number, b: number) => rows.slice(a, b).map((r) => r.team)
  if (p <= 0 || p >= n || !rows[p - 1].tiedWithNext) {
    return { qualified: names(0, p), tbc: [] as string[], out: names(p, n), slots: 0 }
  }
  let lo = p - 1
  while (lo > 0 && rows[lo - 1].tiedWithNext) lo--
  let hi = p
  while (hi < n - 1 && rows[hi].tiedWithNext) hi++
  return { qualified: names(0, lo), tbc: names(lo, hi + 1), out: names(hi + 1, n), slots: p - lo }
}

export function teamStatuses(inp: StatusInput): TeamStatus[] {
  const names = new Map<string, string>()
  for (const t of inp.teams) if (k(t)) names.set(k(t), String(t).trim())
  for (const m of inp.matches) {
    if (k(m.home) && !names.has(k(m.home))) names.set(k(m.home), String(m.home).trim())
    if (k(m.away) && !names.has(k(m.away))) names.set(k(m.away), String(m.away).trim())
  }
  const res = new Map<string, TeamStatus>()
  for (const [key, team] of names)
    res.set(key, { team, status: 'active', reason: '', outRound: null })
  const locked = new Set<string>()
  const put = (team: string, status: Status, reason: string, outRound: string | null = null) => {
    const r = res.get(k(team))
    if (!r || locked.has(k(team))) return
    r.status = status
    r.reason = reason
    r.outRound = status === 'out' ? outRound : null
  }

  // 1. admin overrides always win
  for (const o of inp.overrides ?? []) {
    if (!o.eliminated || !res.has(k(o.team))) continue
    put(o.team, 'out', 'Marked out by an admin', o.outRound ?? null)
    locked.add(k(o.team))
  }
  const finish = () => [...res.values()]
  if (inp.rule === 'none') return finish()

  // 2. stage (league or groups) for stage-then-knockout
  if (inp.rule === 'stage-then-knockout') {
    const stage = inp.matches.filter((m) => isStageKind(roundKind(m.round, inp.rule)))
    const byGroup = new Map<string, StatusMatch[]>()
    for (const m of stage) byGroup.set(groupOf(m), [...(byGroup.get(groupOf(m)) ?? []), m])
    const meetings = Math.max(1, inp.stageMeetings ?? 1)
    let complete = byGroup.size > 0
    for (const [g, list] of byGroup) {
      const teams = new Set<string>(list.flatMap((m) => [k(m.home), k(m.away)]))
      if (g === '') for (const t of inp.teams) if (k(t)) teams.add(k(t))
      const arr = [...teams]
      if (arr.length < 2 || list.some((m) => !isFinished(m))) {
        complete = false
        break
      }
      const met = new Map<string, number>()
      for (const m of list) {
        const pk = [k(m.home), k(m.away)].sort().join('|')
        met.set(pk, (met.get(pk) ?? 0) + 1)
      }
      for (let i = 0; i < arr.length && complete; i++)
        for (let j = i + 1; j < arr.length; j++)
          if ((met.get([arr[i], arr[j]].sort().join('|')) ?? 0) < meetings) {
            complete = false
            break
          }
      if (!complete) break
    }
    const places = inp.qualifyPlaces ?? 0
    if (!complete) {
      for (const r of res.values()) if (r.status === 'active') r.reason = 'Stage in progress'
    } else if (!inp.rank || places <= 0) {
      for (const r of res.values())
        put(r.team, 'tbc', 'Qualifying places or table order not available')
    } else {
      const groups = inp.rank(stage.filter(isFinished))
      const label = (g: string) => (g ? 'Group stage' : 'League stage')
      const extra = Math.max(0, inp.extraQualifiers ?? 0)
      const pool: { team: string; group: string }[] = []
      for (const grp of groups) {
        const g = String(grp.group ?? '').trim()
        const cut = cutLine(grp.rows, places)
        for (const t of cut.qualified) put(t, 'qualified', `Qualified from ${g || 'the table'}`)
        const open = cut.tbc.filter((t) => !locked.has(k(t)))
        if (cut.tbc.length && open.length <= cut.slots) {
          for (const t of open)
            put(t, 'qualified', `Qualified from ${g || 'the table'} (tie settled by an admin)`)
        } else {
          for (const t of open) put(t, 'tbc', 'Level on every criterion at the cut line')
        }
        cut.out.forEach((t, i) => {
          if (i === 0 && extra > 0 && groups.length > 1) pool.push({ team: t, group: g })
          else put(t, 'out', 'Missed the cut', label(g))
        })
      }
      if (pool.length) {
        const ranked =
          extra > 0 ? (inp.rankNextPlaced?.(pool, stage.filter(isFinished)) ?? null) : null
        if (!ranked) {
          for (const c of pool) put(c.team, 'tbc', 'Best next-placed teams cannot be ranked yet')
        } else {
          const cut = cutLine(ranked, extra)
          for (const t of cut.qualified) put(t, 'qualified', 'Qualified as a best next-placed team')
          const open = cut.tbc.filter((t) => !locked.has(k(t)))
          if (cut.tbc.length && open.length <= cut.slots) {
            for (const t of open)
              put(t, 'qualified', 'Qualified as a best next-placed team (tie settled by an admin)')
          } else for (const t of open) put(t, 'tbc', 'Level on every criterion at the cut line')
          for (const t of cut.out) put(t, 'out', 'Missed the cut', 'Group stage')
        }
      }
    }
  }

  // 3. knockout ties (single-elimination and stage-then-knockout)
  const ko = inp.matches.filter((m) => roundKind(m.round, inp.rule) === 'knockout')
  const b = buildBracket(ko)
  for (const s of b.stages)
    for (const m of s.matches) {
      if (!m.winner) continue // undecided, or level with no shoot-out entered: nobody advances
      const loser = k(m.winner) === k(m.home) ? m.away : m.home
      if (s.key === 'final') {
        put(m.winner, 'champion', 'Won the final')
        put(loser, 'runner-up', 'Lost the final')
      } else if (res.get(k(loser))?.status !== 'out') {
        put(loser, 'out', `Lost in the ${s.label}`, s.label)
      }
    }
  return finish()
}
