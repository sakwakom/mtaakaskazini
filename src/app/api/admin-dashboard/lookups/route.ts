/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { resolveLookupCollection } from '@/lib/adminDashboardSecurity'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const user = await getCurrentUser()
    const { searchParams } = new URL(req.url)
    const collectionParam = searchParams.get('collection')

    const resolved = resolveLookupCollection(collectionParam, user)
    if (!resolved.ok) {
      return NextResponse.json({ error: resolved.error }, { status: resolved.status })
    }

    const payload = await getPayloadClient()
    const result = await payload.find({
      collection: resolved.collection as any,
      limit: 1000,
      depth: 0,
      overrideAccess: false,
      user,
      sort: resolved.sortField,
    })

    return NextResponse.json(
      result.docs.map((d: any) => ({
        value: d.id,
        label: d.name || d.title || d.label || d.subject || d.alt || d.id,
      })),
    )
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.lookups.failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Lookup query failed', requestId }, { status: 500 })
  }
}
