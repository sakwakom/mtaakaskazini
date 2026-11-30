/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { newEventUuid } from '@/lib/dataEngine/dictionary'
import { persistCreditAdjustment } from '@/lib/dataEngine/ledger'

export async function GET(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAdmin(user)) return jsonError('Admin role required.', 403)

  const res = await payload.find({
    collection: 'users',
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  return NextResponse.json({
    users: (res.docs as any[]).map((u) => ({
      id: u.id,
      name: u.name || u.email,
      email: u.email,
      agentTier: u.agentTier || 'free',
      verifiedAgent: Boolean(u.verifiedAgent),
      creditBalance: Number(u.creditBalance ?? 0),
      roles: Array.isArray(u.roles) ? u.roles : [u.role || 'reader'],
    })),
  })
}

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAdmin(user)) return jsonError('Admin role required.', 403)

  const body = await req.json().catch(() => null)
  if (!body?.userId) return jsonError('userId is required.')

  const target: any = await payload
    .findByID({ collection: 'users', id: body.userId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!target) return jsonError('User not found.', 404)

  const updateData: Record<string, any> = {}
  if (['free', 'pro', 'enterprise'].includes(body.agentTier)) {
    updateData.agentTier = body.agentTier
  }
  if (typeof body.verifiedAgent === 'boolean') {
    updateData.verifiedAgent = body.verifiedAgent
  }
  if (Array.isArray(body.roles)) {
    updateData.roles = body.roles
  }

  if (Object.keys(updateData).length > 0) {
    await payload.update({
      collection: 'users',
      id: target.id,
      data: updateData as any,
      overrideAccess: true,
    })
  }

  const creditGrant = Number(body.creditDelta ?? 0)
  let balanceAfter = Number(target.creditBalance ?? 0)
  if (Number.isInteger(creditGrant) && creditGrant !== 0) {
    const corr = newEventUuid()
    const adj = await persistCreditAdjustment(payload, {
      targetCollection: 'users',
      targetId: target.id,
      delta: creditGrant,
      entryType: 'credit_grant',
      correlationId: corr,
      idempotencyKey: `admin-grant:${target.id}:${corr}`,
      actorId: user.id,
    })
    balanceAfter = adj.balanceAfter
  }

  return NextResponse.json({
    updated: true,
    userId: target.id,
    agentTier: updateData.agentTier ?? target.agentTier ?? 'free',
    verifiedAgent: updateData.verifiedAgent ?? Boolean(target.verifiedAgent),
    creditBalance: balanceAfter,
  })
}
