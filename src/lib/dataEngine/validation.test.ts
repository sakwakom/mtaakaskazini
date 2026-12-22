import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { deriveAutoChainedEvents } from './flow'
import { runMatchQaAudit, validateEventIngestion, type ValidatableEvent } from './validation'

function ev(overrides: Partial<ValidatableEvent> & Pick<ValidatableEvent, 'eventUuid' | 'eventType'>): ValidatableEvent {
  return {
    teamSide: 'home',
    minute: 10,
    second: 0,
    period: '1H',
    ...overrides,
  }
}

describe('validation: shared hard refusals', () => {
  it('rejects out-of-range clock bounds', () => {
    const res = validateEventIngestion('football', ev({ eventUuid: 'u1', eventType: 'pass', minute: -1, second: 61 }), [])
    assert.equal(res.ok, false)
    assert.ok(res.errors.some((e) => e.code === 'CLOCK_BOUNDS'))
  })

  it('rejects invalid outcome or subType not in dictionary', () => {
    const badKeyPass = validateEventIngestion(
      'football',
      ev({ eventUuid: 'kp1', eventType: 'key-pass', outcome: 'incomplete' }),
      [],
    )
    assert.equal(badKeyPass.ok, false)
    assert.ok(badKeyPass.errors.some((e) => e.code === 'OUT_OF_SCOPE_OUTCOME'))

    const badProg = validateEventIngestion(
      'football',
      ev({ eventUuid: 'pp1', eventType: 'progressive-pass', outcome: 'incomplete' }),
      [],
    )
    assert.equal(badProg.ok, false)
    assert.ok(badProg.errors.some((e) => e.code === 'OUT_OF_SCOPE_OUTCOME'))
  })

  it('rejects unknown linkedEventUuid and duplicate bounce within 1s', () => {
    const missing = validateEventIngestion(
      'football',
      ev({ eventUuid: 'a1', eventType: 'block', linkedEventUuid: 'missing-uuid' }),
      [],
    )
    assert.ok(missing.errors.some((e) => e.code === 'UNKNOWN_LINK'))

    const dup = validateEventIngestion(
      'football',
      ev({ eventUuid: 'p2', eventType: 'pass', outcome: 'complete', playerSlot: 'home-8', minute: 12, second: 1 }),
      [ev({ eventUuid: 'p1', eventType: 'pass', outcome: 'complete', playerSlot: 'home-8', minute: 12, second: 0 })],
    )
    assert.ok(dup.errors.some((e) => e.code === 'DUPLICATE_EVENT'))
  })

  it('rejects actions after sent-off and after subbed-off (Rugby allows roll-on)', () => {
    const sentOff = validateEventIngestion(
      'football',
      ev({ eventUuid: 'p2', eventType: 'pass', playerSlot: 'home-5', minute: 40, second: 0 }),
      [ev({ eventUuid: 'r1', eventType: 'red-card', playerSlot: 'home-5', minute: 30, second: 0 })],
    )
    assert.ok(sentOff.errors.some((e) => e.code === 'PLAYER_SENT_OFF'))

    const subbedOut = validateEventIngestion(
      'football',
      ev({ eventUuid: 'p3', eventType: 'pass', playerSlot: 'home-9', minute: 70, second: 0 }),
      [
        ev({
          eventUuid: 's1',
          eventType: 'sub',
          playerSlot: 'home-19',
          secondaryPlayerSlot: 'home-9',
          minute: 60,
          second: 0,
        }),
      ],
    )
    assert.ok(subbedOut.errors.some((e) => e.code === 'PLAYER_SUBBED_OFF'))

    const rugbyRollOn = validateEventIngestion(
      'rugby',
      ev({ eventUuid: 'c1', eventType: 'ball-carry', playerSlot: 'home-9', minute: 55, second: 0, period: '2H' }),
      [
        ev({ eventUuid: 's1', eventType: 'sub', playerSlot: 'home-20', secondaryPlayerSlot: 'home-9', minute: 42, period: '2H' }),
        ev({ eventUuid: 's2', eventType: 'sub', playerSlot: 'home-9', secondaryPlayerSlot: 'home-20', minute: 50, period: '2H' }),
      ],
    )
    assert.equal(rugbyRollOn.ok, true)
  })

  it('rejects self-assist and team-mismatch assist', () => {
    const selfRes = validateEventIngestion(
      'football',
      ev({
        eventUuid: 'as1',
        eventType: 'assist',
        outcome: 'complete',
        playerSlot: 'home-10',
        secondaryPlayerSlot: 'home-10',
        linkedEventUuid: 'g1',
      }),
      [ev({ eventUuid: 'g1', eventType: 'goal', outcome: 'scored', playerSlot: 'home-10' })],
    )
    assert.ok(selfRes.errors.some((e) => e.code === 'SELF_ASSIST'))

    const oppRes = validateEventIngestion(
      'football',
      ev({
        eventUuid: 'as2',
        eventType: 'assist',
        outcome: 'complete',
        teamSide: 'away',
        playerSlot: 'away-10',
        linkedEventUuid: 'g1',
      }),
      [ev({ eventUuid: 'g1', eventType: 'goal', outcome: 'scored', teamSide: 'home', playerSlot: 'home-9' })],
    )
    assert.ok(oppRes.errors.some((e) => e.code === 'TEAM_MISMATCH_ASSIST'))
  })
})

