/**
 * standings.ts
 * Pure table maths, no database access. standings() builds tables from finished matches (points,
 * wins, goal difference, goals for, then head-to-head; one table per group). topScorers() counts
 * goals per player: a goal linked to a squad player is credited to that player, otherwise to the
 * typed name; own goals never count for the scorer. cleanSheets() counts team clean sheets from scores.
 * goalkeeperCleanSheets() counts a clean sheet for the goalkeeper who STARTED a match the side kept
 * a clean sheet in; matches with no lineup for that side are skipped, never guessed.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export type M = {
  id?: number
  home: string
  away: string
  homeScore?: number | null
  awayScore?: number | null
  status: string
  group?: string | null
}
export type StandingRow = {
  team: string
  played: number
  won: number
  drawn: number
  lost: number
  gf: number
  ga: number
  gd: number
  points: number
}
export type Ev = {
  type: string
  player: string
  team: 'home' | 'away'
  match: any
  playerRef?: any
}
export type CountRow = { name: string; team: string; count: number }
export type Lineup = { match: any; side: 'home' | 'away'; starting: { player: any }[] }

const key = (s: string) => s.trim().toLowerCase()
const done = (m: M): m is M & { homeScore: number; awayScore: number } =>
  m.status === 'finished' && m.homeScore != null && m.awayScore != null

/**
 * Calculates Head-to-Head between two teams.
 * Returns negative if Team A wins, positive if Team B wins, 0 if tied.
 */
function getH2H(
  teamA: string,
  teamB: string,
  groupMatches: M[],
  win: number,
  draw: number,
): number {
  let ptsA = 0,
    ptsB = 0
  let gdA = 0,
    gdB = 0
  let gfA = 0,
    gfB = 0

  const h2h = groupMatches
    .filter(done) // Ensures types are narrowed to numbers for the compiler
    .filter(
      (m) =>
        (key(m.home) === key(teamA) && key(m.away) === key(teamB)) ||
        (key(m.away) === key(teamA) && key(m.home) === key(teamB)),
    )

  for (const m of h2h) {
    const isHomeA = key(m.home) === key(teamA)
    // Using non-null assertion (!) because we know done() checked it
    const scoreA = (isHomeA ? m.homeScore : m.awayScore)!
    const scoreB = (isHomeA ? m.awayScore : m.homeScore)!

    if (scoreA > scoreB) ptsA += win
    else if (scoreB > scoreA) ptsB += win
    else {
      ptsA += draw
      ptsB += draw
    }

    gdA += scoreA - scoreB
    gdB += scoreB - scoreA
    gfA += scoreA
    gfB += scoreB
  }

  // 1. Head-to-head points
  if (ptsA !== ptsB) return ptsB - ptsA
  // 2. Head-to-head goal difference
  if (gdA !== gdB) return gdB - gdA
  // 3. Head-to-head goals scored
  if (gfA !== gfB) return gfB - gfA

  return 0
}

export function standings(
  matches: M[],
  win = 3,
  draw = 1,
): { group: string; rows: StandingRow[] }[] {
  const groups = new Map<string, Map<string, StandingRow>>()

  for (const m of matches.filter(done)) {
    const g = m.group?.trim() ?? ''
    const table = groups.get(g) ?? new Map<string, StandingRow>()
    groups.set(g, table)
    const row = (name: string) => {
      const r = table.get(key(name)) ?? {
        team: name.trim(),
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        gf: 0,
        ga: 0,
        gd: 0,
        points: 0,
      }
      table.set(key(name), r)
      return r
    }
    const apply = (r: StandingRow, f: number, a: number) => {
      r.played++
      r.gf += f
      r.ga += a
      r.gd = r.gf - r.ga
      if (f > a) {
        r.won++
        r.points += win
      } else if (f === a) {
        r.drawn++
        r.points += draw
      } else r.lost++
    }
    apply(row(m.home), Number(m.homeScore), Number(m.awayScore))
    apply(row(m.away), Number(m.awayScore), Number(m.homeScore))
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, t]) => {
      // Filter matches to only this group for the H2H tiebreaker
      const groupMatches = matches.filter((m) => (m.group?.trim() ?? '') === group)

      return {
        group,
        rows: [...t.values()].sort((a, b) => {
          // 1. Points
          if (b.points !== a.points) return b.points - a.points
          // 2. Wins
          if (b.won !== a.won) return b.won - a.won
          // 3. Goal Difference
          if (b.gd !== a.gd) return b.gd - a.gd
          // 4. Goals For
          if (b.gf !== a.gf) return b.gf - a.gf

          // 5. Head-to-Head
          const h2h = getH2H(a.team, b.team, groupMatches, win, draw)
          if (h2h !== 0) return h2h

          // 6. Alphabetical
          return a.team.localeCompare(b.team)
        }),
      }
    })
}

