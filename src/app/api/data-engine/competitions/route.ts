/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isEditorOrAdmin, isSuperAgent } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { canCreateAgentCompetition } from '@/lib/dataEngine/tiers'

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)

    const where = isEditorOrAdmin(user)
      ? undefined
      : { or: [{ owner: { equals: user.id } }, { invitedAgents: { equals: user.id } }] }

    const res = await payload.find({
      collection: 'agent-competitions',
      where: where as any,
      sort: '-createdAt',
      limit: 100,
      depth: 1,
      overrideAccess: true,
    })

    return NextResponse.json({ competitions: res.docs })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list competitions.'
    logDataEngine('error', 'competitions.list_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isSuperAgent(user)) return jsonError('Super Agent or Admin role required.', 403)

    const check = await canCreateAgentCompetition(payload, user)
    if (!check.ok) return jsonError(check.reason, 403)

    const body = await req.json().catch(() => null)
    if (!body?.name || !body?.sport) return jsonError('name and sport are required.')

    const created = await payload.create({
      collection: 'agent-competitions',
      data: {
        name: String(body.name).trim(),
        sport: body.sport,
        gender: body.gender || 'men',
        format: body.format || 'league',
        season: body.season || undefined,
        owner: user.id,
        approvalStatus: body.submitForReview ? 'pending_review' : 'draft',
      } as any,
      overrideAccess: true,
    })

    return NextResponse.json({ competition: created }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create competition.'
    logDataEngine('error', 'competitions.create_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}