import test from 'node:test'
import assert from 'node:assert/strict'
import {
  areHelpersAllowed,
  buildLengthHint,
  buildPeekHint,
  canAfford,
  pickWrongIndicesToEliminate,
} from './quizEconomy'
import { grade, norm } from './quizCore'

test('areHelpersAllowed disables helpers strictly in challenges and tournaments', () => {
  assert.equal(areHelpersAllowed({}), true)
  assert.equal(areHelpersAllowed({ challengeId: 12 }), false)
  assert.equal(areHelpersAllowed({ tournamentId: 5 }), false)
  assert.equal(areHelpersAllowed({ challengeId: 1, tournamentId: 2 }), false)
})

test('canAfford and helper hint generators behave safely', () => {
  assert.equal(canAfford(10, 10), true)
  assert.equal(canAfford(9, 10), false)
  assert.equal(canAfford(100, -1), false)

  assert.equal(buildPeekHint('Gor Mahia'), 'G__ M____')
  assert.equal(buildLengthHint('Gor Mahia'), '2 words · 8 letters')
  assert.deepEqual(pickWrongIndicesToEliminate(4, 2, 2), [0, 1])
  assert.deepEqual(pickWrongIndicesToEliminate(2, 0, 2), [])
})

test('norm and grade respect ignoreDefaultWords and Swahili stopwords', () => {
  assert.equal(norm('Harambee ya Taifa'), 'harambee taifa')
  assert.equal(norm('Harambee ya Taifa', false), 'harambee ya taifa')
  assert.equal(
    grade({ prompt: 'Q', type: 'text', acceptedAnswers: 'The Gor Mahia' }, null, 'gor mahia'),
    true,
  )
  assert.equal(
    grade({ prompt: 'Q', type: 'text', acceptedAnswers: 'The Gor Mahia' }, null, 'gor mahia', {
      ignoreDefaultWords: false,
    }),
    false,
  )
})
