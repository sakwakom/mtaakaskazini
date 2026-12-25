/**
 * quizProgression.ts
 * Pure, zero-DB progression engine for Kaskazini Intel quizzes:
 * - Kurutu -> Stude -> Master -> Otero rank ladder (volume + variety + accuracy)
 * - Persistent badge definitions & award evaluator (earned badges survive quiz retirement)
 * - Nairobi-timezone (Africa/Nairobi) daily play streak calculator
 */

export type QuizRankKey = 'kurutu' | 'stude' | 'master' | 'otero'

export interface RankTier {
  key: QuizRankKey
  label: string
  tagline: string
  minPlays: number
  minCategories: number
  minAccuracy: number // 0..100
  minWinsOrCreations: number
}

export const RANK_TIERS: RankTier[] = [
  {
    key: 'kurutu',
    label: 'Kurutu',
    tagline: 'Fresh recruit — just getting started',
    minPlays: 0,
    minCategories: 0,
    minAccuracy: 0,
    minWinsOrCreations: 0,
  },
  {
    key: 'stude',
    label: 'Stude',
    tagline: 'Consistent player building sharp instincts',
    minPlays: 10,
    minCategories: 2,
    minAccuracy: 55,
    minWinsOrCreations: 0,
  },
  {
    key: 'master',
    label: 'Master',
    tagline: 'Proven across multiple subjects & battles',
    minPlays: 40,
    minCategories: 4,
    minAccuracy: 70,
    minWinsOrCreations: 1,
  },
  {
    key: 'otero',
    label: 'Otero',
    tagline: 'Top-tier trivia authority',
    minPlays: 100,
    minCategories: 6,
    minAccuracy: 80,
    minWinsOrCreations: 3,
  },
]

export const RANK_META: Record<QuizRankKey, RankTier> = {
  kurutu: RANK_TIERS[0],
  stude: RANK_TIERS[1],
  master: RANK_TIERS[2],
  otero: RANK_TIERS[3],
}

export function normalizeRank(raw: unknown): QuizRankKey {
  if (raw === 'stude' || raw === 'master' || raw === 'otero') return raw
  return 'kurutu'
}

export interface PlayerProgressStats {
  finishedPlays: number
  distinctCategories: number
  avgAccuracy: number // 0..100
  perfectQuizzes: number
  streakCount: number
  longestStreak: number
  challengeWins: number
  tournamentWins: number
  publishedQuizzes: number
  editorsPicks: number
  categoryCounts?: Record<string, number> // normalized lowercase category/topic -> plays
}

export interface BadgeDef {
  code: string
  label: string
  description: string
  group: 'rank' | 'streak' | 'skill' | 'social' | 'creator'
}

export const BADGE_DEFS: BadgeDef[] = [
  {
    code: 'tier-kurutu',
    label: 'Kurutu',
    description: 'Joined the Kaskazini Intel quiz arena.',
    group: 'rank',
  },
  {
    code: 'tier-stude',
    label: 'Stude',
    description: '10+ quizzes, 2+ categories, 55%+ accuracy.',
    group: 'rank',
  },
  {
    code: 'tier-master',
    label: 'Master',
    description: '40+ quizzes, 4+ categories, 70%+ accuracy, plus a win or quiz.',
    group: 'rank',
  },
  {
    code: 'tier-otero',
    label: 'Otero',
    description: '100+ quizzes, 6+ categories, 80%+ accuracy, plus 3+ wins or quizzes.',
    group: 'rank',
  },
  {
    code: 'first-kickoff',
    label: 'First Kickoff',
    description: 'Finished your very first quiz.',
    group: 'skill',
  },
  {
    code: 'perfect-100',
    label: 'Clean Sheet',
    description: 'Scored 100% accuracy on a quiz.',
    group: 'skill',
  },
  {
    code: 'category-explorer',
    label: 'All-Rounder',
    description: 'Completed quizzes across 3 or more categories.',
    group: 'skill',
  },
  {
    code: 'football-buff',
    label: 'Pitch Analyst',
    description: 'Finished 5+ football or sports quizzes.',
    group: 'skill',
  },
  {
    code: 'tech-scout',
    label: 'Startup Scout',
    description: 'Finished 5+ tech, fintech, or startup quizzes.',
    group: 'skill',
  },
  {
    code: 'streak-3',
    label: '3-Day Spark',
    description: 'Played quizzes 3 days in a row.',
    group: 'streak',
  },
  {
    code: 'streak-7',
    label: '7-Day Streak',
    description: 'Played quizzes 7 days in a row.',
    group: 'streak',
  },
  {
    code: 'streak-30',
    label: '30-Day Ironman',
    description: 'Played quizzes 30 days in a row.',
    group: 'streak',
  },
  {
    code: 'giant-killer',
    label: 'Giant Killer',
    description: 'Won a head-to-head or random 1v1 challenge.',
    group: 'social',
  },
  {
    code: 'league-champion',
    label: 'League Champion',
    description: 'Won a quiz league or short tournament.',
    group: 'social',
  },
  {
    code: 'quiz-maker',
    label: 'Quiz Maker',
    description: 'Published a live quiz for the community.',
    group: 'creator',
  },
  {
    code: 'editors-pick',
    label: "Editor's Pick",
    description: 'Created a quiz selected as an Editor’s Pick.',
    group: 'creator',
  },
]

