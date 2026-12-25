/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isStaff } from '@/access/roles'
import { isCrossSiteWrite } from '@/lib/csrf'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId()
  try {
    const { id } = await params
    if (isCrossSiteWrite(req.method, `/api/admin-dashboard/saved-views/${id}`, req.headers)) {
      return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
    }
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isStaff(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const payload = await getPayloadClient()
    const existing: any = await payload
      .findByID({
        collection: 'matrix-saved-views' as any,
        id,
        depth: 0,
        overrideAccess: false,
        user,
      })
      .catch(() => null)
    if (!existing) {
      return NextResponse.json({ error: 'Saved view not found' }, { status: 404 })
    }

    const ownerId =
      typeof existing.createdBy === 'object' && existing.createdBy
        ? existing.createdBy.id
        : existing.createdBy
    if (!isAdmin(user) && String(ownerId) !== String(user.id)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    await payload.delete({
      collection: 'matrix-saved-views' as any,
      id,
      overrideAccess: false,
      user,
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.saved_views.delete_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to delete saved view', requestId }, { status: 500 })
  }
}
