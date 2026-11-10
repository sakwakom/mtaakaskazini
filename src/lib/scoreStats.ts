/**
 * scoreStats.ts
 * Pure maths for the Scorelines tab, from a competition's matches. Walkovers are left out of every
 * scoreline figure (the awarded score is not a real result). scorelineList() groups finished matches by
 * score (winner first) with the fixtures behind each. topByKind() the 3 most common win or draw scores.
 * firstGoal() gives, per team, the share of wins, draws and losses when it scored first (from goal
 * events with a minute; own goals credit the other side). btts() the share of a team's matches where
 * both teams scored. dropped() points lost after leading at any moment (draw 2, loss 3). cumulative()
 * total goals by round in date order. teamGoals() goals for and against per team. specials() counts and
 * team tallies of walkovers and abandoned matches. goalMinutes() every timed goal.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
const played = (m: any) =>
  m.status === 'finished' &&
  m.homeScore != null &&
  m.awayScore != null &&
  m.resultType !== 'walkover'
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const GOALS = ['goal', 'penalty', 'own-goal']

/** Goals in order as [side credited, minute], timed goals only. */
function goals(m: any): { side: 'home' | 'away'; minute: number }[] {
  const out: { side: 'home' | 'away'; minute: number }[] = []
  for (const e of Array.isArray(m.events) ? m.events : []) {
    if (
      !GOALS.includes(e.type) ||
      (e.team !== 'home' && e.team !== 'away') ||
      typeof e.minute !== 'number'
    )
      continue
    out.push({
      side: e.type === 'own-goal' ? (e.team === 'home' ? 'away' : 'home') : e.team,
      minute: e.minute,
    })
  }
  return out.sort((a, b) => a.minute - b.minute)
}

