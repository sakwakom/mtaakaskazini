/* eslint-disable @typescript-eslint/no-explicit-any */
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isAdmin, isEditorOrAdmin, isSportsStaff, isTechStaff } from '@/access/roles'
import { getMatrixEntities } from '@/lib/adminMatrix'
import { isCrossSiteWrite } from '@/lib/csrf'
import { getTargetPagePath, validatePushChartInput } from '@/lib/matrixCharts'
import { parseChartData } from '@/lib/visualData'
import { createRequestId, logRouteEvent } from '@/lib/logger'

function canAccessEntity(user: any, department: 'sports' | 'tech' | 'admin'): boolean {
  if (isAdmin(user)) return true
  if (department === 'sports') return isSportsStaff(user)
  if (department === 'tech') return isTechStaff(user)
  return false
}

export async function GET() {
  const requestId = createRequestId()
  try {
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isEditorOrAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'visuals',
      where: { targetPage: { exists: true } } as any,
      sort: 'sortOrder',
      limit: 100,
      depth: 0,
      overrideAccess: false,
      user,
    })

    const charts = (res.docs as any[]).map((d) => ({
      id: String(d.id),
      title: String(d.title ?? ''),
      chartType: String(d.chartType ?? 'bar'),
      targetPage: String(d.targetPage ?? ''),
      customPath: d.customPath ? String(d.customPath) : null,
      slotPosition: String(d.slotPosition ?? 'middle'),
      sortOrder: Number(d.sortOrder ?? 0),
      dataMode: d.dataMode === 'live' ? 'live' : 'snapshot',
      isPublished: d.isPublished === true,
      sourceEntity: d.sourceEntity ? String(d.sourceEntity) : null,
    }))

    return NextResponse.json({ charts })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.push_chart.list_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to load pushed charts', requestId }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  try {
    if (isCrossSiteWrite(req.method, '/api/admin-dashboard/push-chart', req.headers)) {
      return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
    }
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isEditorOrAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = await req.json().catch(() => null)
    const parsed = validatePushChartInput(body)
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }
    const data = parsed.data

    const csvCheck = parseChartData(data.chartType, data.chartData)
    if (!csvCheck.ok) {
      return NextResponse.json({ error: csvCheck.error }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const entity = getMatrixEntities(payload).find((e) => e.slug === data.sourceEntity)
    if (!entity) return NextResponse.json({ error: 'Source entity not found' }, { status: 404 })
    if (!canAccessEntity(user, entity.department)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const created: any = await payload.create({
      collection: 'visuals',
      data: {
        title: data.title,
        kind: 'chart',
        chartType: data.chartType,
        chartData: data.chartData,
        xLabel: data.xLabel,
        yLabel: data.yLabel,
        caption: data.caption,
        source: data.source,
        isPublished: data.isPublished,
        targetPage: data.targetPage,
        customPath: data.customPath ?? undefined,
        slotPosition: data.slotPosition,
        sortOrder: data.sortOrder,
        dataMode: data.dataMode,
        sourceEntity: data.sourceEntity,
        liveQueryConfig: data.liveQueryConfig ?? undefined,
      } as any,
      overrideAccess: false,
      user,
    })

    const targetPath = getTargetPagePath(data.targetPage, data.customPath)
    try {
      revalidatePath(targetPath)
    } catch {
      // Safe outside Next.js request context
    }

    return NextResponse.json(
      {
        ok: true,
        id: String(created.id),
        targetPath,
        editUrl: `/Kaskazini/collections/visuals/${created.id}`,
      },
      { status: 201 },
    )
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.push_chart.create_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to push chart', requestId }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  const requestId = createRequestId()
  try {
    if (isCrossSiteWrite(req.method, '/api/admin-dashboard/push-chart', req.headers)) {
      return NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 })
    }
    const user = await getCurrentUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!isEditorOrAdmin(user)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null
    const id = body?.id ? String(body.id).trim() : ''
    if (!id || typeof body?.isPublished !== 'boolean') {
      return NextResponse.json({ error: 'Chart id and isPublished boolean are required' }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const updated: any = await payload.update({
      collection: 'visuals',
      id,
      data: { isPublished: body.isPublished } as any,
      overrideAccess: false,
      user,
    })

    if (updated?.targetPage) {
      try {
        revalidatePath(getTargetPagePath(String(updated.targetPage), updated.customPath))
      } catch {
        // Safe outside Next.js request context
      }
    }

    return NextResponse.json({ ok: true, id: String(updated.id), isPublished: updated.isPublished === true })
  } catch (err) {
    logRouteEvent('error', 'admin_dashboard.push_chart.toggle_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ error: 'Failed to toggle chart visibility', requestId }, { status: 500 })
  }
}
