import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_ONBOARDING_STATE,
  PITCH_TAGGER_TOUR_STEPS,
  VIDEO_TAGGER_TOUR_STEPS,
  completeTour,
  computePopoverPosition,
  disableHintsGlobally,
  enableHintsAndResetTour,
  isTourBlockedHotkey,
  markMicroTipSeen,
  onboardingStorageKey,
  parseOnboardingState,
  resolveTourStep,
  shouldAutoStartTour,
  shouldShowMicroTip,
} from './onboarding'

test('parseOnboardingState falls back cleanly for missing or corrupt JSON', () => {
  assert.deepEqual(parseOnboardingState(null), DEFAULT_ONBOARDING_STATE)
  assert.deepEqual(parseOnboardingState('{not-json'), DEFAULT_ONBOARDING_STATE)
  const partial = parseOnboardingState(JSON.stringify({ hintsEnabled: false, completedTours: { videoTagger: true } }))
  assert.equal(partial.hintsEnabled, false)
  assert.equal(partial.completedTours.videoTagger, true)
  assert.equal(partial.completedTours.pitchTagger, false)
  assert.equal(partial.seenMicroTips.holdOptions, false)
})

test('auto-start gating honors master toggle and completedTours', () => {
  assert.equal(shouldAutoStartTour(DEFAULT_ONBOARDING_STATE, 'pitchTagger'), true)
  const donePitch = completeTour(DEFAULT_ONBOARDING_STATE, 'pitchTagger')
  assert.equal(shouldAutoStartTour(donePitch, 'pitchTagger'), false)
  assert.equal(shouldAutoStartTour(donePitch, 'videoTagger'), true)

  const disabled = disableHintsGlobally(DEFAULT_ONBOARDING_STATE)
  assert.equal(shouldAutoStartTour(disabled, 'pitchTagger'), false)
  assert.equal(shouldAutoStartTour(disabled, 'videoTagger'), false)

  const reenabled = enableHintsAndResetTour(donePitch, 'pitchTagger')
  assert.equal(reenabled.hintsEnabled, true)
  assert.equal(shouldAutoStartTour(reenabled, 'pitchTagger'), true)
})

test('micro-tips show only once when hints are enabled', () => {
  assert.equal(shouldShowMicroTip(DEFAULT_ONBOARDING_STATE, 'pitchMapTap'), true)
  const seen = markMicroTipSeen(DEFAULT_ONBOARDING_STATE, 'pitchMapTap')
  assert.equal(shouldShowMicroTip(seen, 'pitchMapTap'), false)
  assert.equal(shouldShowMicroTip(seen, 'holdOptions'), true)
  assert.equal(shouldShowMicroTip(disableHintsGlobally(DEFAULT_ONBOARDING_STATE), 'holdOptions'), false)
})

test('reactive Pitch Tagger Step 3 switches targetId and copy between grid and pitch', () => {
  const step3 = PITCH_TAGGER_TOUR_STEPS[2]
  const gridResolved = resolveTourStep(step3, 'grid')
  const pitchResolved = resolveTourStep(step3, 'pitch')
  assert.equal(gridResolved.targetId, 'lineup-grid')
  assert.equal(pitchResolved.targetId, 'pitch-map-canvas')
  assert.match(pitchResolved.title, /Pitch/i)
  assert.match(gridResolved.title, /Lineup/i)
  assert.equal(VIDEO_TAGGER_TOUR_STEPS.length, 5)
})

test('computePopoverPosition clamps inside viewport and flips when preferred side lacks space', () => {
  const viewport = { width: 1280, height: 800 }
  const pop = { width: 320, height: 180 }

  // Target near right edge prefers right -> should flip to left
  const rightEdge = { top: 200, left: 1000, width: 250, height: 220, right: 1250, bottom: 420 }
  const posLeft = computePopoverPosition(rightEdge, viewport, pop, 'right')
  assert.equal(posLeft.resolvedPlacement, 'left')
  assert.ok(posLeft.left >= 14)
  assert.ok(posLeft.left + pop.width <= rightEdge.left)

  // Target near bottom prefers bottom -> should flip to top
  const bottomEdge = { top: 680, left: 200, width: 400, height: 100, right: 600, bottom: 780 }
  const posTop = computePopoverPosition(bottomEdge, viewport, pop, 'bottom')
  assert.equal(posTop.resolvedPlacement, 'top')
  assert.ok(posTop.top + pop.height <= bottomEdge.top)

  // Missing target centers cleanly
  const centered = computePopoverPosition(null, viewport, pop, 'bottom')
  assert.equal(centered.resolvedPlacement, 'center')
  assert.equal(centered.left, Math.round((1280 - 320) / 2))
})

test('isTourBlockedHotkey catches live tagging hotkeys cleanly', () => {
  assert.equal(isTourBlockedHotkey(' ', 'Space'), true)
  assert.equal(isTourBlockedHotkey('a'), true)
  assert.equal(isTourBlockedHotkey('S'), true)
  assert.equal(isTourBlockedHotkey('1'), true)
  assert.equal(isTourBlockedHotkey('9'), true)
  assert.equal(isTourBlockedHotkey('z'), true)
  assert.equal(isTourBlockedHotkey('ArrowRight'), false)
  assert.equal(isTourBlockedHotkey('Escape'), false)
})

test('onboardingStorageKey isolates progress per user on shared devices', () => {
  assert.equal(onboardingStorageKey(null), 'ki-onboarding-v1:anon')
  assert.equal(onboardingStorageKey('user-1'), 'ki-onboarding-v1:user-1')
  assert.notEqual(onboardingStorageKey('user-1'), onboardingStorageKey('user-2'))
  assert.equal(onboardingStorageKey('bad/key:chars!'), 'ki-onboarding-v1:badkeychars')
})

