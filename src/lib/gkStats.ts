/**
 * gkStats.ts
 * Goalkeeper table from lineups: every goalkeeper who STARTED a finished match (the starting player
 * with position GK in that side's lineup): games started, clean sheets, goals conceded and clean
 * sheet share. A match with no lineup for a side is skipped; a substitute goalkeeper is not
 * counted. byGroup() builds the top scorers and the goalkeeper table separately for each group
 * (zone), so zones of one league never share a list.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { eventsOf, topScorers } from './standings'

export type Keeper = {
  name: string
  team: string
  games: number
  cs: number
  conceded: number
  csPct: number
  group?: string
}

export function gkTable(matches: any[], lineups: any[]): Keeper[] {
  const byMatch = new Map<string, any>(matches.map((m) => [String(m.id), m]))
  const map = new Map<string, Keeper>()
  for (const l of lineups) {
    const m = byMatch.get(String(typeof l.match === 'object' ? l.match?.id : l.match))
    if (!m || m.status !== 'finished' || m.homeScore == null || m.awayScore == null) continue

    // The Goalkeeper is a dedicated field on the Lineup schema (`l.goalkeeper`), not in `l.starting`
    let gk = l.goalkeeper
    if (!gk || typeof gk !== 'object') {
      // Fallback for legacy lineups that might have put the GK in the starting array
      gk = (l.starting ?? [])
        .map((s: any) => s.player)
        .find((p: any) => p && typeof p === 'object' && p.position === 'GK')
    }
    
    if (!gk || typeof gk !== 'object') continue

    const home = l.side !== 'away'
    const against = home ? m.awayScore : m.homeScore
    const r = map.get(String(gk.id)) ?? {
      name: String(gk.name),
      team: String(home ? m.home : m.away),
      games: 0,
      cs: 0,
      conceded: 0,
      csPct: 0,
    }
    r.games++
    r.conceded += against
    if (against === 0) r.cs++
    map.set(String(gk.id), r)
  }
  return [...map.values()]
    .map((r) => ({ ...r, csPct: r.games ? Math.round((r.cs / r.games) * 100) : 0 }))
    .filter((r) => r.cs > 0) // <-- ADDED: Only keep goalkeepers with at least 1 clean sheet
    .sort((a, b) => b.cs - a.cs || b.games - a.games || a.name.localeCompare(b.name))
}

export function byGroup(matches: any[], lineups: any[]) {
  const key = (m: any) => String(m.group ?? '').trim()
  const groups = [...new Set(matches.map(key))].sort()
  const matchIdsByGroup = new Map<string, Set<string>>()
  for (const m of matches) {
    const g = key(m)
    if (!matchIdsByGroup.has(g)) matchIdsByGroup.set(g, new Set())
    matchIdsByGroup.get(g)!.add(String(m.id))
  }
  return {
    scorers: groups.flatMap((g) =>
      topScorers(eventsOf(matches.filter((m) => key(m) === g))).map((r) => ({ ...r, group: g })),
    ),
    keepers: groups.flatMap((g) =>
      gkTable(
        matches.filter((m) => key(m) === g),
        // only the lineups whose match is in this group
        lineups.filter((l) => {
          const id = String(typeof l.match === 'object' ? l.match?.id : l.match)
          return matchIdsByGroup.get(g)?.has(id)
        }),
      ).map((k) => ({ ...k, group: g })),
    ),
  }
}