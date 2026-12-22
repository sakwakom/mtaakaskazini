import { describe, expect, it } from 'vitest'
import { buildFormationTokens } from '@/lib/dataEngine/pitchGeometry'

const makeRoster = (side: 'home' | 'away', count: number) =>
  Array.from({ length: count }, (_, i) => ({
    slotId: `${side}-${i + 1}`,
    name: `${side === 'home' ? 'Home' : 'Away'} Player ${i + 1}`,
    shirtNumber: i + 1,
  }))

describe('buildFormationTokens', () => {
  it('keeps all football starters strictly inside their own halves', () => {
    const tokens = buildFormationTokens('football', makeRoster('home', 11), makeRoster('away', 11))
    expect(tokens).toHaveLength(22)
    for (const tok of tokens) {
      if (tok.teamSide === 'home') {
        expect(tok.x).toBeLessThanOrEqual(46)
      } else {
        expect(tok.x).toBeGreaterThanOrEqual(54)
      }
    }
  })

  it('keeps all rugby starters strictly inside their own halves', () => {
    const tokens = buildFormationTokens('rugby', makeRoster('home', 15), makeRoster('away', 15))
    expect(tokens).toHaveLength(30)
    for (const tok of tokens) {
      if (tok.teamSide === 'home') {
        expect(tok.x).toBeLessThanOrEqual(46)
      } else {
        expect(tok.x).toBeGreaterThanOrEqual(54)
      }
    }
  })

  it('mirrors all player x coordinates when flipSides is true', () => {
    const base = buildFormationTokens('rugby', makeRoster('home', 15), makeRoster('away', 15))
    const flipped = buildFormationTokens('rugby', makeRoster('home', 15), makeRoster('away', 15), {
      flipSides: true,
    })
    expect(flipped).toHaveLength(base.length)
    for (let i = 0; i < base.length; i++) {
      expect(flipped[i].x).toBe(100 - base[i].x)
      expect(flipped[i].y).toBe(base[i].y)
    }
  })

  it('handles single-side rosters cleanly when the opponent roster is empty', () => {
    const homeOnly = buildFormationTokens('football', makeRoster('home', 11), [])
    expect(homeOnly).toHaveLength(11)
    expect(homeOnly.every((t) => t.teamSide === 'home' && t.x <= 46)).toBe(true)

    const awayOnly = buildFormationTokens('rugby', [], makeRoster('away', 15))
    expect(awayOnly).toHaveLength(15)
    expect(awayOnly.every((t) => t.teamSide === 'away' && t.x >= 54)).toBe(true)
  })
})
