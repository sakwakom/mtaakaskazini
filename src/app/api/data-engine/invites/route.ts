/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { canCreateAgentInvite } from '@/lib/dataEngine/tiers'

export async function GET(req: Request) {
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
}

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

  const check = await canCreateAgentInvite(payload, user)
  if (!check.ok) return jsonError(check.reason, 403)

  const body = await req.json().catch(() => ({}))
  const roleToGrant =
    body.roleToGrant === 'super-agent' && isEditorOrAdmin(user)
      ? 'super-agent'
      : ['individual-agent', 'player-viewer'].includes(body.roleToGrant)
        ? body.roleToGrant
        : 'team-agent'
  const accessScope =
    ['all', 'team', 'selected-matches'].includes(body.accessScope) ? body.accessScope : 'all'
  const allowedMatches = Array.isArray(body.allowedMatches) ? body.allowedMatches : undefined

  const token = crypto.randomBytes(24).toString('hex')
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString()

  const invite = await payload.create({
    collection: 'agent-invites',
    data: {
      token,
      roleToGrant,
      team: body.team || undefined,
      teamName: body.teamName || undefined,
      agentCompetition: body.agentCompetition || undefined,
      accessScope,
      allowedMatches,
      createdBy: user.id,
      invitedEmail: body.invitedEmail || undefined,
      status: 'pending',
      expiresAt,
    } as any,
    overrideAccess: true,
  })

  return NextResponse.json(
    { invite, invitePath: `/agent/invite/${token}` },
    { status: 201 },
  )
}