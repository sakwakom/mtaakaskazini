/**
 * scoreStats.ts
 * Pure maths for the Scorelines tab, from a competition's matches.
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

export function toTeamGoals(items: { team: string; minute: number }[]) {
  const map = new Map<string, { teamName: string; goalsByInterval: number[]; total: number }>()
  for (const item of items) {
    const teamName = String(item.team ?? 'Unknown').trim()
    const e = map.get(teamName) ?? { teamName, goalsByInterval: [0, 0, 0, 0], total: 0 }
    let idx = 3
    if (item.minute <= 22) idx = 0
    else if (item.minute <= 45) idx = 1
    else if (item.minute <= 67) idx = 2
    e.goalsByInterval[idx]++
    e.total++
    map.set(teamName, e)
  }
  return [...map.values()].sort((a, b) => b.total - a.total)
}

export type GameStateRow = {
  team: string
  w: number
  d: number
  l: number
  wPct: number
  dPct: number
  lPct: number
  total: number
}

export function gameStateDurations(matches: any[]): GameStateRow[] {
  const byTeam = new Map<string, { team: string; w: number; d: number; l: number; total: number }>()
  for (const m of matches.filter(played)) {
    const g = goals(m)
    let h = 0,
      a = 0,
      prevMin = 0
    const endMin = m.abandonedAt ?? 90
    const addTime = (min: number) => {
      const duration = Math.min(min, endMin) - prevMin
      if (duration <= 0) return
      const homeTeam = String(m.home).trim()
      const awayTeam = String(m.away).trim()
      const homeE = byTeam.get(key(homeTeam)) ?? { team: homeTeam, w: 0, d: 0, l: 0, total: 0 }
      const awayE = byTeam.get(key(awayTeam)) ?? { team: awayTeam, w: 0, d: 0, l: 0, total: 0 }
      if (h > a) {
        homeE.w += duration
        awayE.l += duration
      } else if (a > h) {
        homeE.l += duration
        awayE.w += duration
      } else {
        homeE.d += duration
        awayE.d += duration
      }
      homeE.total += duration
      awayE.total += duration
      byTeam.set(key(homeTeam), homeE)
      byTeam.set(key(awayTeam), awayE)
    }
    for (const goal of g) {
      addTime(goal.minute)
      if (goal.side === 'home') h++
      else a++
      prevMin = goal.minute
    }
    addTime(endMin)
  }
  return [...byTeam.values()]
    .map((t) => ({
      ...t,
      wPct: t.total > 0 ? Math.round((t.w / t.total) * 100) : 0,
      dPct: t.total > 0 ? Math.round((t.d / t.total) * 100) : 0,
      lPct: t.total > 0 ? Math.round((t.l / t.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total)
}

export function topTeamsByGameState(durations: GameStateRow[]) {
  const topW = [...durations].sort((a, b) => b.w - a.w)[0]
  const topD = [...durations].sort((a, b) => b.d - a.d)[0]
  const topL = [...durations].sort((a, b) => b.l - a.l)[0]
  return {
    winning: topW ? `${topW.team} (${topW.w} mins)` : '-',
    drawing: topD ? `${topD.team} (${topD.d} mins)` : '-',
    losing: topL ? `${topL.team} (${topL.l} mins)` : '-',
  }
}

export function toConcedingGoals(matches: any[]) {
  const map = new Map<string, { teamName: string; goalsByInterval: number[]; total: number }>()
  for (const m of matches.filter(played)) {
    const g = goals(m)
    for (const item of g) {
      const concedingTeamName = String(item.side === 'home' ? m.away : m.home).trim()
      const e = map.get(concedingTeamName) ?? {
        teamName: concedingTeamName,
        goalsByInterval: [0, 0, 0, 0],
        total: 0,
      }
      let idx = 3
      if (item.minute <= 22) idx = 0
      else if (item.minute <= 45) idx = 1
      else if (item.minute <= 67) idx = 2
      e.goalsByInterval[idx]++
      e.total++
      map.set(concedingTeamName, e)
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total)
}

export function comebacks(matches: any[]) {
  const by = new Map<string, { team: string; points: number; times: number }>()
  for (const m of matches.filter(played)) {
    const g = goals(m)
    if (!g.length) continue
    let h = 0,
      a = 0,
      homeTrailed = false,
      awayTrailed = false
    for (const x of g) {
      if (x.side === 'home') h++
      else a++
      if (a > h) homeTrailed = true
      if (h > a) awayTrailed = true
    }
    for (const home of [true, false]) {
      if (!(home ? homeTrailed : awayTrailed)) continue
      const f = home ? m.homeScore : m.awayScore
      const o = home ? m.awayScore : m.homeScore
      if (f < o) continue
      const name = String(home ? m.home : m.away).trim()
      const e = by.get(key(name)) ?? { team: name, points: 0, times: 0 }
      e.points += f === o ? 1 : 3
      e.times++
      by.set(key(name), e)
    }
  }
  return [...by.values()].sort((a, b) => b.points - a.points || b.times - a.times)
}

export function firstGoalTiming(matches: any[]) {
  const buckets = [0, 0, 0, 0, 0, 0]
  for (const m of matches.filter(played)) {
    const g = goals(m)
    if (!g.length) continue
    const min = g[0].minute
    if (min <= 15) buckets[0]++
    else if (min <= 30) buckets[1]++
    else if (min <= 45) buckets[2]++
    else if (min <= 60) buckets[3]++
    else if (min <= 75) buckets[4]++
    else buckets[5]++
  }
  return [
    { label: '0-15', value: buckets[0] },
    { label: '16-30', value: buckets[1] },
    { label: '31-45', value: buckets[2] },
    { label: '46-60', value: buckets[3] },
    { label: '61-75', value: buckets[4] },
    { label: '76+', value: buckets[5] },
  ]
}

export function matchVolatility(matches: any[]) {
  let zero = 0,
    one = 0,
    twoPlus = 0
  for (const m of matches.filter(played)) {
    const g = goals(m)
    let h = 0,
      a = 0,
      leadChanges = 0,
      currentLead: 'tie' | 'home' | 'away' = 'tie'
    for (const x of g) {
      if (x.side === 'home') h++
      else a++
      const newLead = h > a ? 'home' : a > h ? 'away' : 'tie'
      if (newLead !== currentLead && newLead !== 'tie') leadChanges++
      currentLead = newLead
    }
    if (leadChanges === 0) zero++
    else if (leadChanges === 1) one++
    else twoPlus++
  }
  return [
    { label: '0 Lead Changes', value: zero },
    { label: '1 Lead Change', value: one },
    { label: '2+ Lead Changes', value: twoPlus },
  ]
}

export function overUnder25(matches: any[]) {
  let over = 0,
    under = 0
  for (const m of matches.filter(played)) {
    if (m.homeScore + m.awayScore > 2.5) over++
    else under++
  }
  return [
    { label: 'Over 2.5 Goals', value: over },
    { label: 'Under 2.5 Goals', value: under },
  ]
}

export function winningMargins(matches: any[]) {
  let one = 0,
    two = 0,
    three = 0,
    draw = 0
  for (const m of matches.filter(played)) {
    const diff = Math.abs(m.homeScore - m.awayScore)
    if (diff === 0) draw++
    else if (diff === 1) one++
    else if (diff === 2) two++
    else three++
  }
  return [
    { label: 'Draws', value: draw },
    { label: '1-Goal Margin', value: one },
    { label: '2-Goal Margin', value: two },
    { label: '3+ Goal Margin', value: three },
  ]
}

export function homeAwayGoals(matches: any[]) {
  const by = new Map<string, { team: string; home: number; away: number; total: number }>()
  let totalHome = 0
  let totalAway = 0

  for (const m of matches.filter(played)) {
    const hName = String(m.home).trim()
    const aName = String(m.away).trim()

    totalHome += m.homeScore
    totalAway += m.awayScore

    const hE = by.get(key(hName)) ?? { team: hName, home: 0, away: 0, total: 0 }
    hE.home += m.homeScore
    hE.total += m.homeScore
    by.set(key(hName), hE)

    const aE = by.get(key(aName)) ?? { team: aName, home: 0, away: 0, total: 0 }
    aE.away += m.awayScore
    aE.total += m.awayScore
    by.set(key(aName), aE)
  }

  const teams = [...by.values()]

  return {
    homeRankings: [...teams].sort((a, b) => b.home - a.home),
    awayRankings: [...teams].sort((a, b) => b.away - a.away),
    totalHome,
    totalAway,
  }
}

export function lateDrama(matches: any[], min = 3) {
  const by = new Map<string, { team: string; goals: number }>()
  for (const m of matches.filter(played)) {
    for (const g of goals(m)) {
      if (g.minute >= 85) {
        const name = String(g.side === 'home' ? m.home : m.away).trim()
        const e = by.get(key(name)) ?? { team: name, goals: 0 }
        e.goals++
        by.set(key(name), e)
      }
    }
  }
  return [...by.values()].filter((r) => r.goals >= min).sort((a, b) => b.goals - a.goals)
}

export function cleanSheetVsFailedToScore(matches: any[], min = 3) {
  const by = new Map<string, { team: string; cs: number; fts: number }>()
  for (const m of matches.filter(played)) {
    for (const home of [true, false]) {
      const name = String(home ? m.home : m.away).trim()
      const gf = home ? m.homeScore : m.awayScore
      const ga = home ? m.awayScore : m.homeScore
      const e = by.get(key(name)) ?? { team: name, cs: 0, fts: 0 }
      if (ga === 0) e.cs++
      if (gf === 0) e.fts++
      by.set(key(name), e)
    }
  }
  return [...by.values()].filter((r) => r.cs + r.fts > 0).sort((a, b) => b.cs - a.cs)
}
