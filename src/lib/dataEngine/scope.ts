/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { isEditorOrAdmin, isSuperAgent } from '@/access/roles'

const idOf = (v: any): string | number | null => {
  if (v == null || v === '') return null
  if (typeof v === 'object') return v.id ?? null
  return v
}

export interface SuperAgentOversight {
  overseenAgentIds: (string | number)[]
  ownedCompIds: (string | number)[]
}

export async function getSuperAgentOversight(
  payload: Payload,
  user: any,
): Promise<SuperAgentOversight> {
  if (!user || isEditorOrAdmin(user) || !isSuperAgent(user)) {
    return { overseenAgentIds: [], ownedCompIds: [] }
  }

  const [compsRes, invitesRes] = await Promise.all([
    payload.find({
      collection: 'agent-competitions',
      where: { owner: { equals: user.id } },
      limit: 200,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'agent-invites',
      where: {
        and: [
          { createdBy: { equals: user.id } },
          { status: { equals: 'accepted' } },
        ],
      },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const compMap = new Map<string, string | number>()
  const agentMap = new Map<string, string | number>()
  const uid = String(user.id)

  for (const c of compsRes.docs as any[]) {
    if (c?.id != null) compMap.set(String(c.id), c.id)
    const invited = Array.isArray(c?.invitedAgents) ? c.invitedAgents : []
    for (const raw of invited) {
      const aid = idOf(raw)
      if (aid != null && String(aid) !== uid) agentMap.set(String(aid), aid)
    }
  }

  for (const inv of invitesRes.docs as any[]) {
    const aid = idOf(inv?.acceptedBy)
    if (aid != null && String(aid) !== uid) agentMap.set(String(aid), aid)
  }

  return {
    overseenAgentIds: Array.from(agentMap.values()),
    ownedCompIds: Array.from(compMap.values()),
  }
}

export async function getScopedMatchesWhere(
  payload: Payload,
  user: any,
): Promise<Record<string, any> | undefined> {
  if (!user) return { id: { equals: -1 } }
  if (isEditorOrAdmin(user)) return undefined

  if (!isSuperAgent(user)) {
    return {
      or: [
        { createdBy: { equals: user.id } },
        { homeAgent: { equals: user.id } },
        { awayAgent: { equals: user.id } },
      ],
    }
  }

  const { overseenAgentIds, ownedCompIds } = await getSuperAgentOversight(payload, user)
  const agentIds = [user.id, ...overseenAgentIds]
  const clauses: any[] = [
    { createdBy: { in: agentIds } },
    { homeAgent: { in: agentIds } },
    { awayAgent: { in: agentIds } },
  ]
  if (ownedCompIds.length > 0) {
    clauses.push({ agentCompetition: { in: ownedCompIds } })
  }
  return { or: clauses }
}

export async function canAccessAgentMatch(
  payload: Payload,
  user: any,
  match: any,
): Promise<boolean> {
  if (!user || !match) return false
  if (isEditorOrAdmin(user)) return true

  const uid = String(user.id)
  const createdBy = idOf(match.createdBy)
  const homeAgent = idOf(match.homeAgent)
  const awayAgent = idOf(match.awayAgent)
  if (
    (createdBy != null && String(createdBy) === uid) ||
    (homeAgent != null && String(homeAgent) === uid) ||
    (awayAgent != null && String(awayAgent) === uid)
  ) {
    return true
  }

  if (!isSuperAgent(user)) return false
  const { overseenAgentIds, ownedCompIds } = await getSuperAgentOversight(payload, user)
  const agentSet = new Set(overseenAgentIds.map(String))
  if (
    (createdBy != null && agentSet.has(String(createdBy))) ||
    (homeAgent != null && agentSet.has(String(homeAgent))) ||
    (awayAgent != null && agentSet.has(String(awayAgent)))
  ) {
    return true
  }
  const acId = idOf(match.agentCompetition)
  if (acId != null && ownedCompIds.some((c) => String(c) === String(acId))) {
    return true
  }
  return false
}