describe('validation: Football & Rugby hard refusals', () => {
  it('enforces BLOCK_NO_SHOT strictly against shots/crosses (not passes)', () => {
    const passOnly = validateEventIngestion(
      'football',
      ev({ eventUuid: 'b1', eventType: 'block', outcome: 'complete', teamSide: 'away', minute: 15, second: 3 }),
      [ev({ eventUuid: 'p1', eventType: 'pass', outcome: 'complete', teamSide: 'home', minute: 15, second: 1 })],
    )
    assert.ok(passOnly.errors.some((e) => e.code === 'BLOCK_NO_SHOT'))

    const withShot = validateEventIngestion(
      'football',
      ev({ eventUuid: 'b2', eventType: 'block', outcome: 'complete', teamSide: 'away', minute: 15, second: 3 }),
      [ev({ eventUuid: 'sh1', eventType: 'shot-in-box', outcome: 'blocked', teamSide: 'home', minute: 15, second: 1 })],
    )
    assert.equal(withShot.ok, true)
  })

  it('enforces GK_SAVE_NO_SHOT, GOAL_DOUBLE_RESOLUTION, and GOAL_FROM_OWN_GOAL', () => {
    const noShot = validateEventIngestion(
      'football',
      ev({ eventUuid: 'gk1', eventType: 'gk-save', outcome: 'saved', teamSide: 'away', minute: 22, second: 5 }),
      [],
    )
    assert.ok(noShot.errors.some((e) => e.code === 'GK_SAVE_NO_SHOT'))

    const doubleGoal = validateEventIngestion(
      'football',
      ev({ eventUuid: 'g2', eventType: 'goal', outcome: 'scored', teamSide: 'home', linkedEventUuid: 'sh1', minute: 22, second: 5 }),
      [
        ev({ eventUuid: 'sh1', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'home', minute: 22, second: 1 }),
        ev({ eventUuid: 'g1', eventType: 'goal', outcome: 'scored', teamSide: 'home', linkedEventUuid: 'sh1', minute: 22, second: 3 }),
      ],
    )
    assert.ok(doubleGoal.errors.some((e) => e.code === 'GOAL_DOUBLE_RESOLUTION'))

    const ogAssist = validateEventIngestion(
      'football',
      ev({ eventUuid: 'as1', eventType: 'assist', outcome: 'complete', teamSide: 'home', linkedEventUuid: 'og1', minute: 30, second: 0 }),
      [ev({ eventUuid: 'og1', eventType: 'own-goal', outcome: 'scored', teamSide: 'away', minute: 30, second: 0 })],
    )
    assert.ok(ogAssist.errors.some((e) => e.code === 'GOAL_FROM_OWN_GOAL'))
  })

  it('enforces SECOND_YELLOW_NO_FIRST and DOUBLE_YELLOW', () => {
    const noFirst = validateEventIngestion(
      'football',
      ev({ eventUuid: 'sy1', eventType: 'second-yellow', playerSlot: 'home-4', minute: 50 }),
      [],
    )
    assert.ok(noFirst.errors.some((e) => e.code === 'SECOND_YELLOW_NO_FIRST'))

    const doubleY = validateEventIngestion(
      'football',
      ev({ eventUuid: 'y2', eventType: 'yellow-card', playerSlot: 'home-4', minute: 50 }),
      [ev({ eventUuid: 'y1', eventType: 'yellow-card', playerSlot: 'home-4', minute: 20 })],
    )
    assert.ok(doubleY.errors.some((e) => e.code === 'DOUBLE_YELLOW'))
  })

  it('enforces Rugby CONVERSION_NO_TRY, DOUBLE_CONVERSION, and RUGBY_ASSIST_NO_PARENT', () => {
    const noTry = validateEventIngestion(
      'rugby',
      ev({ eventUuid: 'c1', eventType: 'conversion', outcome: 'made', minute: 12 }),
      [],
    )
    assert.ok(noTry.errors.some((e) => e.code === 'CONVERSION_NO_TRY'))

    const doubleConv = validateEventIngestion(
      'rugby',
      ev({ eventUuid: 'c2', eventType: 'conversion', outcome: 'made', linkedEventUuid: 't1', minute: 13 }),
      [
        ev({ eventUuid: 't1', eventType: 'try', outcome: 'scored', minute: 12 }),
        ev({ eventUuid: 'c1', eventType: 'conversion', outcome: 'made', linkedEventUuid: 't1', minute: 12, second: 30 }),
      ],
    )
    assert.ok(doubleConv.errors.some((e) => e.code === 'DOUBLE_CONVERSION'))

    const orphanAssist = validateEventIngestion(
      'rugby',
      ev({ eventUuid: 'ra1', eventType: 'rugby-assist', subType: 'try-assist', outcome: 'complete', minute: 30 }),
      [],
    )
    assert.ok(orphanAssist.errors.some((e) => e.code === 'RUGBY_ASSIST_NO_PARENT'))
  })
})

