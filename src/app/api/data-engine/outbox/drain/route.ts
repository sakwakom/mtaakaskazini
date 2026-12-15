import crypto from 'node:crypto'
import { NextResponse } from 'next/server'
import { isAdmin } from '@/access/roles'
import { authenticateRequest, jsonError } from '@/lib/dataEngine/auth'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'
import { drainOutboxEvents } from '@/lib/dataEngine/outboxWorker'

function verifyCronBearer(req: Request): boolean {
  const configured = process.env.CRON_SECRET?.trim()
  if (!configured) return false
  const authHeader = req.headers.get('authorization') || ''
  if (!authHeader.startsWith('Bearer ')) return false
  const token = authHeader.slice(7).trim()
  if (!token) return false
  const a = Buffer.from(token, 'utf8')
  const b = Buffer.from(configured, 'utf8')
  if (a.length !== b.length) return false
  return crypto.timingSafeEqual(a, b)
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    const isCronAuthorized = verifyCronBearer(req)
    const { payload, user } = await authenticateRequest(req)

    if (!isCronAuthorized) {
      if (!user) return jsonError('Authentication required.', 401)
      if (!isAdmin(user)) return jsonError('Admin or cron authorization required.', 403)
    }

    const body = await req.json().catch(() => ({}))
    const rawLimit = Number(body?.limit ?? 50)
    const limit = Number.isFinite(rawLimit) ? Math.min(200, Math.max(1, Math.floor(rawLimit))) : 50

    const result = await drainOutboxEvents(payload, { limit })
    return NextResponse.json({ ok: true, requestId, ...result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Outbox drain failed.'
    logDataEngine('error', 'outbox.drain_route_failed', { requestId, error: message })
    return NextResponse.json({ error: message, requestId }, { status: 500 })
  }
}
