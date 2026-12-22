import test from 'node:test'
import assert from 'node:assert/strict'
import { getEventDef } from '../../lib/dataEngine/dictionary'
import {
  DEFAULT_DEMO_DURATION_MS,
  DEMO_SCENARIOS,
  getDemoRoutePath,
  getGoalPromptAction,
  getScenariosForSport,
  getScoreDeltaForEvent,
  getSportConfig,
  getStepForTime,
  getTryPromptAction,
  isInsideOpponentPenaltyBox,
  promotePreviousPassToKeyPass,
  type DemoLedgerItem,
} from './demoScenarios'

test('both football and rugby have complete non-empty scenario suites', () => {
  const fb = getScenariosForSport('football')
  const rb = getScenariosForSport('rugby')
  assert.equal(fb.length, 5)
  assert.equal(rb.length, 6)
  assert.deepEqual(
    fb.map((s) => s.id),
    ['attacking', 'defensive', 'setpiece', 'football-counter', 'football-discipline'],
  )
  assert.deepEqual(
    rb.map((s) => s.id),
    [
      'rugby-attack',
      'rugby-defense',
      'rugby-lineout',
      'rugby-scrum',
      'rugby-kicking',
      'rugby-goal-line',
    ],
  )
})

test('demo route paths and prompt action helpers resolve per scenario', () => {
  assert.equal(getDemoRoutePath('football', 'pitch'), '/demo')
  assert.equal(getDemoRoutePath('football', 'lineup'), '/demo/football-lineup')
  assert.equal(getDemoRoutePath('rugby', 'pitch'), '/demo/rugby-pitch')
  assert.equal(getDemoRoutePath('rugby', 'lineup'), '/demo/rugby-lineup')

  const counter = DEMO_SCENARIOS.find((s) => s.id === 'football-counter')!
  assert.equal(getGoalPromptAction(counter).scorerName, 'Benson Omala')
  assert.equal(getGoalPromptAction(counter).assistName, 'Boniface Muchiri')

  const lineout = DEMO_SCENARIOS.find((s) => s.id === 'rugby-lineout')!
  assert.equal(getTryPromptAction(lineout).scorerName, 'Eugene Sifuna')
  assert.equal(getTryPromptAction(lineout).addConversion, false)
})

test('every scenario eventType exists in the real sport dictionary', () => {
  for (const sc of DEMO_SCENARIOS) {
    for (const item of sc.baseLedger) {
      assert.ok(
        getEventDef(sc.sport, item.eventType),
        `Unknown baseLedger eventType "${item.eventType}" in ${sc.id} (${sc.sport})`,
      )
    }
    for (const step of sc.steps) {
      for (const act of step.actions) {
        if (act.kind === 'metric') {
          assert.ok(
            getEventDef(sc.sport, act.eventType),
            `Unknown metric eventType "${act.eventType}" in ${sc.id} step ${step.id}`,
          )
          if (act.prerequisiteOpponentEvent) {
            assert.ok(
              getEventDef(sc.sport, act.prerequisiteOpponentEvent.eventType),
              `Unknown prerequisite eventType "${act.prerequisiteOpponentEvent.eventType}" in ${sc.id} step ${step.id}`,
            )
          }
          if (act.autoChainedEvent) {
            assert.ok(
              getEventDef(sc.sport, act.autoChainedEvent.eventType),
              `Unknown autoChained eventType "${act.autoChainedEvent.eventType}" in ${sc.id} step ${step.id}`,
            )
          }
        }
      }
    }
  }
})

test('every arm action references a valid player shirt number in its sport roster', () => {
  for (const sc of DEMO_SCENARIOS) {
    const cfg = getSportConfig(sc.sport)
    assert.ok(
      cfg.homeRoster.some((p) => p.shirtNumber === sc.initialShirt) ||
        cfg.awayRoster.some((p) => p.shirtNumber === sc.initialShirt),
    )
    for (const step of sc.steps) {
      assert.ok(
        step.lineupCaption && step.lineupCaption.length > 0,
        `Missing lineupCaption in ${sc.id} step ${step.id}`,
      )
      for (const act of step.actions) {
        if (act.kind === 'arm') {
          const list = act.side === 'home' ? cfg.homeRoster : cfg.awayRoster
          assert.ok(
            list.some((p) => p.shirtNumber === act.shirtNumber),
            `Missing shirt #${act.shirtNumber} on ${act.side} in ${sc.id} step ${step.id}`,
          )
        }
      }
    }
  }
})

test('step timelines are contiguous and action timestamps stay inside bounds', () => {
  for (const sc of DEMO_SCENARIOS) {
    assert.equal(sc.steps[0].startMs, 0, `${sc.id} must start at 0ms`)
    assert.equal(
      sc.steps[sc.steps.length - 1].endMs,
      sc.durationMs,
      `${sc.id} must end at durationMs`,
    )
    for (let i = 0; i < sc.steps.length; i++) {
      const step = sc.steps[i]
      assert.ok(step.startMs < step.endMs, `${sc.id} step ${step.id} has invalid range`)
      if (i > 0) {
        assert.equal(step.startMs, sc.steps[i - 1].endMs, `${sc.id} gap before step ${step.id}`)
      }
      for (const act of step.actions) {
        assert.ok(
          act.atMs >= step.startMs && act.atMs <= step.endMs,
          `${sc.id} step ${step.id} action atMs=${act.atMs} outside [${step.startMs}, ${step.endMs}]`,
        )
      }
    }
    assert.equal(getStepForTime(sc, 0).id, 1)
    assert.equal(getStepForTime(sc, sc.durationMs - 1).id, sc.steps.length)
  }
})