describe('flow: period boundary & new auto-chaining rules', () => {
  it('does NOT auto-assist across 1H -> 2H period boundary', () => {
    const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
      'football',
      {
        eventUuid: 'g-2h',
        teamSide: 'home',
        playerSlot: 'home-9',
        playerName: 'Striker',
        eventType: 'goal',
        outcome: 'scored',
        minute: 46,
        second: 0,
        period: '2H',
        recordedAt: '2026-01-01T00:00:00Z',
      },
      [
        {
          eventUuid: 'p-1h',
          teamSide: 'home',
          playerSlot: 'home-10',
          playerName: 'Creator',
          eventType: 'pass',
          outcome: 'complete',
          minute: 45,
          second: 40,
          period: '1H',
        },
      ],
    )
    assert.equal(enrichedPrimary.secondaryPlayerName, undefined)
    assert.equal(extraEvents.length, 0)
  })

  it('auto-upgrades shot builder pass to key-pass and second-yellow to red-card', () => {
    const shotRes = deriveAutoChainedEvents(
      'football',
      {
        eventUuid: 'sh-1',
        teamSide: 'home',
        playerSlot: 'home-9',
        playerName: 'Striker',
        eventType: 'shot-in-box',
        outcome: 'on-target',
        minute: 20,
        second: 8,
        period: '1H',
        recordedAt: '2026-01-01T00:00:00Z',
      },
      [
        {
          eventUuid: 'p-1',
          teamSide: 'home',
          playerSlot: 'home-10',
          playerName: 'Creator',
          eventType: 'pass',
          outcome: 'complete',
          minute: 20,
          second: 3,
          period: '1H',
        },
      ],
    )
    assert.ok(shotRes.extraEvents.some((e) => e.eventType === 'key-pass' && e.linkedEventUuid === 'sh-1'))

    const syRes = deriveAutoChainedEvents(
      'football',
      {
        eventUuid: 'sy-1',
        teamSide: 'home',
        playerSlot: 'home-4',
        playerName: 'Defender',
        eventType: 'second-yellow',
        minute: 60,
        second: 0,
        period: '2H',
        recordedAt: '2026-01-01T00:00:00Z',
      },
      [
        {
          eventUuid: 'y-1',
          teamSide: 'home',
          playerSlot: 'home-4',
          playerName: 'Defender',
          eventType: 'yellow-card',
          minute: 15,
          second: 0,
          period: '1H',
        },
      ],
    )
    assert.ok(syRes.extraEvents.some((e) => e.eventType === 'red-card' && e.subType === 'second-yellow' && e.linkedEventUuid === 'sy-1'))
  })

  it('auto-classifies Rugby ruck speed from videoStartMs/videoEndMs', () => {
    const fast = deriveAutoChainedEvents(
      'rugby',
      {
        eventUuid: 'rk-1',
        teamSide: 'home',
        eventType: 'ruck',
        outcome: 'won',
        minute: 5,
        second: 0,
        period: '1H',
        videoStartMs: 1000,
        videoEndMs: 3200,
        recordedAt: '2026-01-01T00:00:00Z',
      },
      [],
    )
    assert.equal(fast.enrichedPrimary.subType, 'under-3s')

    const slow = deriveAutoChainedEvents(
      'rugby',
      {
        eventUuid: 'rk-2',
        teamSide: 'home',
        eventType: 'ruck',
        outcome: 'won',
        minute: 6,
        second: 0,
        period: '1H',
        videoStartMs: 1000,
        videoEndMs: 5500,
        recordedAt: '2026-01-01T00:00:00Z',
      },
      [],
    )
    assert.equal(slow.enrichedPrimary.subType, 'over-3s')
  })
})

