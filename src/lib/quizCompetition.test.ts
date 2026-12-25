import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canJoinTournament,
  computeGroupLeagueStandings,
  computeIndividualLeagueStandings,
  pickRandomOpponentChallenge,
} from './quizCompetition'

test('computeIndividualLeagueStandings awards 3 for win, 1 for tied lead, breaks ties by score/ms', () => {
  const players = [
    { id: 1, username: 'alice' },
    { id: 2, username: 'brian' },
    { id: 3, username: 'carol' },
  ]
  const attempts = [
    // Round 10: alice wins outright (+3)
    { quizId: 10, playerId: 1, score: 90, ms: 5000, finished: true },
    { quizId: 10, playerId: 2, score: 80, ms: 4000, finished: true },
    { quizId: 10, playerId: 3, score: 70, ms: 6000, finished: true },
    // Round 11: alice and brian tie for lead (+1 each)
    { quizId: 11, playerId: 1, score: 85, ms: 7000, finished: true },
    { quizId: 11, playerId: 2, score: 85, ms: 5000, finished: true },
    { quizId: 11, playerId: 3, score: 40, ms: 6000, finished: false }, // unfinished ignored
  ]
  const rows = computeIndividualLeagueStandings(players, [10, 11], attempts)
  assert.equal(rows[0].username, 'alice')
  assert.equal(rows[0].leaguePoints, 4)
  assert.equal(rows[0].roundsWon, 1)
  assert.equal(rows[0].totalScore, 175)
  assert.equal(rows[1].username, 'brian')
  assert.equal(rows[1].leaguePoints, 1)
  assert.equal(rows[1].totalScore, 165)
  assert.equal(rows[2].username, 'carol')
  assert.equal(rows[2].roundsPlayed, 1)
  assert.equal(rows[2].leaguePoints, 0)
})

test('computeGroupLeagueStandings ranks groups by round average with 3/1/0 points', () => {
  const groups = [
    {
      id: 1,
      name: 'Nairobi FC',
      members: [
        { id: 101, username: 'a' },
        { id: 102, username: 'b' },
      ],
    },
    {
      id: 2,
      name: 'Mombasa Stars',
      members: [{ id: 201, username: 'c' }],
    },
  ]
  const attempts = [
    // Round 1: Nairobi avg = (100+80)/2 = 90 vs Mombasa avg = 85 -> Nairobi wins (+3)
    { quizId: 1, playerId: 101, score: 100, ms: 4000, finished: true },
    { quizId: 1, playerId: 102, score: 80, ms: 4000, finished: true },
    { quizId: 1, playerId: 201, score: 85, ms: 3000, finished: true },
    // Round 2: tied avg 90 vs 90 -> +1 each
    { quizId: 2, playerId: 101, score: 90, ms: 3000, finished: true },
    { quizId: 2, playerId: 201, score: 90, ms: 2000, finished: true },
  ]
  const rows = computeGroupLeagueStandings(groups, [1, 2], attempts)
  assert.equal(rows[0].name, 'Nairobi FC')
  assert.equal(rows[0].leaguePoints, 4)
  assert.equal(rows[0].avgSum, 180)
  assert.equal(rows[1].name, 'Mombasa Stars')
  assert.equal(rows[1].leaguePoints, 1)
  assert.equal(rows[1].avgSum, 175)
})

test('canJoinTournament enforces status, end window, and max participant cap', () => {
  const now = Date.parse('2026-12-24T12:00:00Z')
  assert.deepEqual(
    canJoinTournament({ status: 'open', endsAt: '2026-12-25T12:00:00Z', maxParticipants: 4, currentCount: 2 }, now),
    { ok: true },
  )
  assert.equal(
    canJoinTournament({ status: 'closed', maxParticipants: 4, currentCount: 1 }, now).ok,
    false,
  )
  assert.equal(
    canJoinTournament({ status: 'active', endsAt: '2026-12-23T12:00:00Z', maxParticipants: 4, currentCount: 1 }, now).ok,
    false,
  )
  assert.equal(
    canJoinTournament({ status: 'active', maxParticipants: 2, currentCount: 2 }, now).ok,
    false,
  )
})

test('pickRandomOpponentChallenge picks FIFO oldest waiting opponent excluding self', () => {
  const waiting = [
    { id: 10, createdByPlayerId: 1, quizId: 5, createdAtMs: 1000 }, // self
    { id: 11, createdByPlayerId: 2, quizId: 6, createdAtMs: 3000 }, // newer
    { id: 12, createdByPlayerId: 3, quizId: 5, createdAtMs: 2000 }, // oldest eligible
  ]
  assert.equal(pickRandomOpponentChallenge(waiting, 1, null)?.id, 12)
  assert.equal(pickRandomOpponentChallenge(waiting, 1, 6)?.id, 11)
  assert.equal(pickRandomOpponentChallenge(waiting, 1, 999), null)
})
