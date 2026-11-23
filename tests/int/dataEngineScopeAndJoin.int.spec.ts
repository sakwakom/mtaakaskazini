/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, expect, it, vi } from 'vitest'
import { signDualJoinToken, verifyDualJoinToken } from '@/lib/dataEngine/dualJoin'
import {
  canAccessAgentMatch,
  getScopedMatchesWhere,
  getSuperAgentOversight,
} from '@/lib/dataEngine/scope'

describe('Data Engine Dual-Agent Join & Role Scoping', () => {
  it('signs and verifies dual-join HMAC tokens and rejects tampering, wrong match, or expiry', () => {
    const token = signDualJoinToken(42, 'away', 24)
    expect(verifyDualJoinToken(token, 42)).toEqual({ side: 'away' })
    expect(verifyDualJoinToken(token, '42')).toEqual({ side: 'away' })
    expect(verifyDualJoinToken(token, 99)).toBeNull()

    const [p, s] = token.split('.')
    const tampered = `${p}.${s.slice(0, -1)}${s.endsWith('a') ? 'b' : 'a'}`
    expect(verifyDualJoinToken(tampered, 42)).toBeNull()

    const expired = signDualJoinToken(42, 'home', -1)
    expect(verifyDualJoinToken(expired, 42)).toBeNull()
  })

  it('scopes Team Agent to own matches, Super Agent to overseen agents/comps, and Admin to all', async () => {
    const teamUser = { id: 10, role: 'reader', roles: ['team-agent'] }
    const superUser = { id: 20, role: 'reader', roles: ['super-agent'] }
    const adminUser = { id: 1, role: 'admin', roles: ['admin'] }

    const payloadMock = {
      find: vi.fn().mockImplementation(async ({ collection }: any) => {
        if (collection === 'agent-competitions') {
          return { docs: [{ id: 100, invitedAgents: [10, { id: 11 }] }] }
        }
        if (collection === 'agent-invites') {
          return { docs: [{ acceptedBy: 12 }] }
        }
        return { docs: [] }
      }),
    } as any

    expect(await getScopedMatchesWhere(payloadMock, adminUser)).toBeUndefined()

    const teamWhere = await getScopedMatchesWhere(payloadMock, teamUser)
    expect(teamWhere).toEqual({
      or: [
        { createdBy: { equals: 10 } },
        { homeAgent: { equals: 10 } },
        { awayAgent: { equals: 10 } },
      ],
    })

    const oversight = await getSuperAgentOversight(payloadMock, superUser)
    expect(oversight.ownedCompIds).toEqual([100])
    expect(oversight.overseenAgentIds).toEqual([10, 11, 12])

    const superWhere = await getScopedMatchesWhere(payloadMock, superUser)
    expect(superWhere?.or).toHaveLength(4)

    expect(
      await canAccessAgentMatch(payloadMock, superUser, {
        createdBy: 12,
        homeAgent: 12,
        awayAgent: null,
      }),
    ).toBe(true)

    expect(
      await canAccessAgentMatch(payloadMock, superUser, {
        createdBy: 99,
        homeAgent: 99,
        awayAgent: null,
        agentCompetition: 100,
      }),
    ).toBe(true)

    expect(
      await canAccessAgentMatch(payloadMock, teamUser, {
        createdBy: 12,
        homeAgent: 12,
        awayAgent: null,
      }),
    ).toBe(false)
  })
})
