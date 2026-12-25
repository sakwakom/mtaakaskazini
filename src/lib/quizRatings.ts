/**
 * quizRatings.ts
 * Pure math for Kaskazini Intel's 4-layer Quiz Rating Architecture:
 *  1. Site-Wide Solo Skill Rating (difficulty-adjusted, works on Day 1 with 1 player!)
 *  2. Specific Quiz High Scores (raw score + fastest completion time tiebreaker)
 *  3. Group / League Standings (friend circles, cumulative points or 3/1/0)
 *  4. 1v1 Arena Elo (head-to-head tug-of-war, unlocked cleanly via 7-day rolling active count)
 */

export const SOLO_DEFAULT_RATING = 1200
export const SOLO_DEFAULT_K = 28
export const ELO_ROLLING_WINDOW_DAYS = 7
export const ELO_MIN_ACTIVE_PLAYERS = 20

export type LeaderboardTab = 'solo' | 'quizzes' | 'groups' | 'arena'

export const LEADERBOARD_TABS: { id: LeaderboardTab; label: string; subtitle: string }[] = [
  { id: 'solo', label: 'Site-Wide Skill', subtitle: 'Difficulty-adjusted solo rating (Day 1 active)' },
  { id: 'quizzes', label: 'Quiz High Scores', subtitle: 'Raw score + fastest time tiebreaker' },
  { id: 'groups', label: 'Groups & Counties', subtitle: 'Private circles, leagues & aggregate counties' },
  { id: 'arena', label: '1v1 Arena Elo', subtitle: 'Head-to-head prestige rating (1200+)' },
]

export function resolveLeaderboardTab(raw?: string | null): LeaderboardTab {
  const v = String(raw ?? '').trim().toLowerCase()
  if (v === 'quizzes' || v === 'groups' || v === 'arena') return v
  return 'solo'
}

/**
 * Updates a quiz's rolling average accuracy percentage (0..100).
 * When a quiz has no prior plays, defaults to a neutral 60% expectation.
 */
export function updateQuizDifficultyStats(input: {
  priorAvgPct?: number | null
  priorAttempts?: number | null
  attemptAccuracyPct: number
}): { avgPct: number; attempts: number } {
  const prevAttempts = Math.max(0, Math.floor(Number(input.priorAttempts) || 0))
  const prevAvg =
    prevAttempts > 0 && Number.isFinite(Number(input.priorAvgPct))
      ? clamp(Number(input.priorAvgPct), 5, 98)
      : 60
  const acc = clamp(Number(input.attemptAccuracyPct) || 0, 0, 100)
  const nextAttempts = prevAttempts + 1
  const nextAvg = (prevAvg * prevAttempts + acc) / nextAttempts
  return {
    avgPct: Math.round(nextAvg * 10) / 10,
    attempts: nextAttempts,
  }
}

/**
 * Computes a quiz's implied difficulty rating (higher = harder quiz).
 * A 60% average quiz sits at ~1200; a 30% brutal quiz sits at ~1440; a 90% easy quiz sits at ~960.
 */
export function quizDifficultyRating(avgAccuracyPct?: number | null, questionCount = 10): number {
  const avg = Number.isFinite(Number(avgAccuracyPct)) && Number(avgAccuracyPct) > 0
    ? clamp(Number(avgAccuracyPct), 10, 95)
    : 60
  const base = 1200 + (60 - avg) * 8
  const lengthBoost = clamp((Math.max(1, questionCount) - 5) * 4, -20, 60)
  return Math.round(clamp(base + lengthBoost, 850, 1650))
}

/**
 * Updates a player's Site-Wide Solo Skill Rating after finishing a quiz.
 * Beating the quiz's expected accuracy (especially on hard quizzes & fast times) boosts rating;
 * bombing an easy quiz drops it slightly. Works immediately from Play #1.
 */
export function computeSoloSkillUpdate(input: {
  currentRating?: number | null
  currentMatches?: number | null
  attemptAccuracyPct: number
  quizAvgAccuracyPct?: number | null
  questionCount: number
  avgMsPerQuestion?: number | null
  timeLimitMsPerQuestion?: number | null
}): { nextRating: number; delta: number; quizDifficulty: number; expectedPct: number; provisional: boolean } {
  const rating = Number.isFinite(Number(input.currentRating))
    ? Math.max(400, Number(input.currentRating))
    : SOLO_DEFAULT_RATING
  const matches = Math.max(0, Math.floor(Number(input.currentMatches) || 0))
  const quizDiff = quizDifficultyRating(input.quizAvgAccuracyPct, input.questionCount)

  // Expected score curve comparing player rating against quiz difficulty
  const expectedScore = 1 / (1 + Math.pow(10, (quizDiff - rating) / 400))
  const accuracy = clamp(Number(input.attemptAccuracyPct) || 0, 0, 100) / 100

  // Modest speed factor: rewards fast accurate plays (+0.08 max) without turning into pure clicking
  let speedFactor = 0
  if (
    accuracy >= 0.6 &&
    Number(input.timeLimitMsPerQuestion) > 0 &&
    Number(input.avgMsPerQuestion) >= 0
  ) {
    const ratio = clamp(
      1 - Number(input.avgMsPerQuestion) / Number(input.timeLimitMsPerQuestion),
      0,
      1,
    )
    speedFactor = ratio * 0.08 * accuracy
  }

  const effectiveScore = clamp(accuracy + speedFactor, 0, 1)
  // Slightly higher K during first 5 calibration quizzes for responsive placement
  const k = matches < 5 ? 40 : SOLO_DEFAULT_K
  const delta = Math.round(k * (effectiveScore - expectedScore))
  const nextRating = Math.round(clamp(rating + delta, 400, 2600))

  return {
    nextRating,
    delta,
    quizDifficulty: quizDiff,
    expectedPct: Math.round(expectedScore * 100),
    provisional: matches + 1 < 5,
  }
}

/**
 * Checks whether 1v1 Arena Elo should be unlocked using a 7-day rolling active count
 * (prevents flickering off on quiet single days).
 */
export function isArenaEloUnlocked(
  activeLast7Days: number,
  minThreshold = ELO_MIN_ACTIVE_PLAYERS,
  forceEnabled = false,
): boolean {
  if (forceEnabled) return true
  return Math.max(0, Math.floor(Number(activeLast7Days) || 0)) >= minThreshold
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}
