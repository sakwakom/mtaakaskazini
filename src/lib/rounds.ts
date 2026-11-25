/**
 * rounds.ts
 * Pure helper: what KIND of round is a match in? Used by teamStatus.ts (and later the entries rule).
 *   league     Gameweek N                      counts in the table
 *   group      Group stage matchday N          counts in the group tables
 *   none       no round entered                treated as a league match (same as rugbyStandings)
 *   knockout   Preliminary .. Final            a loss eliminates (a tie may be two-legged)
 *   placement  Third-place play-off            never eliminates anyone, never decides the title
 *   side       Promotion / Relegation play-off side fixture, no effect on the competition
 *   unknown    anything else                   no effect until an admin override says otherwise
 * "Play-off" (Kenya Cup 3v6 and 4v5) is a knockout round ONLY when the competition rule is
 * stage-then-knockout; under any other rule it is "unknown".
 */
import { stageOf } from './bracket'

export type EliminationRule = 'none' | 'single-elimination' | 'stage-then-knockout'
export type RoundKind = 'none' | 'league' | 'group' | 'knockout' | 'placement' | 'side' | 'unknown'

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function roundKind(
  round: string | null | undefined,
  rule?: EliminationRule | null,
): RoundKind {
  if (!round || !String(round).trim()) return 'none'
  const r = norm(String(round))
  if (/^gameweek/.test(r)) return 'league'
  if (/^group/.test(r)) return 'group'
  if (/promotion|relegation/.test(r)) return 'side'
  if (/third place|3rd place|bronze/.test(r)) return 'placement'
  if (/^play ?offs?$/.test(r)) return rule === 'stage-then-knockout' ? 'knockout' : 'unknown'
  return stageOf(round) === 'other' ? 'unknown' : 'knockout'
}

/** True for rounds that make up the league / group stage. */
export const isStageKind = (k: RoundKind) => k === 'league' || k === 'group' || k === 'none'
