/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { newEventUuid } from '@/lib/dataEngine/dictionary'
import { enqueueOutboxEvent, persistCreditAdjustment } from '@/lib/dataEngine/ledger'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { getPayloadClient } from '@/lib/articles'
import { logAppError, logAuditEvent } from '@/lib/observability/logger'

const ALLOWED_AGENT_ROLES = new Set([
  'reader',
  'team-agent',
  'individual-agent',
  'super-agent',
  'player-viewer',
])
const MAX_CREDIT_DELTA_ABS = 1000

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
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
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list users.'
    logDataEngine('error', 'admin.upgrade_list_failed', { requestId, error: message })
    const obsPayload = await getPayloadClient().catch(() => null)
    await logAppError(obsPayload, {
      severity: 'error',
      source: 'server-api',
      layer: 'api-error',
      route: '/api/data-engine/admin/upgrade-user',
      requestId,
      message,
      stackTrace: err instanceof Error ? err.stack : undefined,
    })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const { payload, user } = await authenticateRequest(req)
    if (!user) return jsonError('Authentication required.', 401)
    if (!isAdmin(user)) return jsonError('Admin role required.', 403)

    const body = await req.json().catch(() => null)
    if (!body?.userId) return jsonError('userId is required.')

    const updateData: Record<string, any> = {}
    if (body.agentTier !== undefined) {
      if (!['free', 'pro', 'enterprise'].includes(body.agentTier)) {
        return jsonError('agentTier must be free, pro, or enterprise.', 400)
      }
      updateData.agentTier = body.agentTier
    }
    if (typeof body.verifiedAgent === 'boolean') {
      updateData.verifiedAgent = body.verifiedAgent
    }
    if (body.roles !== undefined) {
      if (!Array.isArray(body.roles) || body.roles.length === 0) {
        return jsonError('roles must be a non-empty array of allowed roles.', 400)
      }
      const normalizedRoles: string[] = []
      for (const raw of body.roles) {
        const r = String(raw).trim()
        if (!ALLOWED_AGENT_ROLES.has(r)) {
          return jsonError(`Role "${r}" is not allowed on this endpoint.`, 400)
        }
        if (!normalizedRoles.includes(r)) normalizedRoles.push(r)
      }
      updateData.roles = normalizedRoles
    }

    const hasCreditDelta = body.creditDelta !== undefined && body.creditDelta !== null && body.creditDelta !== ''
    const creditGrant = hasCreditDelta ? Number(body.creditDelta) : 0
    if (hasCreditDelta) {
      if (!Number.isInteger(creditGrant) || Math.abs(creditGrant) > MAX_CREDIT_DELTA_ABS) {
        return jsonError(
          `creditDelta must be an integer between -${MAX_CREDIT_DELTA_ABS} and ${MAX_CREDIT_DELTA_ABS}.`,
          400,
        )
      }
    }

    const target: any = await payload
      .findByID({ collection: 'users', id: body.userId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!target) return jsonError('User not found.', 404)

    if (Object.keys(updateData).length > 0) {
      await payload.update({
        collection: 'users',
        id: target.id,
        data: updateData as any,
        overrideAccess: true,
      })
    }

    let balanceAfter = Number(target.creditBalance ?? 0)
    if (creditGrant !== 0) {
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

    if (Object.keys(updateData).length > 0 || creditGrant !== 0) {
      await logAuditEvent(payload, {
        category: 'auth-security',
        action: 'admin.user_upgraded',
        summary: `Updated user ${target.id} (tier/roles/credits)`,
        entityId: target.id,
        actorUser: user.id,
        actorEmail: user.email ?? null,
        beforeSnapshot: {
          agentTier: target.agentTier ?? 'free',
          verifiedAgent: Boolean(target.verifiedAgent),
          roles: Array.isArray(target.roles) ? target.roles : [target.role || 'reader'],
          creditBalance: Number(target.creditBalance ?? 0),
        },
        afterSnapshot: {
          agentTier: updateData.agentTier ?? target.agentTier ?? 'free',
          verifiedAgent: updateData.verifiedAgent ?? Boolean(target.verifiedAgent),
          roles:
            updateData.roles ??
            (Array.isArray(target.roles) ? target.roles : [target.role || 'reader']),
          creditDelta: creditGrant,
          creditBalance: balanceAfter,
        },
      })
      const auditRes = await enqueueOutboxEvent(payload, {
        eventType: 'AdminUserUpgraded',
        topic: 'admin.user.upgraded',
        aggregateId: target.id,
        data: {
          actorId: user.id,
          targetUserId: target.id,
          agentTier: updateData.agentTier ?? null,
          verifiedAgent: updateData.verifiedAgent ?? null,
          roles: updateData.roles ?? null,
          creditDelta: creditGrant,
          balanceAfter,
        },
        idempotencyKey: `admin-upgrade:${requestId}`,
      })
      if (!auditRes.ok) {
        logDataEngine('warn', 'admin.upgrade_audit_enqueue_failed', {
          requestId,
          targetUserId: String(target.id),
          error: auditRes.error,
        })
      }
    }

    return NextResponse.json({
      updated: true,
      userId: target.id,
      agentTier: updateData.agentTier ?? target.agentTier ?? 'free',
      verifiedAgent: updateData.verifiedAgent ?? Boolean(target.verifiedAgent),
      roles: updateData.roles ?? (Array.isArray(target.roles) ? target.roles : [target.role || 'reader']),
      creditBalance: balanceAfter,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to upgrade user.'
    logDataEngine('error', 'admin.upgrade_failed', { requestId, error: message })
    const obsPayload = await getPayloadClient().catch(() => null)
    await logAppError(obsPayload, {
      severity: 'error',
      source: 'server-api',
      layer: 'api-error',
      route: '/api/data-engine/admin/upgrade-user',
      requestId,
      message,
      stackTrace: err instanceof Error ? err.stack : undefined,
    })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
