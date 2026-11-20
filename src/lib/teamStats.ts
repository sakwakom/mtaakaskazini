/**
 * teamStats.ts
 * Pure maths (no database) for team statistics from finished matches with their events. teamTotals()
 * gives each team's goals for and against, clean sheets, penalties won (penalties taken, scored or
 * missed), penalties conceded (taken by the opponent), yellow cards, red cards (red plus second
 * yellow) and own goals (by its own players). top() takes the first n of a ranking. scorelines()
 * counts results winner-score first ("2-1"; a draw is "1-1"); teamScorelines() counts one team's
 * results from its own side ("0-1" is a 1-0 defeat). quarters() counts goals by match minute
 * (1-22, 23-45, 46-67, 68+) and reports goals with no minute. nationalCounters() gives days since a
 * national team's last match of each kind, reading the competition name for friendlies, qualifiers,
 * AFCON and World Cup matches.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
const done = (m: any) => m.status === 'finished' && m.homeScore != null && m.awayScore != null

export type TeamRow = {
  team: string
  played: number
  gf: number
  ga: number
  cs: number
  pensWon: number
  pensConceded: number
  yellow: number
  red: number
  ownGoals: number
}
export type StatKey =
  | 'cs'
  | 'pensConceded'
  | 'pensWon'
  | 'yellow'
  | 'red'
  | 'ownGoals'
  | 'gf'
  | 'ga'

export function teamTotals(matches: any[]): TeamRow[] {
  const map = new Map<string, TeamRow>()
  const row = (name: string) => {
    const k = key(name)
    let r = map.get(k)
    if (!r) {
      r = {
        team: String(name).trim(),
        played: 0,
        gf: 0,
        ga: 0,
        cs: 0,
        pensWon: 0,
        pensConceded: 0,
        yellow: 0,
        red: 0,
        ownGoals: 0,
      }
      map.set(k, r)
    }
    return r
  }
  for (const m of matches.filter(done)) {
    const h = row(m.home)
    const a = row(m.away)
    h.played++
    a.played++
    h.gf += Number(m.homeScore)
    h.ga += Number(m.awayScore)
    a.gf += Number(m.awayScore)
    a.ga += Number(m.homeScore)
    if (Number(m.awayScore) === 0) h.cs++
    if (Number(m.homeScore) === 0) a.cs++
    for (const e of m.events ?? []) {
      if (e.team !== 'home' && e.team !== 'away') continue
      const me = e.team === 'home' ? h : a
      const other = e.team === 'home' ? a : h
      if (e.type === 'penalty' || e.type === 'penalty-missed') {
        me.pensWon++
        other.pensConceded++
      } else if (e.type === 'yellow') me.yellow++
      else if (e.type === 'red' || e.type === 'second-yellow') me.red++
      else if (e.type === 'own-goal') me.ownGoals++
    }
  }
  return [...map.values()]
}

export function ranked(rows: TeamRow[], by: StatKey, order: 'desc' | 'asc' = 'desc'): TeamRow[] {
  return [...rows].sort(
    (a, b) => (order === 'desc' ? b[by] - a[by] : a[by] - b[by]) || a.team.localeCompare(b.team),
  )
}
export const top = (rows: TeamRow[], by: StatKey, n = 5) =>
  ranked(rows, by)
    .filter((r) => r[by] > 0)
    .slice(0, n)

export function scorelines(matches: any[]): { label: string; n: number }[] {
  const map = new Map<string, number>()
  for (const m of matches.filter(done)) {
    const hi = Math.max(m.homeScore, m.awayScore)
    const lo = Math.min(m.homeScore, m.awayScore)
    map.set(`${hi}-${lo}`, (map.get(`${hi}-${lo}`) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
}

export function teamScorelines(matches: any[], team: string): { label: string; n: number }[] {
  const k = key(team)
  const map = new Map<string, number>()
  for (const m of matches.filter(done)) {
    const home = key(m.home) === k
    if (!home && key(m.away) !== k) continue
    const f = home ? m.homeScore : m.awayScore
    const a = home ? m.awayScore : m.homeScore
    map.set(`${f}-${a}`, (map.get(`${f}-${a}`) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
}

export const QUARTERS = ['1-22 min', '23-45 min', '46-67 min', '68+ min']
export function quarters(matches: any[]) {
  const n = [0, 0, 0, 0]
  let noMinute = 0
  for (const m of matches.filter(done))
    for (const e of m.events ?? []) {
      if (e.type !== 'goal' && e.type !== 'penalty' && e.type !== 'own-goal') continue
      if (typeof e.minute !== 'number') {
        noMinute++
        continue
      }
      n[e.minute <= 22 ? 0 : e.minute <= 45 ? 1 : e.minute <= 67 ? 2 : 3]++
    }
  return { rows: QUARTERS.map((label, i) => ({ label, n: n[i] })), noMinute }
}

const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const diff = (a: string, b: string) =>
  Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86400000)

export type Counter = { label: string; days: number | null; on: string; vs: string; score: string }

export function nationalCounters(matches: any[], team: string, today: string): Counter[] {
  const k = key(team)
  const mine = matches
    .filter((m) => done(m) && (key(m.home) === k || key(m.away) === k))
    .sort((a, b) => String(b.kickoff).localeCompare(String(a.kickoff)))
  const res = (m: any) => {
    const home = key(m.home) === k
    const f = home ? m.homeScore : m.awayScore
    const a = home ? m.awayScore : m.homeScore
    return f > a ? 'W' : f < a ? 'L' : 'D'
  }
  const comp = (m: any) => (m.competition && typeof m.competition === 'object' ? m.competition : {})
  const name = (m: any) => String(comp(m).name ?? '')
  const find = (label: string, pred: (m: any) => boolean): Counter => {
    const m = mine.find(pred)
    return m
      ? {
          label,
          days: diff(dayOf(m.kickoff), today),
          on: dayOf(m.kickoff),
          vs: key(m.home) === k ? m.away : m.home,
          score: `${m.homeScore}-${m.awayScore}`,
        }
      : { label, days: null, on: '', vs: '', score: '' }
  }
  return [
    find('Last match of any kind', () => true),
    find('Last win', (m) => res(m) === 'W'),
    find('Last loss', (m) => res(m) === 'L'),
    find('Last friendly', (m) => comp(m).format === 'friendly'),
    find('Last tournament match', (m) => comp(m).format === 'tournament'),
    find('Last qualifier', (m) => /qualif/i.test(name(m))),
    find('Last AFCON qualifier or finals match', (m) =>
      /afcon|africa cup of nations/i.test(name(m)),
    ),
    find('Last World Cup qualifier or finals match', (m) => /world cup/i.test(name(m))),
  ]
}

/** Rugby discipline: penalties conceded and handling errors per match, plus cards. Teams need 3 finished matches. */
export function rugbyDiscipline(matches: any[]) {
  type R = { team: string; played: number; pens: number; errors: number; errorMatches: number; cards: number }
  const map = new Map<string, R>()
  const row = (n: string): R => {
    const k = key(n)
    let r = map.get(k)
    if (!r) map.set(k, (r = { team: String(n).trim(), played: 0, pens: 0, errors: 0, errorMatches: 0, cards: 0 }))
    return r
  }
  const entered = (m: any, k: string) => {
    const r = (Array.isArray(m.teamStats) ? m.teamStats : []).find((x: any) => x.key === k)
    return r && (r.home != null || r.away != null) ? r : null
  }
  for (const m of matches.filter(done)) {
    const h = row(m.home)
    const a = row(m.away)
    h.played++
    a.played++
    const p = entered(m, 'penalties-conceded')
    const he = entered(m, 'handling-errors')
    if (p) {
      h.pens += p.home ?? 0
      a.pens += p.away ?? 0
    }
    if (he) {
      h.errors += he.home ?? 0
      a.errors += he.away ?? 0
      h.errorMatches++
      a.errorMatches++
    }
    for (const e of m.events ?? []) {
      if (e.team !== 'home' && e.team !== 'away') continue
      const me = e.team === 'home' ? h : a
      const other = e.team === 'home' ? a : h
      if (!p && (e.type === 'penalty' || e.type === 'penalty-missed')) other.pens++
      if (e.type === 'yellow' || e.type === 'red' || e.type === 'second-yellow') me.cards++
    }
  }
  const r1 = (n: number) => Math.round(n * 10) / 10
  return [...map.values()]
    .filter((r) => r.played >= 3)
    .map((r) => ({
      ...r,
      pensPer: r1(r.pens / r.played),
      errPer: r.errorMatches >= 3 ? r1(r.errors / r.errorMatches) : null,
    }))
    .sort((x, y) => y.pensPer - x.pensPer || x.team.localeCompare(y.team))
}
/** Players who missed a penalty (football and hockey), most misses first. A linked squad player is counted by id. */
export function penaltyMissers(matches: any[]): { name: string; team: string; count: number }[] {
  const map = new Map<string, { name: string; team: string; count: number }>()
  for (const m of matches.filter(done))
    for (const e of m.events ?? []) {
      if (e.type !== 'penalty-missed' || (e.team !== 'home' && e.team !== 'away')) continue
      const ref = e.playerRef && typeof e.playerRef === 'object' ? e.playerRef : null
      const name = String(ref?.name ?? e.player ?? '').trim()
      if (!name) continue
      const team = String(e.team === 'home' ? m.home : m.away).trim()
      const k = ref ? `ref:${ref.id}` : `txt:${key(name)}|${key(team)}`
      const r = map.get(k) ?? { name, team, count: 0 }
      r.count++
      map.set(k, r)
    }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}