export const BADGE_BY_CODE = new Map(BADGE_DEFS.map((b) => [b.code, b]))

export function computeRank(stats: PlayerProgressStats): QuizRankKey {
  const milestones = stats.challengeWins + stats.tournamentWins + stats.publishedQuizzes + stats.editorsPicks
  let current: QuizRankKey = 'kurutu'
  for (const tier of RANK_TIERS) {
    if (
      stats.finishedPlays >= tier.minPlays &&
      stats.distinctCategories >= tier.minCategories &&
      stats.avgAccuracy >= tier.minAccuracy &&
      milestones >= tier.minWinsOrCreations
    ) {
      current = tier.key
    }
  }
  return current
}

export function getNextRankProgress(stats: PlayerProgressStats): {
  current: RankTier
  next: RankTier | null
  pct: number
  missing: string[]
} {
  const currentKey = computeRank(stats)
  const currentIdx = RANK_TIERS.findIndex((t) => t.key === currentKey)
  const current = RANK_TIERS[currentIdx]
  const next = RANK_TIERS[currentIdx + 1] ?? null
  if (!next) {
    return { current, next: null, pct: 100, missing: [] }
  }

  const milestones = stats.challengeWins + stats.tournamentWins + stats.publishedQuizzes + stats.editorsPicks
  const checks: { label: string; ratio: number }[] = [
    {
      label: `${Math.max(0, next.minPlays - stats.finishedPlays)} more quiz${next.minPlays - stats.finishedPlays === 1 ? '' : 'zes'}`,
      ratio: next.minPlays > 0 ? Math.min(1, stats.finishedPlays / next.minPlays) : 1,
    },
    {
      label: `${Math.max(0, next.minCategories - stats.distinctCategories)} more categor${next.minCategories - stats.distinctCategories === 1 ? 'y' : 'ies'}`,
      ratio: next.minCategories > 0 ? Math.min(1, stats.distinctCategories / next.minCategories) : 1,
    },
    {
      label: `${next.minAccuracy}% avg accuracy (now ${Math.round(stats.avgAccuracy)}%)`,
      ratio: next.minAccuracy > 0 ? Math.min(1, stats.avgAccuracy / next.minAccuracy) : 1,
    },
  ]
  if (next.minWinsOrCreations > 0) {
    checks.push({
      label: `${Math.max(0, next.minWinsOrCreations - milestones)} more win${next.minWinsOrCreations - milestones === 1 ? '' : 's'} or published quiz`,
      ratio: Math.min(1, milestones / next.minWinsOrCreations),
    })
  }

  const pct = Math.round((checks.reduce((s, c) => s + c.ratio, 0) / checks.length) * 100)
  const missing = checks.filter((c) => c.ratio < 1).map((c) => c.label)
  return { current, next, pct, missing }
}

/**
 * Returns newly earned badge codes that are NOT already in `existingCodes`.
 * Existing badges are never removed (matching Sporcle's rule that awards survive quiz retirement).
 */