export type SL = { label: string; kind: 'W' | 'D'; n: number; fixtures: string[] }
export function scorelineList(matches: any[]): SL[] {
  const map = new Map<string, SL>()
  for (const m of matches.filter(played)) {
    const hi = Math.max(m.homeScore, m.awayScore),
      lo = Math.min(m.homeScore, m.awayScore)
    const label = `${hi}-${lo}`
    const e = map.get(label) ?? { label, kind: hi === lo ? 'D' : 'W', n: 0, fixtures: [] }
    e.n++
    e.fixtures.push(`${m.home} ${m.homeScore}-${m.awayScore} ${m.away} (${day(m.kickoff)})`)
    map.set(label, e)
  }
  return [...map.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
}
export const topByKind = (list: SL[], kind: 'W' | 'D', n = 3) =>
  list.filter((s) => s.kind === kind).slice(0, n)

const outcome = (f: number, a: number): 'w' | 'd' | 'l' => (f > a ? 'w' : f === a ? 'd' : 'l')

export function firstGoal(matches: any[], min = 3) {
  const by = new Map<string, { team: string; w: number; d: number; l: number }>()
  let untimed = 0
  for (const m of matches.filter(played)) {
    const g = goals(m)
    if (!g.length) {
      if (m.homeScore + m.awayScore > 0) untimed++
      continue
    }
    const home = g[0].side === 'home'
    const name = String(home ? m.home : m.away).trim()
    const e = by.get(key(name)) ?? { team: name, w: 0, d: 0, l: 0 }
    e[outcome(home ? m.homeScore : m.awayScore, home ? m.awayScore : m.homeScore)]++
    by.set(key(name), e)
  }
  const rows = [...by.values()].map((r) => ({ ...r, n: r.w + r.d + r.l })).filter((r) => r.n >= min)
  return { rows: rows.sort((a, b) => b.w / b.n - a.w / a.n || b.n - a.n), untimed }
}

export function btts(matches: any[], min = 3) {
  const by = new Map<string, { team: string; n: number; both: number }>()
  for (const m of matches.filter(played))
    for (const home of [true, false]) {
      const name = String(home ? m.home : m.away).trim()
      const e = by.get(key(name)) ?? { team: name, n: 0, both: 0 }
      e.n++
      if (m.homeScore > 0 && m.awayScore > 0) e.both++
      by.set(key(name), e)
    }
  return [...by.values()]
    .filter((r) => r.n >= min)
    .map((r) => ({ ...r, pct: Math.round((r.both / r.n) * 100) }))
    .sort((a, b) => b.pct - a.pct || b.n - a.n)
}

export function dropped(matches: any[]) {
  const by = new Map<string, { team: string; points: number; times: number }>()
  for (const m of matches.filter(played)) {
    const g = goals(m)
    let h = 0,
      a = 0,
      ledHome = false,
      ledAway = false
    for (const x of g) {
      if (x.side === 'home') h++
      else a++
      if (h > a) ledHome = true
      if (a > h) ledAway = true
    }
    for (const home of [true, false]) {
      if (!(home ? ledHome : ledAway)) continue
      const f = home ? m.homeScore : m.awayScore,
        o = home ? m.awayScore : m.homeScore
      if (f > o) continue
      const name = String(home ? m.home : m.away).trim()
      const e = by.get(key(name)) ?? { team: name, points: 0, times: 0 }
      e.points += f === o ? 2 : 3
      e.times++
      by.set(key(name), e)
    }
  }
  return [...by.values()].sort((a, b) => b.points - a.points || b.times - a.times)
}

export function cumulative(matches: any[]) {
  const by = new Map<string, { round: string; ms: number; goals: number }>()
  for (const m of matches.filter(played)) {
    const r = String(m.round ?? '').trim() || 'No round set'
    const e = by.get(r) ?? { round: r, ms: Infinity, goals: 0 }
    e.ms = Math.min(e.ms, Date.parse(m.kickoff))
    e.goals += m.homeScore + m.awayScore
    by.set(r, e)
  }
  let run = 0
  return [...by.values()]
    .sort((a, b) => a.ms - b.ms)
    .map((r) => ({ round: r.round, goals: r.goals, total: (run += r.goals) }))
}

export function teamGoals(matches: any[], min = 3) {
  const by = new Map<string, { team: string; n: number; gf: number; ga: number }>()
  for (const m of matches.filter(played))
    for (const home of [true, false]) {
      const name = String(home ? m.home : m.away).trim()
      const e = by.get(key(name)) ?? { team: name, n: 0, gf: 0, ga: 0 }
      e.n++
      e.gf += home ? m.homeScore : m.awayScore
      e.ga += home ? m.awayScore : m.homeScore
      by.set(key(name), e)
    }
  return [...by.values()].filter((r) => r.n >= min)
}

export function specials(matches: any[]) {
  const list = matches.filter(
    (m) => m.status === 'finished' && (m.resultType === 'walkover' || m.resultType === 'abandoned'),
  )
  const teams = (type: string) => {
    const by = new Map<string, { label: string; value: number }>()
    for (const m of list.filter((x) => x.resultType === type))
      for (const n of [m.home, m.away]) {
        const e = by.get(key(n)) ?? { label: String(n).trim(), value: 0 }
        e.value++
        by.set(key(n), e)
      }
    return [...by.values()].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
  }
  return {
    walkovers: list.filter((m) => m.resultType === 'walkover').length,
    abandoned: list.filter((m) => m.resultType === 'abandoned').length,
    walkoverTeams: teams('walkover'),
    abandonedTeams: teams('abandoned'),
    list: list.map(
      (m) =>
        `${m.home} ${m.homeScore ?? ''}-${m.awayScore ?? ''} ${m.away} (${day(m.kickoff)}) ${m.resultType}${m.resultReason ? `: ${m.resultReason}` : ''}`,
    ),
  }
}

export const goalMinutes = (matches: any[]) =>
  matches.filter(played).flatMap((m) => goals(m).map((g) => g.minute))

/**
 * Groups the raw goal minutes by team into 15-minute intervals for the heatmap.
 */
export function toTeamGoals(items: { team: string; minute: number }[]) {
  const map = new Map<string, { teamName: string; goalsByInterval: number[] }>()
  for (const item of items) {
    const teamName = String(item.team ?? 'Unknown').trim()
    const e = map.get(teamName) ?? { teamName, goalsByInterval: [0, 0, 0, 0, 0, 0] }

    // Calculate which of the 6 blocks the goal falls into
    const idx = Math.min(Math.max(0, Math.floor((item.minute - 1) / 15)), 5)
    e.goalsByInterval[idx]++

    map.set(teamName, e)
  }

  return [...map.values()].sort((a, b) => {
    const totalA = a.goalsByInterval.reduce((x, y) => x + y, 0)
    const totalB = b.goalsByInterval.reduce((x, y) => x + y, 0)
    return totalB - totalA
  })
}