test('score deltas follow real Football and Rugby Union laws', () => {
  assert.equal(getScoreDeltaForEvent('football', 'goal', 'scored'), 1)
  assert.equal(getScoreDeltaForEvent('football', 'pass', 'complete'), 0)
  assert.equal(getScoreDeltaForEvent('rugby', 'try', 'scored'), 5)
  assert.equal(getScoreDeltaForEvent('rugby', 'conversion', 'made'), 2)
  assert.equal(getScoreDeltaForEvent('rugby', 'conversion', 'missed'), 0)
  assert.equal(getScoreDeltaForEvent('rugby', 'penalty-goal', 'made'), 3)
  assert.equal(getScoreDeltaForEvent('rugby', 'drop-goal', 'made'), 3)
})

test('getScenariosForSport scales all football and rugby scenarios to 45s with contiguous bounds', () => {
  for (const sport of ['football', 'rugby'] as const) {
    const list = getScenariosForSport(sport)
    for (const sc of list) {
      assert.equal(sc.durationMs, DEFAULT_DEMO_DURATION_MS, `${sc.id} must be 45s`)
      assert.equal(sc.steps[0].startMs, 0)
      assert.equal(sc.steps[sc.steps.length - 1].endMs, DEFAULT_DEMO_DURATION_MS)
      for (let i = 0; i < sc.steps.length; i++) {
        const step = sc.steps[i]
        assert.ok(step.startMs < step.endMs)
        if (i > 0) assert.equal(step.startMs, sc.steps[i - 1].endMs)
        for (const act of step.actions) {
          assert.ok(act.atMs >= step.startMs && act.atMs <= step.endMs)
        }
      }
    }
  }
})

test('isInsideOpponentPenaltyBox matches the SVG penalty box bounds for both sides', () => {
  assert.equal(isInsideOpponentPenaltyBox({ x: 88, y: 48 }, 'home'), true)
  assert.equal(isInsideOpponentPenaltyBox({ x: 90, y: 46 }, 'home'), true)
  assert.equal(isInsideOpponentPenaltyBox({ x: 88, y: 14 }, 'home'), false)
  assert.equal(isInsideOpponentPenaltyBox({ x: 76, y: 14 }, 'home'), false)
  assert.equal(isInsideOpponentPenaltyBox({ x: 14, y: 46 }, 'away'), true)
  assert.equal(isInsideOpponentPenaltyBox({ x: 14, y: 80 }, 'away'), false)
  assert.equal(isInsideOpponentPenaltyBox(null, 'home'), false)
})

test('promotePreviousPassToKeyPass promotes passes/crosses, skips box-touch, and stops on opponent events', () => {
  const withBoxTouch: DemoLedgerItem[] = [
    { id: '1', minute: 74, teamSide: 'home', playerName: 'Benson Omala', eventType: 'shot-in-box', label: 'Shot (In Box)' },
    { id: '2', minute: 74, teamSide: 'home', playerName: 'Benson Omala', eventType: 'box-touch', label: 'Box Touch', autoChained: true },
    { id: '3', minute: 74, teamSide: 'home', playerName: 'Boniface Muchiri', eventType: 'cross-left', label: 'Cross Left' },
  ]
  const res = promotePreviousPassToKeyPass(withBoxTouch, 'home')
  assert.equal(res.promotedPlayerName, 'Boniface Muchiri')
  assert.equal(res.promotedFromLabel, 'Cross Left')
  assert.equal(res.ledger[2].eventType, 'key-pass')
  assert.equal(res.ledger[2].badgeText, 'Auto Key Pass')
  assert.equal(res.ledger[2].promotedFrom, 'cross-left')

  const brokenByOpponent: DemoLedgerItem[] = [
    { id: '1', minute: 74, teamSide: 'home', playerName: 'Benson Omala', eventType: 'shot-in-box', label: 'Shot (In Box)' },
    { id: '2', minute: 74, teamSide: 'away', playerName: 'Randy Bakari', eventType: 'clearance', label: 'Clearance' },
    { id: '3', minute: 74, teamSide: 'home', playerName: 'Austin Odhiambo', eventType: 'pass', label: 'Pass' },
  ]
  const blocked = promotePreviousPassToKeyPass(brokenByOpponent, 'home')
  assert.equal(blocked.promotedPlayerName, null)
  assert.equal(blocked.ledger[2].eventType, 'pass')
})

test('football-counter and attacking use normal pass/cross actions before shot auto-promotion', () => {
  const counter = DEMO_SCENARIOS.find((s) => s.id === 'football-counter')!
  const step3Metrics = counter.steps[2].actions.filter((a) => a.kind === 'metric')
  const step4Metrics = counter.steps[3].actions.filter((a) => a.kind === 'metric')
  const step5Metrics = counter.steps[4].actions.filter((a) => a.kind === 'metric')
  assert.deepEqual(step3Metrics.map((m) => m.eventType), ['pass'])
  assert.deepEqual(step4Metrics.map((m) => m.eventType), ['cross-left'])
  assert.deepEqual(step5Metrics.map((m) => m.eventType), ['shot-in-box'])
  assert.ok(
    !counter.steps.flatMap((s) => s.actions).some((a) => a.kind === 'metric' && a.eventType === 'box-carry'),
    'football-counter must not follow a wing cross with a box-carry',
  )

  const attacking = DEMO_SCENARIOS.find((s) => s.id === 'attacking')!
  const attStep5Metrics = attacking.steps[4].actions.filter((a) => a.kind === 'metric')
  assert.deepEqual(attStep5Metrics.map((m) => m.eventType), ['pass'])
})