export function evaluateNewBadges(
  stats: PlayerProgressStats,
  existingCodes: Iterable<string>,
  rank: QuizRankKey = computeRank(stats),
): BadgeDef[] {
  const owned = new Set(existingCodes)
  const earned = new Set<string>(['tier-kurutu'])

  const rankIdx = RANK_TIERS.findIndex((t) => t.key === rank)
  if (rankIdx >= 1) earned.add('tier-stude')
  if (rankIdx >= 2) earned.add('tier-master')
  if (rankIdx >= 3) earned.add('tier-otero')

  if (stats.finishedPlays >= 1) earned.add('first-kickoff')
  if (stats.perfectQuizzes >= 1) earned.add('perfect-100')
  if (stats.distinctCategories >= 3) earned.add('category-explorer')

  const bestStreak = Math.max(stats.streakCount, stats.longestStreak)
  if (bestStreak >= 3) earned.add('streak-3')
  if (bestStreak >= 7) earned.add('streak-7')
  if (bestStreak >= 30) earned.add('streak-30')

  if (stats.challengeWins >= 1) earned.add('giant-killer')
  if (stats.tournamentWins >= 1) earned.add('league-champion')
  if (stats.publishedQuizzes >= 1) earned.add('quiz-maker')
  if (stats.editorsPicks >= 1) earned.add('editors-pick')

  const counts = stats.categoryCounts ?? {}
  let sportsCount = 0
  let techCount = 0
  for (const [k, v] of Object.entries(counts)) {
    const lower = k.toLowerCase()
    if (/sport|football|soccer|rugby|athletics|cricket|basketball/.test(lower)) sportsCount += v
    if (/tech|startup|fintech|business|economy|ai/.test(lower)) techCount += v
  }
  if (sportsCount >= 5) earned.add('football-buff')
  if (techCount >= 5) earned.add('tech-scout')

  return BADGE_DEFS.filter((b) => earned.has(b.code) && !owned.has(b.code))
}

function dayToEpoch(dayKey: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey.trim())
  if (!m) return null
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000
}

/**
 * Updates a player's Nairobi-day streak after finishing a quiz on `todayKey` (`YYYY-MM-DD`).
 */
export function computeUpdatedStreak(params: {
  lastPlayedDay?: string | null
  currentStreak?: number | null
  longestStreak?: number | null
  todayKey: string
}): { streakCount: number; longestStreak: number; lastPlayedDay: string; advanced: boolean } {
  const cur = Math.max(0, Math.floor(Number(params.currentStreak ?? 0)))
  const best = Math.max(cur, Math.floor(Number(params.longestStreak ?? 0)))
  const todayEp = dayToEpoch(params.todayKey)
  if (todayEp === null) {
    return {
      streakCount: cur,
      longestStreak: best,
      lastPlayedDay: params.lastPlayedDay || params.todayKey,
      advanced: false,
    }
  }

  const prevEp = params.lastPlayedDay ? dayToEpoch(params.lastPlayedDay) : null
  if (prevEp === null) {
    return {
      streakCount: 1,
      longestStreak: Math.max(best, 1),
      lastPlayedDay: params.todayKey,
      advanced: true,
    }
  }

  const diff = todayEp - prevEp
  if (diff <= 0) {
    return {
      streakCount: Math.max(cur, 1),
      longestStreak: Math.max(best, cur, 1),
      lastPlayedDay: params.lastPlayedDay || params.todayKey,
      advanced: false,
    }
  }
  if (diff === 1) {
    const next = cur + 1
    return {
      streakCount: next,
      longestStreak: Math.max(best, next),
      lastPlayedDay: params.todayKey,
      advanced: true,
    }
  }
  return {
    streakCount: 1,
    longestStreak: Math.max(best, 1),
    lastPlayedDay: params.todayKey,
    advanced: true,
  }
}

/**
 * Determines whether a player can use a Streak Saver right now (missed exactly 1 calendar day).
 */
export function canUseStreakSaver(params: {
  lastPlayedDay?: string | null
  currentStreak?: number | null
  todayKey: string
}): { allowed: boolean; bridgeDay: string | null } {
  const cur = Math.floor(Number(params.currentStreak ?? 0))
  if (cur < 1 || !params.lastPlayedDay) return { allowed: false, bridgeDay: null }
  const todayEp = dayToEpoch(params.todayKey)
  const prevEp = dayToEpoch(params.lastPlayedDay)
  if (todayEp === null || prevEp === null) return { allowed: false, bridgeDay: null }
  if (todayEp - prevEp !== 2) return { allowed: false, bridgeDay: null }
  const yest = new Date((todayEp - 1) * 86_400_000)
  const y = yest.getUTCFullYear()
  const m = String(yest.getUTCMonth() + 1).padStart(2, '0')
  const d = String(yest.getUTCDate()).padStart(2, '0')
  return { allowed: true, bridgeDay: `${y}-${m}-${d}` }
}
