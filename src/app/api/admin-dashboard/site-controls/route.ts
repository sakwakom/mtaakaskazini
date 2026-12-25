import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { isCrossSiteWrite } from '@/lib/csrf'
import {
  getPageRevalidatePaths,
  normalizeSiteControls,
  sanitizeSiteControlsPayload,
} from '@/lib/siteControls'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export async function GET() {
  const requestId = createRequestId()
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isEditorOrAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const payload = await getPayloadClient()
    const raw = await payload
      .findGlobal({ slug: 'site-controls' as never, overrideAccess: false, user })
      .catch(() => null)
    return NextResponse.json({ controls: normalizeSiteControls(raw) })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.site_controls.get_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to load site controls', requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    if (isCrossSiteWrite(req.method, '/api/admin-dashboard/site-controls', req.headers)) {
      return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
    }
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isEditorOrAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => null)
    const parsed = sanitizeSiteControlsPayload(body)
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const updated = await payload.updateGlobal({
      slug: 'site-controls' as never,
      data: {
        ...parsed.data,
        updatedByName: user.name || user.email || 'Staff',
      } as never,
      overrideAccess: false,
      user,
    })

    try {
      revalidatePath('/', 'layout')
      for (const p of getPageRevalidatePaths()) revalidatePath(p)
    } catch {
      // Safe outside Next.js request context
    }

    return NextResponse.json({ ok: true, controls: normalizeSiteControls(updated) })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.site_controls.update_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to update site controls', requestId }, { status: 500 })
  }
}
