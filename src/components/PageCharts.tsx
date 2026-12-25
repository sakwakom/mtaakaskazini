/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react'
import type { Visual } from '@/payload-types'
import { getPayloadClient } from '@/lib/articles'
import { getSiteControls } from '@/lib/siteControlsServer'
import { isSectionEnabled } from '@/lib/siteControls'
import { getMatrixEntities } from '@/lib/adminMatrix'
import { parseMatrixFilters, validateMatrixSort } from '@/lib/adminDashboardSecurity'
import {
  SAFE_LIVE_CHART_ENTITIES,
  aggregateRowsToCsv,
  type ChartSlotPosition,
  type ChartTargetPage,
  type LiveQueryConfig,
} from '@/lib/matrixCharts'
import { isMinorPlayer } from '@/lib/dataEngine/minorSafeguarding'
import { VisualBlock } from './VisualBlock'

async function resolveLiveCsv(
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  config: LiveQueryConfig,
): Promise<string | null> {
  if (!SAFE_LIVE_CHART_ENTITIES.has(config.entitySlug)) return null
  const entity = getMatrixEntities(payload).find((e) => e.slug === config.entitySlug)
  if (!entity) return null

  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(config.filters ?? {})) {
    if (v) sp.set(`f_${k}`, v)
  }
  const parsedFilters = parseMatrixFilters(sp, entity)
  const where: any = parsedFilters.ok ? { ...parsedFilters.where } : {}
  const sort = validateMatrixSort(config.sort, entity) ?? '-createdAt'

  if (config.search) {
    if (entity.collection === 'matches') {
      where.or = [
        { 'homeTeam.name': { like: config.search } },
        { 'awayTeam.name': { like: config.search } },
        { label: { like: config.search } },
      ]
    } else {
      const searchField = ['articles', 'jobs'].includes(entity.collection) ? 'title' : 'name'
      where[searchField] = { like: config.search }
    }
  }

  // Strictly enforce public access rules on frontend pages
  const res = await payload
    .find({
      collection: entity.collection as any,
      where,
      limit: 500,
      page: 1,
      depth: 1,
      sort,
      overrideAccess: false,
    })
    .catch(() => null)
  if (!res) return null

  let docs = (res.docs as any[]) ?? []

  // Hard safeguarding rule: under-18 / minor players must never be included in public charts
  if (entity.collection === 'squad-players') {
    docs = docs.filter((d) => !isMinorPlayer(d))
  }

  // Handle virtual metrics cleanly
  if (entity.slug === 'match-events') {
    const flat: Record<string, unknown>[] = []
    for (const m of docs) {
      if (!Array.isArray(m.events)) continue
      for (const ev of m.events) {
        flat.push({
          type: ev?.type ?? 'other',
          team: ev?.teamRef?.name ?? ev?.team ?? 'Other',
          minute: ev?.minute ?? 0,
        })
      }
    }
    const csv = aggregateRowsToCsv(flat, {
      groupBy: config.groupBy || 'type',
      categoryLabel: 'Event',
      valueLabel: 'Count',
    })
    return csv || null
  }

  if (entity.slug === 'cleansheets') {
    docs = docs.filter(
      (m) =>
        m.status === 'finished' &&
        m.resultType !== 'walkover' &&
        (m.homeScore === 0 || m.awayScore === 0),
    )
    const normalized = docs.map((m) => ({
      side: m.homeScore === 0 ? 'Home Clean Sheet' : 'Away Clean Sheet',
      competition: typeof m.competition === 'object' ? m.competition?.name : m.competition,
    }))
    const csv = aggregateRowsToCsv(normalized, {
      groupBy: config.groupBy || 'side',
      categoryLabel: 'Category',
      valueLabel: 'Matches',
    })
    return csv || null
  }

  const csv = aggregateRowsToCsv(docs, {
    groupBy: config.groupBy || undefined,
    categoryLabel: config.groupBy ? config.groupBy.replace(/([A-Z])/g, ' $1') : 'Category',
    valueLabel: 'Count',
  })
  return csv || null
}

export async function PageCharts({
  page,
  slot,
  customPath,
  className = '',
}: {
  page: ChartTargetPage
  slot?: ChartSlotPosition
  customPath?: string
  className?: string
}) {
  const controls = await getSiteControls()
  if (!isSectionEnabled(controls, 'globalChartsEnabled')) return null

  const payload = await getPayloadClient()
  const andClauses: any[] = [
    { isPublished: { equals: true } },
    { targetPage: { equals: page } },
  ]
  if (slot) {
    andClauses.push({ slotPosition: { equals: slot } })
  }
  if (page === 'custom' && customPath) {
    andClauses.push({ customPath: { equals: customPath } })
  }

  const res = await payload
    .find({
      collection: 'visuals',
      where: { and: andClauses } as any,
      sort: 'sortOrder',
      limit: 12,
      depth: 1,
      overrideAccess: false,
    })
    .catch(() => ({ docs: [] as any[] }))

  const rawDocs = (res.docs as any[]) ?? []
  if (rawDocs.length === 0) return null

  const resolved: Visual[] = await Promise.all(
    rawDocs.map(async (v) => {
      if (v.dataMode === 'live' && v.liveQueryConfig && typeof v.liveQueryConfig === 'object') {
        const liveCsv = await resolveLiveCsv(payload, v.liveQueryConfig as LiveQueryConfig)
        if (liveCsv) {
          return { ...v, chartData: liveCsv } as Visual
        }
      }
      return v as Visual
    }),
  )

  return (
    <section
      aria-label="Published data charts"
      className={`space-y-6 ${className}`.trim()}
    >
      {resolved.map((visual) => (
        <VisualBlock key={visual.id} visual={visual} />
      ))}
    </section>
  )
}
