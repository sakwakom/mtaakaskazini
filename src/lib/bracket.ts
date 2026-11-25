/**
 * bracket.ts
 * Pure knockout-bracket maths, no database access. Recognises knockout round names, orders them,
 * groups matches by stage and works out who won each tie.
 * Stages, in order: Preliminary, First, Second, Third, Fourth round, Round of 64, 32, 16,
 * Quarter-finals, Play-offs (e.g. the Kenya Cup 3rd v 6th and 4th v 5th), Semi-finals, Final. The
 * third-place match sits beside the Final. "Third round" is a round of a cup, NOT the third-place
 * match. League rounds (Gameweek, Group stage) never appear in the bracket, and neither do
 * Promotion or Relegation play-offs, which are side fixtures (they show under "Other rounds").
 * A TWO-LEGGED tie (matches with leg 1 and 2 in the same stage between the same two teams) is one
 * box: the score shown is the aggregate (away goals do not count), with the legs listed.
 * A level match or level aggregate is decided by the shoot-out / kicking competition fields
 * (homePens, awayPens). Until they are entered nobody advances: the tie says "winner not entered".
 * Older matches may still carry a "Pens x-y" result note, which is read when the fields are empty.
 * Later-round matches are linked to the earlier round only when the earlier round has exactly twice
 * as many ties (so byes are never guessed); the link is a label such as "A v B".
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export const STAGES = [
  { key: 'pre', label: 'Preliminary round', size: 0 },
  { key: 'rd1', label: 'First round', size: 0 },
  { key: 'rd2', label: 'Second round', size: 0 },
  { key: 'rd3', label: 'Third round', size: 0 },
  { key: 'rd4', label: 'Fourth round', size: 0 },
  { key: 'r64', label: 'Round of 64', size: 64 },
  { key: 'r32', label: 'Round of 32', size: 32 },
  { key: 'r16', label: 'Round of 16', size: 16 },
  { key: 'qf', label: 'Quarter-finals', size: 8 },
  { key: 'playoff', label: 'Play-offs', size: 0 },
  { key: 'sf', label: 'Semi-finals', size: 4 },
  { key: 'final', label: 'Final', size: 2 },
] as const
export type StageKey = (typeof STAGES)[number]['key'] | 'third' | 'other'

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** League rounds: Gameweek N and Group stage matchdays. They are never part of a bracket. */
export const isLeagueRound = (round: string | null | undefined) =>
  !!round && /^(gameweek|group)/.test(norm(round))

/** Maps a round label to a stage key. Returns 'other' for anything not recognised. */
export function stageOf(round: string | null | undefined): StageKey {
  if (!round) return 'other'
  const r = norm(round)
  if (/third place|3rd place|bronze/.test(r)) return 'third'
  if (/^(gameweek|group)/.test(r)) return 'other'
  if (/promotion|relegation/.test(r)) return 'other'
  if (/round of 64|last 64|r64/.test(r)) return 'r64'
  if (/round of 32|last 32|r32|1 32/.test(r)) return 'r32'
  if (/round of 16|last 16|r16|1 16/.test(r)) return 'r16'
  if (/quarter|quarters|qf/.test(r)) return 'qf'
  if (/semi|semis|sf/.test(r)) return 'sf'
  if (/^final$|^the final$|grand final/.test(r)) return 'final'
  if (/^play ?offs?$/.test(r)) return 'playoff'
  if (/^preliminary/.test(r)) return 'pre'
  if (/^first round$/.test(r)) return 'rd1'
  if (/^second round$/.test(r)) return 'rd2'
  if (/^third round$/.test(r)) return 'rd3'
  if (/^fourth round$/.test(r)) return 'rd4'
  return 'other'
}

export const isKnockout = (round: string | null | undefined) => stageOf(round) !== 'other'

export type Leg = {
  id: number
  leg: number | null
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  status: string
  kickoff: string
}

export type BracketMatch = {
  id: number
  home: string
  away: string
  homeScore: number | null // for a two-legged tie: the aggregate
  awayScore: number | null
  status: string
  kickoff: string
  note: string | null
  round: string | null
  stage: StageKey
  winner: string | null
  from: { home: string | null; away: string | null }
  legs?: Leg[]
  pensHome?: number | null
  pensAway?: number | null
  needsWinner?: boolean // level, no shoot-out entered: nobody advances
}

const key = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
const pairKey = (a: unknown, b: unknown) => [key(a), key(b)].sort().join('|')
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const isDone = (m: any) => m?.status === 'finished' && m.homeScore != null && m.awayScore != null
const pensOf = (m: any): [number, number] | null => {
  const a = num(m?.homePens)
  const b = num(m?.awayPens)
  return a !== null && b !== null ? [a, b] : null
}

/** The winner of ONE match: by score, then the shoot-out fields, then an older "Pens x-y" note. Null while undecided. */
export function winnerOf(m: any): string | null {
  if (!isDone(m)) return null
  if (m.homeScore > m.awayScore) return m.home
  if (m.awayScore > m.homeScore) return m.away
  const p = pensOf(m)
  if (p) return p[0] === p[1] ? null : p[0] > p[1] ? m.home : m.away
  const t = String(m.note ?? '').match(/pens?\s*(\d+)\s*[-\u2013]\s*(\d+)/i)
  if (!t) return null
  return Number(t[1]) === Number(t[2]) ? null : Number(t[1]) > Number(t[2]) ? m.home : m.away
}

