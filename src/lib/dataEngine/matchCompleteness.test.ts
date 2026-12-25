import assert from 'node:assert/strict'
import test from 'node:test'
import { auditStartupRaiseQa, computeMatchCompleteness } from './matchCompleteness'

test('computeMatchCompleteness flags missing lineups and score/event mismatch', () => {
  const ok = computeMatchCompleteness({
    sportKind: 'football',
    status: 'finished',
    homeScore: 2,
    awayScore: 1,
    homeLineupComplete: true,
    awayLineupComplete: true,
    events: [
      { type: 'goal', team: 'home' },
      { type: 'penalty', team: 'home' },
      { type: 'own-goal', team: 'away' },
    ],
  })
  assert.equal(ok.readyToPublish, true)
  assert.equal(ok.issues.length, 0)

  const mismatch = computeMatchCompleteness({
    sportKind: 'football',
    status: 'finished',
    homeScore: 2,
    awayScore: 1,
    homeLineupComplete: true,
    awayLineupComplete: false,
    events: [{ type: 'goal', team: 'home' }],
  })
  assert.equal(mismatch.readyToPublish, false)
  assert.equal(mismatch.issues.length, 2)
})

test('auditStartupRaiseQa catches unsourced and invalid funding raises', () => {
  assert.equal(
    auditStartupRaiseQa({
      startup: 'PayKenya',
      amount: 1_500_000,
      sourceLabel: 'TechCabal',
      sourceUrl: 'https://techcabal.com/story',
    }).ok,
    true,
  )
  const bad = auditStartupRaiseQa({
    startup: 'PayKenya',
    amount: 0,
    sourceLabel: '',
    sourceUrl: 'not-a-url',
  })
  assert.equal(bad.ok, false)
  assert.equal(bad.warnings.length, 3)
})
