/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isSportsStaff, isStaff, isTechStaff } from '@/access/roles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import { isCrossSiteWrite } from '@/lib/csrf'
import { sanitizeFiltersRecord } from '@/lib/matrixCharts'
import { createRequestId, logRouteEvent } from '@/lib/logger'

function canAccessEntity(user: any, department: 'sports' | 'tech' | 'admin'): boolean {
  if (isAdmin(user)) return true
  if (department === 'sports') return isSportsStaff(user)
  if (department === 'tech') return isTechStaff(user)
  return false
}

export async function GET(req: Request) {
  const requestId = createRequestId()
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isStaff(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const { searchParams } = new URL(req.url)
    const entitySlug = String(searchParams.get('entity') ?? '').trim()
    if (!entitySlug || !/^[a-z0-9-]+$/.test(entitySlug)) {
      return NextResponse.json({ error: 'Valid entity slug is required' }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const entity = getMatrixEntities(payload).find((e) => e.slug === entitySlug)
    if (!entity) return NextResponse.json({ error: 'Entity not found' }, { status: 404 })
    if (!canAccessEntity(user, entity.department)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const res = await payload.find({
      collection: 'matrix-saved-views' as any,
      where: {
        and: [
          { entitySlug: { equals: entitySlug } },
          {
            or: [
              { visibility: { equals: 'shared' } },
              { createdBy: { equals: user.id } },
            ],
          },
        ],
      } as any,
      sort: '-updatedAt',
      limit: 100,
      depth: 0,
      overrideAccess: false,
      user,
    })

    const views = (res.docs as any[]).map((d) => ({
      id: String(d.id),
      name: String(d.name ?? ''),
      entitySlug: String(d.entitySlug ?? entitySlug),
      search: String(d.search ?? ''),
      filters: sanitizeFiltersRecord(d.filters),
      sort: String(d.sort ?? ''),
      visibility: d.visibility === 'private' ? 'private' : 'shared',
      createdById: String(typeof d.createdBy === 'object' && d.createdBy ? d.createdBy.id : d.createdBy ?? ''),
      createdByName: String(d.createdByName ?? 'Staff'),
      canDelete: isAdmin(user) || String(d.createdBy) === String(user.id),
    }))

    return NextResponse.json({ views })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.saved_views.list_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to load saved views', requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    if (isCrossSiteWrite(req.method, '/api/admin-dashboard/saved-views', req.headers)) {
      return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
    }
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isStaff(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })

    const entitySlug = String(body.entitySlug ?? '').trim()
    const name = String(body.name ?? '').trim().slice(0, 80)
    if (!entitySlug || !/^[a-z0-9-]+$/.test(entitySlug)) {
      return NextResponse.json({ error: 'Valid entity slug is required' }, { status: 400 })
    }
    if (name.length < 2) {
      return NextResponse.json({ error: 'View name must be at least 2 characters' }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const entity = getMatrixEntities(payload).find((e) => e.slug === entitySlug)
    if (!entity) return NextResponse.json({ error: 'Entity not found' }, { status: 404 })
    if (!canAccessEntity(user, entity.department)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const visibility = body.visibility === 'private' ? 'private' : 'shared'
    const search = String(body.search ?? '').trim().slice(0, 120)
    const sort = String(body.sort ?? '').trim().slice(0, 64)
    const filters = sanitizeFiltersRecord(body.filters)

    const doc: any = await payload.create({
      collection: 'matrix-saved-views' as any,
      data: {
        name,
        entitySlug,
        search,
        filters,
        sort,
        visibility,
        createdBy: user.id,
        createdByName: user.name || user.email || 'Staff',
      } as any,
      overrideAccess: false,
      user,
    })

    return NextResponse.json(
      {
        view: {
          id: String(doc.id),
          name: String(doc.name ?? name),
          entitySlug,
          search,
          filters,
          sort,
          visibility,
          createdById: String(user.id),
          createdByName: String(doc.createdByName ?? (user.name || user.email || 'Staff')),
          canDelete: true,
        },
      },
      { status: 201 },
    )
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.saved_views.create_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to save view', requestId }, { status: 500 })
  }
}
