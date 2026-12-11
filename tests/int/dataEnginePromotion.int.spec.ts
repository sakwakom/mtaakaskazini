/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest'
import { recompileAgentMatch, promoteAgentMatch } from '@/lib/dataEngine/promote'

function makePayload() {
  const writes: { collection: string; op: string }[] = []
  const am: any = {
    id: 'am-1',
    sportKind: 'football',
    sport: 1,
    homeTeam: 10,
    awayTeam: 20,
    homeName: 'Home',
    awayName: 'Away',
    kickoff: '2026-12-11T00:00:00.000Z',
    status: 'scheduled',
    globalMatch: null,
  }
  const payload: any = {
    async findByID({ collection }: any) {
      if (collection === 'agent-matches') return { ...am }
      if (collection === 'agent-competitions') return null
      return null
    },
    async find() {
      return { docs: [], hasNextPage: false }
    },
    async update({ collection, data }: any) {
      writes.push({ collection, op: 'update' })
      if (collection === 'agent-matches' && data?.globalMatch) am.globalMatch = data.globalMatch
      return { ...am }
    },
    async create({ collection, data }: any) {
      writes.push({ collection, op: 'create' })
      if (collection === 'competitions') return { id: 'comp-global' }
      if (collection === 'squad-players') return { id: 'sp-1' }
      if (collection === 'matches') return { id: 'match-global-1' }
      return { id: 'x' }
    },
  }
  return { payload, writes }
}

describe('Agent sync must not auto-promote to the global layer', () => {
  it('recompileAgentMatch writes only agent-matches (never global matches)', async () => {
    const { payload, writes } = makePayload()
    await recompileAgentMatch(payload, 'am-1')
    expect(writes.some((w) => w.collection === 'matches')).toBe(false)
    expect(writes.every((w) => w.collection === 'agent-matches')).toBe(true)
  })

  it('promoteAgentMatch is the only function that writes global matches', async () => {
    const { payload, writes } = makePayload()
    const res = await promoteAgentMatch(payload, 'am-1')
    expect(res.promotedMatchId).toBe('match-global-1')
    expect(writes.some((w) => w.collection === 'matches' && w.op === 'create')).toBe(true)
  })
})