/** Goals per player. A linked squad player is credited by id; otherwise by the typed name. */
/** Flattens the events stored on matches into one list (the match is attached for team names). */
export function eventsOf(matches: any[]): Ev[] {
  return matches.flatMap((m) =>
    (m.events ?? []).map((e: any) => ({
      type: e.type,
      player: e.player ?? '',
      team: e.team,
      match: m,
      playerRef: e.playerRef && typeof e.playerRef === 'object' ? e.playerRef : null,
    })),
  )
}

/** Goals per player (goals and scored penalties only). A linked squad player is credited by id. */
export function topScorers(events: Ev[]): CountRow[] {
  const map = new Map<string, CountRow>()
  for (const e of events) {
    if (e.type !== 'goal' && e.type !== 'penalty') continue
    const team =
      e.match && typeof e.match === 'object'
        ? ((e.team === 'home' ? e.match.home : e.match.away) ?? '')
        : ''
    const linked = e.playerRef && typeof e.playerRef === 'object' ? e.playerRef : null
    const name = linked ? linked.name : e.player
    const k = linked ? `ref:${linked.id}` : `txt:${key(e.player)}|${key(team)}`
    const r = map.get(k) ?? { name, team, count: 0 }
    r.count++
    map.set(k, r)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/** Team clean sheets: a finished match where the other side scored nothing. */
export function cleanSheets(matches: M[]): CountRow[] {
  const map = new Map<string, CountRow>()
  const add = (team: string) => {
    const r = map.get(key(team)) ?? { name: team.trim(), team: '', count: 0 }
    r.count++
    map.set(key(team), r)
  }
  for (const m of matches.filter(done)) {
    if (Number(m.awayScore) === 0) add(m.home)
    if (Number(m.homeScore) === 0) add(m.away)
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

/**
 * Goalkeeper clean sheets. For each finished match where a side kept a clean sheet, the goalkeeper
 * is the starting eleven player with position GK in that side's lineup. A match with no lineup for
 * that side is skipped (it is not guessed). Matches are keyed by id so the same match is counted once.
 */
export function goalkeeperCleanSheets(
  matches: (M & { id: number })[],
  lineups: Lineup[],
): CountRow[] {
  const gkByMatchSide = new Map<string, any>()
  for (const l of lineups) {
    const matchId = typeof l.match === 'object' ? l.match?.id : l.match
    const gk = l.starting
      .map((s) => s.player)
      .find((p) => p && typeof p === 'object' && p.position === 'GK')
    if (gk) gkByMatchSide.set(`${matchId}|${l.side}`, gk)
  }

  const map = new Map<string, CountRow>()
  const add = (gk: any, team: string) => {
    const k = `gk:${gk.id}`
    const r = map.get(k) ?? { name: gk.name, team, count: 0 }
    r.count++
    map.set(k, r)
  }
  for (const m of matches.filter(done)) {
    if (Number(m.awayScore) === 0) {
      const gk = gkByMatchSide.get(`${m.id}|home`)
      if (gk) add(gk, m.home)
    }
    if (Number(m.homeScore) === 0) {
      const gk = gkByMatchSide.get(`${m.id}|away`)
      if (gk) add(gk, m.away)
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
