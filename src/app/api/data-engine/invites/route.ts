/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAdmin, isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { canCreateAgentInvite } from '@/lib/dataEngine/tiers'

const INVITABLE_ROLES = ['team-agent', 'individual-agent', 'player-viewer', 'super-agent'] as const

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

    const where = isEditorOrAdmin(user) ? undefined : { createdBy: { equals: user.id } }
    const res = await payload.find({
      collection: 'agent-invites',
      where: where as any,
      sort: '-createdAt',
      limit: 100,
      depth: 1,
      overrideAccess: true,
    })
    return NextResponse.json({ invites: res.docs })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list invites.'
    logDataEngine('error', 'invites.list_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

    const check = await canCreateAgentInvite(payload, user)
    if (!check.ok) return jsonError(check.reason, 403)

    const body = await req.json().catch(() => ({}))
    const requestedRole = body.roleToGrant ? String(body.roleToGrant) : 'team-agent'
    if (!INVITABLE_ROLES.includes(requestedRole as any)) {
      return jsonError(`Unsupported roleToGrant "${requestedRole}".`, 400)
    }
    if (requestedRole === 'super-agent' && !isAdmin(user)) {
      return jsonError('Only admins may grant super-agent.', 403)
    }

    const accessScope =
      ['all', 'team', 'selected-matches'].includes(body.accessScope) ? body.accessScope : 'all'
    const allowedMatches = Array.isArray(body.allowedMatches) ? body.allowedMatches : undefined

    const token = crypto.randomBytes(24).toString('hex')
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

    const invite = await payload.create({
      collection: 'agent-invites',
      data: {
        token,
        roleToGrant: requestedRole,
        team: body.team || undefined,
        teamName: body.teamName || undefined,
        agentCompetition: body.agentCompetition || undefined,
        accessScope,
        allowedMatches,
        createdBy: user.id,
        invitedEmail: body.invitedEmail ? String(body.invitedEmail).trim().toLowerCase() : undefined,
        status: 'pending',
        expiresAt,
      } as any,
      overrideAccess: true,
    })

    return NextResponse.json(
      { invite, invitePath: `/agent/invite/${token}` },
      { status: 201 },
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create invite.'
    logDataEngine('error', 'invites.create_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}