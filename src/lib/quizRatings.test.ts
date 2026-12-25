import assert from 'node:assert/strict'
import test from 'node:test'
import {
  computeSoloSkillUpdate,
  isArenaEloUnlocked,
  quizDifficultyRating,
  resolveLeaderboardTab,
  updateQuizDifficultyStats,
} from './quizRatings'

test('updateQuizDifficultyStats blends new attempts into rolling quiz accuracy', () => {
  const first = updateQuizDifficultyStats({ priorAvgPct: null, priorAttempts: 0, attemptAccuracyPct: 80 })
  assert.deepEqual(first, { avgPct: 80, attempts: 1 })

  const second = updateQuizDifficultyStats({
    priorAvgPct: first.avgPct,
    priorAttempts: first.attempts,
    attemptAccuracyPct: 40,
  })
  assert.deepEqual(second, { avgPct: 60, attempts: 2 })
})

test('quizDifficultyRating ranks brutal long quizzes higher than easy short ones', () => {
  const easy = quizDifficultyRating(90, 5)
  const medium = quizDifficultyRating(60, 10)
  const brutal = quizDifficultyRating(25, 20)
  assert.ok(easy < medium)
  assert.ok(medium < brutal)
})

test('computeSoloSkillUpdate rewards beating hard quizzes and drops on bombing easy ones', () => {
  const beatHard = computeSoloSkillUpdate({
    currentRating: 1200,
    currentMatches: 2,
    attemptAccuracyPct: 90,
    quizAvgAccuracyPct: 35,
    questionCount: 15,
    avgMsPerQuestion: 5000,
    timeLimitMsPerQuestion: 20000,
  })
  assert.ok(beatHard.delta > 15, `expected strong positive delta, got ${beatHard.delta}`)
  assert.equal(beatHard.provisional, true)

  const bombEasy = computeSoloSkillUpdate({
    currentRating: 1200,
    currentMatches: 10,
    attemptAccuracyPct: 20,
    quizAvgAccuracyPct: 88,
    questionCount: 5,
  })
  assert.ok(bombEasy.delta < -10, `expected negative delta, got ${bombEasy.delta}`)
  assert.equal(bombEasy.provisional, false)
})

test('resolveLeaderboardTab and isArenaEloUnlocked behave strictly', () => {
  assert.equal(resolveLeaderboardTab('arena'), 'arena')
  assert.equal(resolveLeaderboardTab('quizzes'), 'quizzes')
  assert.equal(resolveLeaderboardTab('groups'), 'groups')
  assert.equal(resolveLeaderboardTab('unknown'), 'solo')

  assert.equal(isArenaEloUnlocked(19, 20, false), false)
  assert.equal(isArenaEloUnlocked(20, 20, false), true)
  assert.equal(isArenaEloUnlocked(1, 20, true), true)
})
