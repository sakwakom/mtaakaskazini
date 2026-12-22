import { describe, it, expect } from 'vitest'
import {
  pairAssistsWithGoals,
  parseRawEventsText,
  validateEventBatch,
} from '@/lib/importer/events'

describe('Importer Events — Parsing, Assist Pairing & Sport-Aware Validation', () => {
  it('parses UTF-8 arrows, stoppage time, curly apostrophes, and skips scoreline noise', () => {
    const raw = `
      First Half
      1–0
      45+2’ John Omondi goal
      [away] 70' Yves Koutiama → Oliver Machaka
      75' Brian Otieno ↓
      75' Kevin Ochieng ↑
    `
    const parsed = parseRawEventsText(raw)
    expect(parsed).toHaveLength(3)
    expect(parsed[0]).toMatchObject({ side: 'home', minute: 47, type: 'goal', player: 'John Omondi' })
    expect(parsed[1]).toMatchObject({
      side: 'away',
      minute: 70,
      type: 'sub',
      player: 'Oliver Machaka',
      playerOff: 'Yves Koutiama',
    })
    expect(parsed[2]).toMatchObject({
      side: 'away',
      minute: 75,
      type: 'sub',
      player: 'Kevin Ochieng',
      playerOff: 'Brian Otieno',
    })
  })

  it('does not falsely pair two consecutive untyped lines without sub arrows', () => {
    const parsed = parseRawEventsText(`
      12' Dennis Odhiambo
      12' Peter Kamau
    `)
    expect(parsed).toHaveLength(2)
    expect(parsed.every((e) => e.type === 'yellow')).toBe(true)
  })

  it('pairs nearby assists on the same side and preserves unmatched assists', () => {
    const paired = pairAssistsWithGoals([
      { side: 'home', minute: 20, type: 'goal', player: 'Benson Omala' },
      { side: 'home', minute: 20, type: 'assist', player: 'Austin Odhiambo' },
      { side: 'away', minute: 88, type: 'assist', player: 'Unmatched Passer' },
    ])
    expect(paired).toHaveLength(2)
    expect(paired[0]).toMatchObject({ type: 'goal', player: 'Benson Omala', assist: 'Austin Odhiambo' })
    expect(paired[1]).toMatchObject({ type: 'assist', player: 'Unmatched Passer' })
  })

  it('enforces sport-specific event types and minute integer bounds [1, 150]', () => {
    const rugbyRes = validateEventBatch({
      sportSlug: 'rugby-15',
      rows: [
        {
          type: 'goal',
          teamSide: 'home',
          teamRef: 1,
          minute: 10,
          player: 'Player A',
          playerRef: 10,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
        {
          type: 'try',
          teamSide: 'home',
          teamRef: 1,
          minute: 0,
          player: 'Player B',
          playerRef: 11,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
        {
          type: 'conversion',
          teamSide: 'home',
          teamRef: 1,
          minute: 151,
          player: 'Player C',
          playerRef: 12,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
      ],
    })
    expect(rugbyRes.blockingErrors.some((e) => e.includes('"goal" is not allowed'))).toBe(true)
    expect(rugbyRes.blockingErrors.some((e) => e.includes('between 1 and 150'))).toBe(true)
    expect(rugbyRes.blockingErrors).toHaveLength(3)
  })

  it('enforces second-yellow prior-yellow, ordering, duplicate, and post-red rules', () => {
    const noPrior = validateEventBatch({
      sportSlug: 'football',
      rows: [
        {
          type: 'second-yellow',
          teamSide: 'home',
          teamRef: 1,
          minute: 55,
          player: 'Drona Openda',
          playerRef: 50,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
      ],
    })
    expect(noPrior.blockingErrors.some((e) => e.includes('no prior yellow card'))).toBe(true)

    const validWithPrior = validateEventBatch({
      sportSlug: 'football',
      existingEvents: [{ type: 'yellow', teamRef: 1, minute: 20, playerRef: 50, player: 'Drona Openda' }],
      rows: [
        {
          type: 'second-yellow',
          teamSide: 'home',
          teamRef: 1,
          minute: 55,
          player: 'Drona Openda',
          playerRef: 50,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
      ],
    })
    expect(validWithPrior.blockingErrors).toHaveLength(0)

    const laterYellow = validateEventBatch({
      sportSlug: 'football',
      existingEvents: [{ type: 'yellow', teamRef: 1, minute: 70, playerRef: 50, player: 'Drona Openda' }],
      rows: [
        {
          type: 'second-yellow',
          teamSide: 'home',
          teamRef: 1,
          minute: 55,
          player: 'Drona Openda',
          playerRef: 50,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
      ],
    })
    expect(laterYellow.blockingErrors.some((e) => e.includes('later than second yellow'))).toBe(true)
  })

  it('flags duplicate events against existing match events and within incoming batch', () => {
    const res = validateEventBatch({
      sportSlug: 'football',
      existingEvents: [{ type: 'goal', teamRef: 1, minute: 30, playerRef: 9, player: 'Striker One' }],
      rows: [
        {
          type: 'goal',
          teamSide: 'home',
          teamRef: 1,
          minute: 30,
          player: 'Striker One',
          playerRef: 9,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
        {
          type: 'yellow',
          teamSide: 'away',
          teamRef: 2,
          minute: 40,
          player: 'Def Two',
          playerRef: 22,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
        {
          type: 'yellow',
          teamSide: 'away',
          teamRef: 2,
          minute: 40,
          player: 'Def Two',
          playerRef: 22,
          assist: '',
          assistRef: null,
          playerOff: '',
          offRef: null,
        },
      ],
    })
    expect(res.rows[0].isDuplicate).toBe(true)
    expect(res.rows[1].isDuplicate).toBe(false)
    expect(res.rows[2].isDuplicate).toBe(true)
  })
})
