import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canAppearOnPublicLeaderboard,
  canParticipateInCompetitiveOrPrize,
  derivePlayerSafetyDefaults,
  generateSafePlayNickname,
  resolveAgeBand,
} from './quizSafety'

const REF = new Date('2026-06-15T12:00:00Z')

test('resolveAgeBand classifies under13, 13-17, and 18+ neutrally', () => {
  assert.equal(resolveAgeBand(2016, REF), 'under13')
  assert.equal(resolveAgeBand(2014, REF), 'under13')
  assert.equal(resolveAgeBand(2010, REF), '13-17')
  assert.equal(resolveAgeBand(2009, REF), '13-17')
  assert.equal(resolveAgeBand(2008, REF), '18+')
  assert.equal(resolveAgeBand(1995, REF), '18+')
  assert.equal(resolveAgeBand(1800, REF), null)
  assert.equal(resolveAgeBand(2030, REF), null)
  assert.equal(resolveAgeBand('', REF), null)
})

test('derivePlayerSafetyDefaults blocks minors from public standings by default', () => {
  assert.deepEqual(derivePlayerSafetyDefaults('under13'), {
    isMinor: true,
    publicLeaderboardOptIn: false,
    guardianVerified: false,
    routeToSafePlay: true,
  })
  assert.deepEqual(derivePlayerSafetyDefaults('13-17', false), {
    isMinor: true,
    publicLeaderboardOptIn: false,
    guardianVerified: false,
    routeToSafePlay: true,
  })
  assert.deepEqual(derivePlayerSafetyDefaults('13-17', true), {
    isMinor: true,
    publicLeaderboardOptIn: false,
    guardianVerified: true,
    routeToSafePlay: false,
  })
  assert.deepEqual(derivePlayerSafetyDefaults('18+'), {
    isMinor: false,
    publicLeaderboardOptIn: true,
    guardianVerified: false,
    routeToSafePlay: false,
  })
})

test('canAppearOnPublicLeaderboard and canParticipateInCompetitiveOrPrize enforce guardian gate', () => {
  assert.equal(
    canAppearOnPublicLeaderboard({ isMinor: true, ageBand: '13-17', guardianVerified: false, publicLeaderboardOptIn: true }),
    false,
  )
  assert.equal(
    canAppearOnPublicLeaderboard({ isMinor: true, ageBand: '13-17', guardianVerified: true, publicLeaderboardOptIn: false }),
    false,
  )
  assert.equal(
    canAppearOnPublicLeaderboard({ isMinor: true, ageBand: '13-17', guardianVerified: true, publicLeaderboardOptIn: true }),
    true,
  )
  assert.equal(
    canAppearOnPublicLeaderboard({ isMinor: false, ageBand: '18+', publicLeaderboardOptIn: true }),
    true,
  )
  assert.equal(
    canParticipateInCompetitiveOrPrize({ isMinor: true, ageBand: 'under13', guardianVerified: false }),
    false,
  )
  assert.equal(
    canParticipateInCompetitiveOrPrize({ isMinor: false, ageBand: '18+' }),
    true,
  )
})

test('generateSafePlayNickname produces deterministic readable nickname with seed', () => {
  const nick = generateSafePlayNickname(42)
  assert.match(nick, /^[A-Z][a-z]+ [A-Z][a-z]+ #\d{2}$/)
})
