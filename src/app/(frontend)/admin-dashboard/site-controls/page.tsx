/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getSiteControls } from '@/lib/siteControlsServer'
import SiteControlsClient from '@/components/admin-dashboard/SiteControlsClient'

export const dynamic = 'force-dynamic'

export default async function SiteControlsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login?next=/admin-dashboard/site-controls')
  if (!isEditorOrAdmin(user)) redirect('/admin-dashboard')

  const [controls, payload] = await Promise.all([getSiteControls(), getPayloadClient()])
  const chartsRes = await payload
    .find({
      collection: 'visuals',
      where: { targetPage: { exists: true } } as any,
      sort: 'sortOrder',
      limit: 100,
      depth: 0,
      overrideAccess: false,
      user,
    })
    .catch(() => ({ docs: [] as any[] }))

  const initialCharts = (chartsRes.docs as any[]).map((d) => ({
    id: String(d.id),
    title: String(d.title ?? ''),
    chartType: String(d.chartType ?? 'bar'),
    targetPage: String(d.targetPage ?? ''),
    customPath: d.customPath ? String(d.customPath) : null,
    slotPosition: String(d.slotPosition ?? 'middle'),
    sortOrder: Number(d.sortOrder ?? 0),
    dataMode: (d.dataMode === 'live' ? 'live' : 'snapshot') as 'snapshot' | 'live',
    isPublished: d.isPublished === true,
    sourceEntity: d.sourceEntity ? String(d.sourceEntity) : null,
  }))

  return <SiteControlsClient initialControls={controls} initialCharts={initialCharts} />
}
