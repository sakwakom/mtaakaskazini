/**
 * bracket.ts
 * Pure knockout-bracket maths, no database access. Recognises knockout round names (Round of 32,
 * Round of 16, Quarter-finals, Semi-finals, Final, and common short forms), orders them, groups
 * matches by stage, and works out the winner of a finished match (by score, or by a "Pens x-y" note).
 * Later-round matches are paired with the winners of the earlier round in kickoff order, so "who
 * meets who" follows the draw. Unrecognised round names are kept at the end, never dropped.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

export const STAGES = [
  { key: 'r32', label: 'Round of 32', size: 32 },
  { key: 'r16', label: 'Round of 16', size: 16 },
  { key: 'qf', label: 'Quarter-finals', size: 8 },
  { key: 'sf', label: 'Semi-finals', size: 4 },
  { key: 'final', label: 'Final', size: 2 },
] as const
export type StageKey = (typeof STAGES)[number]['key'] | 'third' | 'other'

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Maps a round label to a stage key. Returns 'other' for anything not recognised. */
export function stageOf(round: string | null | undefined): StageKey {
  if (!round) return 'other'
  const r = norm(round)
  if (/third|3rd place|bronze/.test(r)) return 'third'
  if (/round of 32|last 32|r32|1 32/.test(r)) return 'r32'
  if (/round of 16|last 16|r16|1 16/.test(r)) return 'r16'
  if (/quarter|quarters|qf/.test(r)) return 'qf'
  if (/semi|semis|sf/.test(r)) return 'sf'
  if (/^final$|^the final$|grand final/.test(r)) return 'final'
  return 'other'
}

export const isKnockout = (round: string | null | undefined) => stageOf(round) !== 'other'

export type BracketMatch = {
  id: number
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  status: string
  kickoff: string
  note: string | null
  round: string | null
  stage: StageKey
  winner: string | null
  from: { home: string | null; away: string | null }
}

/** The winner by score; a "Pens x-y" note decides a draw. Null while the match is not finished. */
export function winnerOf(m: any): string | null {
  if (m.status !== 'finished' || m.homeScore == null || m.awayScore == null) return null
  if (m.homeScore > m.awayScore) return m.home
  if (m.awayScore > m.homeScore) return m.away
  const pens = String(m.note ?? '').match(/pens?\s*(\d+)\s*[-–]\s*(\d+)/i)
  if (!pens) return null
  return Number(pens[1]) > Number(pens[2]) ? m.home : m.away
}

/**
 * Builds the bracket. For each later-round match, "from" is the winner of the matching earlier-round
 * match, paired by position: the first match of a round takes the winners of the first two matches
 * of the previous round, and so on. Returns the stages in order, with unrecognised rounds last.
 */
export function buildBracket(matches: any[]) {
  const byStage = new Map<StageKey, BracketMatch[]>()
  const sorted = [...matches].sort((a, b) => a.kickoff.localeCompare(b.kickoff))

  for (const m of sorted) {
    const stage = stageOf(m.round)
    const row: BracketMatch = {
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
      winner: winnerOf(m),
      from: { home: null, away: null },
    }
    byStage.set(stage, [...(byStage.get(stage) ?? []), row])
  }

  // link each later-round match to the winners of the round before it
  const order = STAGES.map((s) => s.key)
  for (let i = 1; i < order.length; i++) {
    const earlier = byStage.get(order[i - 1]) ?? []
    const later = byStage.get(order[i]) ?? []
    later.forEach((m, n) => {
      const a = earlier[n * 2]
      const b = earlier[n * 2 + 1]
      m.from = { home: a?.winner ?? null, away: b?.winner ?? null }
    })
  }

  const stages = STAGES.filter((s) => byStage.has(s.key)).map((s) => ({
    key: s.key,
    label: s.label,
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
