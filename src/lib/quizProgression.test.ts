import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canUseStreakSaver,
  computeRank,
  computeUpdatedStreak,
  evaluateNewBadges,
  getNextRankProgress,
  type PlayerProgressStats,
} from './quizProgression'

const baseStats: PlayerProgressStats = {
  finishedPlays: 0,
  distinctCategories: 0,
  avgAccuracy: 0,
  perfectQuizzes: 0,
  streakCount: 0,
  longestStreak: 0,
  challengeWins: 0,
  tournamentWins: 0,
  publishedQuizzes: 0,
  editorsPicks: 0,
  categoryCounts: {},
}

test('computeRank progresses Kurutu -> Stude -> Master -> Otero strictly on volume, variety, accuracy, and milestones', () => {
  assert.equal(computeRank(baseStats), 'kurutu')

  // Enough plays but low accuracy stays Kurutu
  assert.equal(
    computeRank({ ...baseStats, finishedPlays: 15, distinctCategories: 3, avgAccuracy: 40 }),
    'kurutu',
  )

  // Stude threshold met
  assert.equal(
    computeRank({ ...baseStats, finishedPlays: 10, distinctCategories: 2, avgAccuracy: 55 }),
    'stude',
  )

  // Master requires at least 1 win or published quiz
  assert.equal(
    computeRank({ ...baseStats, finishedPlays: 40, distinctCategories: 4, avgAccuracy: 70 }),
    'stude',
  )
  assert.equal(
    computeRank({
      ...baseStats,
      finishedPlays: 40,
      distinctCategories: 4,
      avgAccuracy: 70,
      publishedQuizzes: 1,
    }),
    'master',
  )

  // Otero apex rank
  assert.equal(
    computeRank({
      ...baseStats,
      finishedPlays: 100,
      distinctCategories: 6,
      avgAccuracy: 80,
      challengeWins: 2,
      tournamentWins: 1,
    }),
    'otero',
  )
})

test('evaluateNewBadges awards earned badges and never removes already-owned badges', () => {
  const stats: PlayerProgressStats = {
    finishedPlays: 12,
    distinctCategories: 3,
    avgAccuracy: 75,
    perfectQuizzes: 1,
    streakCount: 7,
    longestStreak: 7,
    challengeWins: 1,
    tournamentWins: 0,
    publishedQuizzes: 1,
    editorsPicks: 1,
    categoryCounts: { Football: 5, Fintech: 5, History: 2 },
  }
  const newly = evaluateNewBadges(stats, ['tier-kurutu', 'first-kickoff', 'retired-legacy-badge'])
  const codes = new Set(newly.map((b) => b.code))

  assert.equal(codes.has('tier-kurutu'), false)
  assert.equal(codes.has('first-kickoff'), false)
  assert.equal(codes.has('tier-stude'), true)
  assert.equal(codes.has('perfect-100'), true)
  assert.equal(codes.has('category-explorer'), true)
  assert.equal(codes.has('streak-3'), true)
  assert.equal(codes.has('streak-7'), true)
  assert.equal(codes.has('football-buff'), true)
  assert.equal(codes.has('tech-scout'), true)
  assert.equal(codes.has('giant-killer'), true)
  assert.equal(codes.has('quiz-maker'), true)
  assert.equal(codes.has('editors-pick'), true)
})

test('computeUpdatedStreak and canUseStreakSaver follow Nairobi calendar days', () => {
  const s1 = computeUpdatedStreak({ todayKey: '2026-12-20' })
  assert.equal(s1.streakCount, 1)
  assert.equal(s1.advanced, true)

  const same = computeUpdatedStreak({
    lastPlayedDay: '2026-12-20',
    currentStreak: 3,
    longestStreak: 5,
    todayKey: '2026-12-20',
  })
  assert.equal(same.streakCount, 3)
  assert.equal(same.longestStreak, 5)
  assert.equal(same.advanced, false)

  const next = computeUpdatedStreak({
    lastPlayedDay: '2026-12-20',
    currentStreak: 3,
    longestStreak: 3,
    todayKey: '2026-12-21',
  })
  assert.equal(next.streakCount, 4)
  assert.equal(next.longestStreak, 4)

  const broken = computeUpdatedStreak({
    lastPlayedDay: '2026-12-18',
    currentStreak: 6,
    longestStreak: 6,
    todayKey: '2026-12-20',
  })
  assert.equal(broken.streakCount, 1)
  assert.equal(broken.longestStreak, 6)

  assert.deepEqual(
    canUseStreakSaver({ lastPlayedDay: '2026-12-18', currentStreak: 6, todayKey: '2026-12-20' }),
    { allowed: true, bridgeDay: '2026-12-19' },
  )
  assert.equal(
    canUseStreakSaver({ lastPlayedDay: '2026-12-17', currentStreak: 6, todayKey: '2026-12-20' })
      .allowed,
    false,
  )
})

test('getNextRankProgress computes actionable missing requirements', () => {
  const p = getNextRankProgress({
    ...baseStats,
    finishedPlays: 5,
    distinctCategories: 1,
    avgAccuracy: 55,
  })
  assert.equal(p.current.key, 'kurutu')
  assert.equal(p.next?.key, 'stude')
  assert.equal(p.pct > 0 && p.pct < 100, true)
  assert.equal(p.missing.length, 2)

  const max = getNextRankProgress({
    ...baseStats,
    finishedPlays: 120,
    distinctCategories: 8,
    avgAccuracy: 88,
    tournamentWins: 4,
  })
  assert.equal(max.current.key, 'otero')
  assert.equal(max.next, null)
  assert.equal(max.pct, 100)
})