describe('validation: soft QA warnings', () => {
  it('flags unassigned goal, missing coords, outfield GK, dangling shot, and rapid scores', () => {
    const warnings = runMatchQaAudit(
      'football',
      [
        ev({ eventUuid: 'g1', eventType: 'goal', outcome: 'scored', minute: 10, second: 0 }),
        ev({ eventUuid: 'g2', eventType: 'goal', outcome: 'scored', teamSide: 'away', playerSlot: 'away-9', playerName: 'Away #9', minute: 10, second: 10, pitchX: 90, pitchY: 50 }),
        ev({ eventUuid: 'gk1', eventType: 'gk-save', outcome: 'saved', playerSlot: 'home-9', playerName: 'Striker', minute: 20, second: 0 }),
        ev({ eventUuid: 'sh1', eventType: 'shot-in-box', outcome: 'on-target', playerSlot: 'home-9', playerName: 'Striker', minute: 35, second: 0, pitchX: 88, pitchY: 52 }),
      ],
      {
        home: [
          { slotId: 'home-1', name: 'Keeper', position: 'GK', isStarter: true },
          { slotId: 'home-9', name: 'Striker', position: 'S', isStarter: true },
        ],
      },
    )
    const codes = new Set(warnings.map((w) => w.code))
    assert.ok(codes.has('UNASSIGNED_KEY_EVENT'))
    assert.ok(codes.has('MISSING_PITCH_COORDS'))
    assert.ok(codes.has('RAPID_OPPOSING_SCORES'))
    assert.ok(codes.has('OUTFIELD_GK_ACTION'))
    assert.ok(codes.has('DANGLING_SHOT_ON_TARGET'))
  })

  it('respects Rugby 60s sin-bin clock-drift grace buffer', () => {
    const warnings = runMatchQaAudit('rugby', [
      ev({ eventUuid: 'y1', eventType: 'yellow-card', playerSlot: 'home-7', playerName: 'Flanker', minute: 20, second: 0 }),
      ev({ eventUuid: 't1', eventType: 'tackle', playerSlot: 'home-7', playerName: 'Flanker', minute: 25, second: 0 }),
      ev({ eventUuid: 't2', eventType: 'tackle', playerSlot: 'home-7', playerName: 'Flanker', minute: 29, second: 30 }),
    ])
    const binFlags = warnings.filter((w) => w.code === 'SIN_BIN_ACTIVITY')
    assert.equal(binFlags.length, 1)
    assert.equal(binFlags[0].eventUuid, 't1')
  })
})
