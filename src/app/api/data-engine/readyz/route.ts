/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { createRequestId, logDataEngine } from '@/lib/dataEngine/logger'

export const dynamic = 'force-dynamic'

export async function GET() {
  const requestId = createRequestId()
  const checks: Record<string, { ok: boolean; detail?: string }> = {
    payloadSecret: {
      ok:
        process.env.NODE_ENV !== 'production' ||
        Boolean(process.env.PAYLOAD_SECRET && process.env.PAYLOAD_SECRET.trim().length > 0),
    },
    database: { ok: false },
    outbox: { ok: false },
    cvSidecar: {
      ok: true,
      detail: process.env.CV_SIDECAR_URL ? 'configured' : 'manual-fallback',
    },
  }

  try {
    const payload: any = await getPayloadClient()
    const pool = payload?.db?.pool
    if (pool && typeof pool.query === 'function') {
      await pool.query('SELECT 1;')
      checks.database = { ok: true, detail: 'postgres' }
    } else {
      checks.database = { ok: false, detail: 'pool-unavailable' }
    }

    const outboxSample = await payload
      .count({
        collection: 'outbox-events',
        where: { status: { equals: 'pending' } },
        overrideAccess: true,
      })
      .catch(() => null)
    if (outboxSample && typeof outboxSample.totalDocs === 'number') {
      checks.outbox = { ok: true, detail: `pending:${outboxSample.totalDocs}` }
    } else {
      checks.outbox = { ok: false, detail: 'collection-unreachable' }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    logDataEngine('error', 'readyz.check_failed', { requestId, error: message })
    return NextResponse.json(
      { ok: false, requestId, checks, error: 'Database readiness check failed' },
      { status: 503, headers: { 'Cache-Control': 'no-store, max-age=0' } },
    )
  }

  const ready = checks.payloadSecret.ok && checks.database.ok && checks.outbox.ok
  return NextResponse.json(
    { ok: ready, requestId, checks, ts: new Date().toISOString() },
    { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store, max-age=0' } },
  )
}
