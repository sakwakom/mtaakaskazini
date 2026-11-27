/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { isEditorOrAdmin, isIndividualAgent, isSuperAgent } from '@/access/roles'
import { evaluateMatchVideoAccess } from './rbacFbac'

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

async function getAcceptedUserInvites(payload: Payload, userId: string | number): Promise<any[]> {
  const res = await payload
    .find({
      collection: 'agent-invites',
      where: {
        and: [
          { acceptedBy: { equals: userId } },
          { status: { equals: 'accepted' } },
        ],
      },
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] }))
  return (res?.docs ?? []) as any[]
}

export async function getScopedMatchesWhere(
  payload: Payload,
  user: any,
): Promise<Record<string, any> | undefined> {
  if (!user) return { id: { equals: -1 } }
  if (isEditorOrAdmin(user)) return undefined

  if (isIndividualAgent(user) && !isSuperAgent(user)) {
    return {
      or: [
        { createdBy: { equals: user.id } },
        { assignedAgents: { equals: user.id } },
      ],
    }
  }

  if (!isSuperAgent(user)) {
    const invites = await getAcceptedUserInvites(payload, user.id)
    const allowedMatchIds = new Set<string | number>()
    for (const inv of invites) {
      if (inv?.accessScope === 'selected-matches' && Array.isArray(inv?.allowedMatches)) {
        for (const raw of inv.allowedMatches) {
          const mid = idOf(raw)
          if (mid != null) allowedMatchIds.add(mid)
        }
      }
    }

    const clauses: any[] = [
      { createdBy: { equals: user.id } },
      { homeAgent: { equals: user.id } },
      { awayAgent: { equals: user.id } },
      { assignedAgents: { equals: user.id } },
    ]
    if (allowedMatchIds.size > 0) {
      clauses.push({ id: { in: Array.from(allowedMatchIds) } })
    }
    return { or: clauses }
  }

  const { overseenAgentIds, ownedCompIds } = await getSuperAgentOversight(payload, user)
  const agentIds = [user.id, ...overseenAgentIds]
  const clauses: any[] = [
    { createdBy: { in: agentIds } },
    { homeAgent: { in: agentIds } },
    { awayAgent: { in: agentIds } },
    { assignedAgents: { in: agentIds } },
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

  if (isSuperAgent(user)) {
    const { overseenAgentIds, ownedCompIds } = await getSuperAgentOversight(payload, user)
    return evaluateMatchVideoAccess({
      user,
      match,
      overseenAgentIds,
      ownedCompIds,
    }).allowed
  }

  const acceptedInvites = await getAcceptedUserInvites(payload, user.id)
  return evaluateMatchVideoAccess({
    user,
    match,
    acceptedInvites,
  }).allowed
}