function single(m: any, stage: StageKey): BracketMatch {
  const p = pensOf(m)
  const w = winnerOf(m)
  return {
    id: m.id,
    home: m.home,
    away: m.away,
    homeScore: m.homeScore ?? null,
    awayScore: m.awayScore ?? null,
    status: m.status,
    kickoff: m.kickoff,
    note: m.note ?? null,
    round: m.round ?? null,
    stage,
    winner: w,
    from: { home: null, away: null },
    pensHome: p ? p[0] : null,
    pensAway: p ? p[1] : null,
    needsWinner: isDone(m) && m.homeScore === m.awayScore && w === null,
  }
}

function tie(legs: any[], stage: StageKey): BracketMatch {
  const first = legs[0]
  const A = first.home
  const B = first.away
  let aggA = 0
  let aggB = 0
  let played = 0
  let allDone = true
  let live = false
  let penA: number | null = null
  let penB: number | null = null
  for (const l of legs) {
    const aHome = key(l.home) === key(A)
    if (isDone(l)) {
      aggA += aHome ? l.homeScore : l.awayScore
      aggB += aHome ? l.awayScore : l.homeScore
      played++
    } else allDone = false
    if (l.status === 'live' || l.status === 'halftime') live = true
    const p = pensOf(l)
    if (p) {
      penA = aHome ? p[0] : p[1]
      penB = aHome ? p[1] : p[0]
    }
  }
  const complete = allDone && legs.length >= 2
  let winner: string | null = null
  if (complete) {
    if (aggA !== aggB) winner = aggA > aggB ? A : B
    else if (penA !== null && penB !== null && penA !== penB) winner = penA > penB ? A : B
  }
  const next = legs.find((l) => !isDone(l)) ?? legs[legs.length - 1]
  return {
    id: first.id,
    home: A,
    away: B,
    homeScore: played ? aggA : null,
    awayScore: played ? aggB : null,
    status: complete ? 'finished' : live ? 'live' : 'scheduled',
    kickoff: next.kickoff,
    note: null,
    round: first.round ?? null,
    stage,
    winner,
    from: { home: null, away: null },
    legs: legs.map((l) => ({
      id: l.id,
      leg: l.leg ?? null,
      home: l.home,
      away: l.away,
      homeScore: l.homeScore ?? null,
      awayScore: l.awayScore ?? null,
      status: l.status,
      kickoff: l.kickoff,
    })),
    pensHome: penA,
    pensAway: penB,
    needsWinner: complete && winner === null,
  }
}

function rowsFor(list: any[], stage: StageKey): BracketMatch[] {
  const rows: BracketMatch[] = []
  const used = new Set<number>()
  for (const m of list) {
    if (used.has(m.id)) continue
    const legged = m.leg === 1 || m.leg === 2
    if (!legged) {
      used.add(m.id)
      rows.push(single(m, stage))
      continue
    }
    const pk = pairKey(m.home, m.away)
    const legs = list
      .filter((x) => (x.leg === 1 || x.leg === 2) && pairKey(x.home, x.away) === pk)
      .sort(
        (a, b) => (a.leg ?? 0) - (b.leg ?? 0) || String(a.kickoff).localeCompare(String(b.kickoff)),
      )
    legs.forEach((x) => used.add(x.id))
    rows.push(tie(legs, stage))
  }
  return rows
}

/**
 * Builds the bracket. Returns the stages in order, the third-place match(es), and "other" rounds
 * (anything not recognised, except league rounds). A later-round tie is linked to the earlier round
 * only when the earlier round has exactly twice as many ties: the first tie takes the first two, and
 * so on. Otherwise nothing is guessed.
 */
export function buildBracket(matches: any[]) {
  const sorted = [...matches].sort((a, b) => String(a.kickoff).localeCompare(String(b.kickoff)))
  const grouped = new Map<StageKey, any[]>()
  for (const m of sorted) {
    if (isLeagueRound(m.round)) continue
    const stage = stageOf(m.round)
    grouped.set(stage, [...(grouped.get(stage) ?? []), m])
  }
  const byStage = new Map<StageKey, BracketMatch[]>()
  for (const [stage, list] of grouped) byStage.set(stage, rowsFor(list, stage))

  let prev: BracketMatch[] | null = null
  for (const s of STAGES) {
    const cur = byStage.get(s.key)
    if (!cur?.length) continue
    if (prev && prev.length === cur.length * 2) {
      const before = prev
      cur.forEach((m, n) => {
        const a = before[n * 2]
        const b = before[n * 2 + 1]
        m.from = {
          home: a ? `${a.home} v ${a.away}` : null,
          away: b ? `${b.home} v ${b.away}` : null,
        }
      })
    }
    prev = cur
  }

  const stages = STAGES.filter((s) => byStage.has(s.key)).map((s) => ({
    key: s.key,
    label: s.label as string,
    matches: byStage.get(s.key) ?? [],
  }))
  const third = byStage.get('third') ?? []
  const other = byStage.get('other') ?? []
  return {
    stages,
    third,
    other,
    hasKnockout: stages.length > 0 || third.length > 0,
  }
}
