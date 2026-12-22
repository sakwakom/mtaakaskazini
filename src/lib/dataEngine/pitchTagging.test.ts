import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applySubstitutionSwap,
  flipPitchCoords,
  formatMatchClock,
  getNumericShortcutDefs,
  shortSurname,
  shouldAutoFlipPossession,
} from './pitchTagging'
import { FOOTBALL_EVENTS } from './dictionary'

test('formatMatchClock handles regulation and stoppage time for football and rugby', () => {
  assert.deepEqual(formatMatchClock(0, 5, '1H', 'football'), {
    label: '00:05',
    stoppage: false,
    baseMinute: 0,
    displaySec: '05',
  })
  assert.deepEqual(formatMatchClock(45, 59, '1H', 'football'), {
    label: '45:59',
    stoppage: false,
    baseMinute: 45,
    displaySec: '59',
  })
  assert.deepEqual(formatMatchClock(47, 12, '1H', 'football'), {
    label: '45+2:12',
    stoppage: true,
    baseMinute: 45,
    displaySec: '12',
  })
  assert.deepEqual(formatMatchClock(93, 4, '2H', 'football'), {
    label: '90+3:04',
    stoppage: true,
    baseMinute: 90,
    displaySec: '04',
  })
  assert.deepEqual(formatMatchClock(42, 8, '1H', 'rugby'), {
    label: '40+2:08',
    stoppage: true,
    baseMinute: 40,
    displaySec: '08',
  })
  assert.deepEqual(formatMatchClock(81, 0, '2H', 'rugby'), {
    label: '80+1:00',
    stoppage: true,
    baseMinute: 80,
    displaySec: '00',
  })
})

test('shouldAutoFlipPossession triggers only for clear turnovers and defensive wins', () => {
  assert.equal(shouldAutoFlipPossession('football', 'tackle', 'won'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('football', 'interception'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('football', 'ball-recovery', 'won'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('football', 'gk-save', 'saved'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('football', 'pass', 'incomplete'), 'flip-to-opponent')

  assert.equal(shouldAutoFlipPossession('football', 'pass', 'complete'), null)
  assert.equal(shouldAutoFlipPossession('football', 'shot-in-box', 'on-target'), null)
  assert.equal(shouldAutoFlipPossession('football', 'goal', 'scored'), null)
  assert.equal(shouldAutoFlipPossession('football', 'gk-save', 'conceded'), null)

  assert.equal(shouldAutoFlipPossession('rugby', 'turnover', 'lost'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('rugby', 'penalty-conceded'), 'flip-to-opponent')
  assert.equal(shouldAutoFlipPossession('rugby', 'ball-carry', 'gain-line'), null)
})

test('applySubstitutionSwap swaps starter and bench flags immutably', () => {
  const roster = [
    { slotId: 'home-1', name: 'Starter A', isStarter: true },
    { slotId: 'home-2', name: 'Starter B', isStarter: true },
    { slotId: 'home-3', name: 'Bench C', isStarter: false },
  ]
  const swapped = applySubstitutionSwap(roster, 'home-1', 'home-3')
  assert.ok(swapped)
  assert.equal(swapped[0].isStarter, false)
  assert.equal(swapped[1].isStarter, true)
  assert.equal(swapped[2].isStarter, true)
  // Original roster untouched
  assert.equal(roster[0].isStarter, true)
  assert.equal(roster[2].isStarter, false)

  // Invalid swaps return null
  assert.equal(applySubstitutionSwap(roster, 'home-1', 'home-2'), null)
  assert.equal(applySubstitutionSwap(roster, 'home-3', 'home-1'), null)
  assert.equal(applySubstitutionSwap(roster, 'home-1', 'missing'), null)
  assert.equal(applySubstitutionSwap(roster, 'home-1', 'home-1'), null)
})

test('flipPitchCoords mirrors coordinates cleanly and clamps inside 0..100', () => {
  assert.deepEqual(flipPitchCoords({ x: 80, y: 25 }, false), { x: 80, y: 25 })
  assert.deepEqual(flipPitchCoords({ x: 80, y: 25 }, true), { x: 20, y: 75 })
  assert.deepEqual(flipPitchCoords({ x: 105, y: -4 }, false), { x: 100, y: 0 })
  assert.deepEqual(flipPitchCoords({ x: 105, y: -4 }, true), { x: 0, y: 100 })
})

test('getNumericShortcutDefs maps keys 1..9 and caps safely', () => {
  const mapped = getNumericShortcutDefs(FOOTBALL_EVENTS, 9)
  assert.equal(mapped.length, 9)
  assert.equal(mapped[0].key, '1')
  assert.equal(mapped[8].key, '9')
  assert.equal(getNumericShortcutDefs(FOOTBALL_EVENTS, 25).length, 9)
})

test('shortSurname returns compact surname for mobile buttons', () => {
  assert.equal(shortSurname('Benson Omala'), 'Omala')
  assert.equal(shortSurname('Alpha'), 'Alpha')
  assert.equal(shortSurname('  Kevin Omondi Jr  '), 'Jr')
})
