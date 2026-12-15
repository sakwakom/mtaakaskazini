/* eslint-disable @typescript-eslint/no-explicit-any */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { signDualJoinToken, verifyDualJoinToken } from '@/lib/dataEngine/dualJoin'
import {
  canAccessAgentMatch,
  getScopedMatchesWhere,
  getSuperAgentOversight,
} from '@/lib/dataEngine/scope'

describe('Data Engine Dual-Agent Join & Role Scoping', () => {
  const originalSecret = process.env.PAYLOAD_SECRET
  beforeEach(() => {
    process.env.PAYLOAD_SECRET = 'test-dual-join-secret'
  })
  afterEach(() => {
    if (originalSecret === undefined) delete process.env.PAYLOAD_SECRET
    else process.env.PAYLOAD_SECRET = originalSecret
  })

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

  it('scopes Team Agent (including per-video ACLs), Individual Agent, Super Agent, and Admin', async () => {
    const teamUser = { id: 10, role: 'reader', roles: ['team-agent'] }
    const soloUser = { id: 15, role: 'reader', roles: ['individual-agent'] }
    const superUser = { id: 20, role: 'reader', roles: ['super-agent'] }
    const adminUser = { id: 1, role: 'admin', roles: ['admin'] }

    const payloadMock = {
      find: vi.fn().mockImplementation(async ({ collection, where }: any) => {
        if (collection === 'agent-competitions') {
          return { docs: [{ id: 100, invitedAgents: [10, { id: 11 }] }] }
        }
        if (collection === 'agent-invites') {
          const isTeamQuery = JSON.stringify(where || {}).includes('"acceptedBy":{"equals":10}')
          if (isTeamQuery) {
            return {
              docs: [
                {
                  acceptedBy: 10,
                  agentCompetition: 100,
                  accessScope: 'selected-matches',
                  allowedMatches: [501],
                },
              ],
            }
          }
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
        { assignedAgents: { equals: 10 } },
        { id: { in: [501] } },
      ],
    })

    const soloWhere = await getScopedMatchesWhere(payloadMock, soloUser)
    expect(soloWhere).toEqual({
      or: [
        { createdBy: { equals: 15 } },
        { assignedAgents: { equals: 15 } },
      ],
    })

    const oversight = await getSuperAgentOversight(payloadMock, superUser)
    expect(oversight.ownedCompIds).toEqual([100])
    expect(oversight.overseenAgentIds).toEqual([10, 11, 12])

    const superWhere = await getScopedMatchesWhere(payloadMock, superUser)
    expect(superWhere?.or).toHaveLength(5)

    expect(
      await canAccessAgentMatch(payloadMock, superUser, {
        id: 502,
        createdBy: 12,
        homeAgent: 12,
        awayAgent: null,
      }),
    ).toBe(true)

    expect(
      await canAccessAgentMatch(payloadMock, superUser, {
        id: 503,
        createdBy: 99,
        homeAgent: 99,
        awayAgent: null,
        agentCompetition: 100,
      }),
    ).toBe(true)

    expect(
      await canAccessAgentMatch(payloadMock, teamUser, {
        id: 501,
        createdBy: 20,
        agentCompetition: 100,
        assignedAgents: [10],
      }),
    ).toBe(true)

    expect(
      await canAccessAgentMatch(payloadMock, teamUser, {
        id: 502,
        createdBy: 20,
        agentCompetition: 100,
        assignedAgents: [],
      }),
    ).toBe(false)
  })
})
