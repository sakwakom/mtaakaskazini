/**
 * /api/health/route.ts
 * Deep synthetic health check endpoint for external 60s uptime monitors.
 * - Unauthenticated, cache-disabled (Cache-Control: no-store)
 * - Runs a real PostgreSQL `SELECT 1;` check with a strict 3,000ms timeout
 * - Returns 200 OK when healthy, 503 Service Unavailable on DB failure/timeout
 * - Never leaks credentials, connection strings, or stack traces
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { buildHealthPayload } from '@/lib/observability'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const DB_TIMEOUT_MS = 3000

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label}_timeout`)), ms)
    promise.then(
      (val) => {
        clearTimeout(timer)
        resolve(val)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      },
    )
  })
}

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
}

export async function GET() {
  const started = Date.now()
  const requestId = createRequestId()
  const uptimeSeconds = typeof process.uptime === 'function' ? process.uptime() : 0

  let dbOk = false
  try {
    const payload: any = await withTimeout(getPayloadClient(), DB_TIMEOUT_MS, 'payload_init')
    const pool = payload?.db?.pool
    if (pool && typeof pool.query === 'function') {
      await withTimeout(pool.query('SELECT 1;'), DB_TIMEOUT_MS, 'db_ping')
      dbOk = true
    } else {
      logRouteEvent('warn', 'health.db_pool_unavailable', { requestId })
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    logRouteEvent('error', 'health.check_failed', { requestId, error: message })
    dbOk = false
  }

  const latencyMs = Date.now() - started
  const body = buildHealthPayload({ dbOk, latencyMs, uptimeSeconds })

  return NextResponse.json(body, {
    status: dbOk ? 200 : 503,
    headers: NO_STORE_HEADERS,
  })
}
