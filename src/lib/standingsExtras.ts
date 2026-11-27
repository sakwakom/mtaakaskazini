/**
 * standingsExtras.ts
 * Pure helper for the Standings tab (no database). Given a competition record, its flattened matches and the
 * tables already built, it returns:
 *   views     the same tables, plus a zero-played row for every ENTERED team that has no match yet
 *             (League view, and only when the competition has a single, ungrouped table)
 *   statuses  where each team stands (qualified, out, champion, runner-up, tbc), keyed by lower-case team name,
 *             from teamStatus.ts. Empty for plain leagues (rule none) unless an admin marked a team eliminated.
 * Entered teams come from comp.entryTeams (team objects), else the older comp.entries rows. They arrive as
 * objects when the competition is loaded at depth 1; plain ids are ignored. Never throws: on any problem it
 * returns the tables untouched and no statuses, so the page looks exactly as it did before.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { teamStatuses, type StatusMatch, type StatusOverride } from './teamStatus'
import type { EliminationRule } from './rounds'
import { rugbyOptsOf } from './rugbyStandings'
import { rugbyRanker } from './teamStatusRugby'
import { footballRanker } from './teamStatusFootball'

export type StatusInfo = { status: string; reason: string; outRound: string | null }

const key = (s: unknown) => String(s ?? '').trim().toLowerCase()
const namesOf = (t: any): string[] =>
  t && typeof t === 'object' ? [t.name, t.displayName].filter(Boolean).map((x: any) => String(x).trim()) : []

/** Every entered team, each as a list of the names it may be written under (first = the one shown). */
export function enteredTeams(comp: any): string[][] {
  const picked: any[] = Array.isArray(comp?.entryTeams) ? comp.entryTeams : []
  const rows: any[] = Array.isArray(comp?.entries) ? comp.entries.map((e: any) => e?.team) : []
  const src = picked.some((t) => t && typeof t === 'object') ? picked : rows
  return src.map(namesOf).filter((n) => n.length > 0)
}

const zeroRow = (team: string) => ({ team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0 })

export function padEntered<T>(views: T, entered: string[][]): T {
  const v: any = views
  if (!v || !Array.isArray(v.league) || !entered.length) return views
  const league: any[] = v.league
  if (league.length > 1 || (league[0] && String(league[0].group ?? '').trim() !== '')) return views
  const rows: any[] = league[0]?.rows ?? []
  const have = new Set(rows.map((r) => key(r.team)))
  const extra: any[] = []
  for (const names of entered) {
    if (names.some((n) => have.has(key(n)))) continue
    names.forEach((n) => have.add(key(n)))
    extra.push(zeroRow(names[0]))
  }
  if (!extra.length) return views
  extra.sort((a, b) => a.team.localeCompare(b.team))
  return { ...v, league: [{ group: '', rows: [...rows, ...extra] }] } as T
}

const overridesOf = (comp: any): StatusOverride[] =>
  (Array.isArray(comp?.entries) ? comp.entries : [])
    .filter((e: any) => e?.eliminated && e?.team && typeof e.team === 'object' && e.team.name)
    .map((e: any) => ({ team: String(e.team.name), eliminated: true, outRound: e.outRound ?? null }))

export function standingsExtras<T>(comp: any, matches: any[], views: T): { views: T; statuses: Record<string, StatusInfo> } {
  let padded = views
  try {
    const entered = enteredTeams(comp)
    padded = padEntered(views, entered)
    const rule = (['none', 'single-elimination', 'stage-then-knockout'].includes(comp?.eliminationRule)
      ? comp.eliminationRule
      : 'none') as EliminationRule
    const overrides = overridesOf(comp)
    if (rule === 'none' && !overrides.length) return { views: padded, statuses: {} }
    const win = comp?.pointsWin ?? 3
    const draw = comp?.pointsDraw ?? 1
    const ro = rugbyOptsOf(comp)
    const list = teamStatuses({
      rule,
      teams: entered.map((n) => n[0]),
      matches: (matches ?? []) as StatusMatch[],
      qualifyPlaces: comp?.qualifyPlaces ?? null,
      extraQualifiers: comp?.extraQualifiers ?? null,
      stageMeetings: comp?.stageMeetings ?? null,
      overrides,
      rank: ro ? rugbyRanker(win, draw, ro) : footballRanker(win, draw),
    })
    const statuses: Record<string, StatusInfo> = {}
    for (const s of list) if (s.status !== 'active') statuses[key(s.team)] = { status: s.status, reason: s.reason, outRound: s.outRound }
    return { views: padded, statuses }
  } catch {
    return { views: padded, statuses: {} }
  }
}
