export const CHART_TARGET_PAGES = [
  { value: 'home', label: 'Homepage (/)', path: '/' },
  { value: 'sports', label: 'Sports Hub (/sports)', path: '/sports' },
  { value: 'players', label: 'Players (/sports/players)', path: '/sports/players' },
  { value: 'teams', label: 'Teams (/sports/teams)', path: '/sports/teams' },
  { value: 'stadiums', label: 'Stadiums (/sports/stadiums)', path: '/sports/stadiums' },
  { value: 'startups', label: 'Startups (/startups)', path: '/startups' },
  { value: 'gate-tracker', label: 'Gate Tracker (/gate-tracker)', path: '/gate-tracker' },
  { value: 'jobs-analysis', label: 'Jobs Analysis (/jobs/analysis)', path: '/jobs/analysis' },
  { value: 'data-trove', label: 'Data Trove (/data-trove)', path: '/data-trove' },
  { value: 'custom', label: 'Custom Path', path: '' },
] as const

export const CHART_SLOT_POSITIONS = [
  { value: 'top', label: 'Top' },
  { value: 'middle', label: 'Middle' },
  { value: 'bottom', label: 'Bottom' },
  { value: 'sidebar', label: 'Sidebar' },
] as const

export const PUSHABLE_CHART_TYPES = ['bar', 'pie', 'doughnut', 'line'] as const

export type ChartTargetPage = (typeof CHART_TARGET_PAGES)[number]['value']
export type ChartSlotPosition = (typeof CHART_SLOT_POSITIONS)[number]['value']
export type PushableChartType = (typeof PUSHABLE_CHART_TYPES)[number]
export type ChartDataMode = 'snapshot' | 'live'

/**
 * Entities explicitly permitted for public live-reaggregated charts.
 * Sensitive, internal, auth, ledger, and private collections are excluded.
 */
export const SAFE_LIVE_CHART_ENTITIES = new Set<string>([
  'matches',
  'teams',
  'competitions',
  'stadiums',
  'squad-players',
  'gate-reports',
  'startups',
  'startup-raises',
  'jobs',
  'events',
  'polls',
  'quizzes',
  'articles',
  'jerseys',
  'sponsorship-deals',
  'referees',
  'coaches',
  'match-events',
  'cleansheets',
])

const BLOCKED_CUSTOM_PREFIXES = [
  '/Kaskazini',
  '/kaskazini',
  '/admin-dashboard',
  '/api',
  '/agent',
  '/login',
  '/signup',
  '/cron',
  '/readyz',
  '/healthz',
]

export function getTargetPagePath(targetPage: string, customPath?: string | null): string {
  if (targetPage === 'custom') {
    const clean = String(customPath ?? '').trim().split(/[?#]/)[0]
    return clean || '/'
  }
  const hit = CHART_TARGET_PAGES.find((p) => p.value === targetPage)
  return hit?.path || '/'
}

export function isValidCustomChartPath(raw: string): boolean {
  const s = String(raw ?? '').trim()
  if (!s.startsWith('/') || s.startsWith('//') || /\s/.test(s)) return false
  if (s.includes('..') || s.includes(':')) return false
  const clean = s.split(/[?#]/)[0]
  if (BLOCKED_CUSTOM_PREFIXES.some((p) => clean === p || clean.startsWith(`${p}/`))) return false
  return /^\/[a-zA-Z0-9/_-]*$/.test(clean)
}

function escapeCsvCell(value: string): string {
  let clean = value.replace(/\r?\n/g, ' ').trim()
  if (/^[=+\-@\t\r]/.test(clean)) {
    clean = `'${clean}`
  }
  if (/[",]/.test(clean)) {
    return `"${clean.replace(/"/g, '""')}"`
  }
  return clean
}

export function extractGroupLabel(doc: Record<string, unknown>, groupBy?: string): string {
  const candidates = [
    groupBy,
    'status',
    'stage',
    'type',
    'gender',
    'category',
    'position',
    'country',
  ].filter((k): k is string => Boolean(k))

  for (const key of candidates) {
    const raw = doc[key]
    if (raw === null || raw === undefined || raw === '') continue
    if (typeof raw === 'object') {
      const obj = raw as Record<string, unknown>
      const label = obj.name ?? obj.title ?? obj.label ?? obj.id
      if (label !== null && label !== undefined && label !== '') {
        return String(label).replace(/(?<=\w)-(?=\w)/g, ' ')
      }
      continue
    }
    return String(raw).replace(/(?<=\w)-(?=\w)/g, ' ')
  }
  return 'Other'
}

export function aggregateRowsToCounts(
  rows: Record<string, unknown>[],
  groupBy?: string,
  maxBuckets = 30,
): { label: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const row of rows) {
    const label = extractGroupLabel(row, groupBy).slice(0, 80) || 'Other'
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, Math.max(1, Math.min(100, maxBuckets)))
}

export function aggregateRowsToCsv(
  rows: Record<string, unknown>[],
  options: { groupBy?: string; categoryLabel?: string; valueLabel?: string; maxBuckets?: number } = {},
): string {
  const catHeading = escapeCsvCell(options.categoryLabel || 'Category')
  const valHeading = escapeCsvCell(options.valueLabel || 'Count')
  const buckets = aggregateRowsToCounts(rows, options.groupBy, options.maxBuckets ?? 30)
  if (buckets.length === 0) return ''
  const lines = [`${catHeading},${valHeading}`]
  for (const b of buckets) {
    lines.push(`${escapeCsvCell(b.label)},${b.count}`)
  }
  return lines.join('\n')
}

export interface LiveQueryConfig {
  entitySlug: string
  groupBy: string
  search: string
  filters: Record<string, string>
  sort: string
}

export interface PushChartValidated {
  title: string
  chartType: PushableChartType
  targetPage: ChartTargetPage
  customPath: string | null
  slotPosition: ChartSlotPosition
  sortOrder: number
  dataMode: ChartDataMode
  isPublished: boolean
  caption: string
  source: string
  xLabel: string
  yLabel: string
  chartData: string
  sourceEntity: string
  liveQueryConfig: LiveQueryConfig | null
}

export function sanitizeFiltersRecord(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (!/^[a-zA-Z0-9_.-]{1,64}$/.test(k)) continue
    if (typeof v === 'string' && v.trim() !== '') {
      out[k] = v.trim().slice(0, 120)
    }
  }
  return out
}

export function validatePushChartInput(
  body: unknown,
): { ok: true; data: PushChartValidated } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request body.' }
  }
  const src = body as Record<string, unknown>
  const title = String(src.title ?? '').trim()
  if (title.length < 3 || title.length > 140) {
    return { ok: false, error: 'Title must be between 3 and 140 characters.' }
  }

  const chartType = String(src.chartType ?? 'bar') as PushableChartType
  if (!(PUSHABLE_CHART_TYPES as readonly string[]).includes(chartType)) {
    return { ok: false, error: 'Unsupported chart type.' }
  }

  const targetPage = String(src.targetPage ?? 'home') as ChartTargetPage
  if (!CHART_TARGET_PAGES.some((p) => p.value === targetPage)) {
    return { ok: false, error: 'Invalid target page.' }
  }

  let customPath: string | null = null
  if (targetPage === 'custom') {
    const rawCustom = String(src.customPath ?? '').trim()
    if (!isValidCustomChartPath(rawCustom)) {
      return { ok: false, error: 'Custom path must be a safe public site path starting with /.' }
    }
    customPath = rawCustom.split(/[?#]/)[0]
  }

  const slotPosition = String(src.slotPosition ?? 'middle') as ChartSlotPosition
  if (!CHART_SLOT_POSITIONS.some((s) => s.value === slotPosition)) {
    return { ok: false, error: 'Invalid slot position.' }
  }

  const sortOrderNum = Number(src.sortOrder ?? 0)
  const sortOrder = Number.isFinite(sortOrderNum) ? Math.max(-1000, Math.min(1000, Math.round(sortOrderNum))) : 0

  const dataMode: ChartDataMode = src.dataMode === 'live' ? 'live' : 'snapshot'
  const sourceEntity = String(src.sourceEntity ?? '').trim().slice(0, 80)
  if (!sourceEntity || !/^[a-z0-9-]+$/.test(sourceEntity)) {
    return { ok: false, error: 'Invalid source entity slug.' }
  }

  if (dataMode === 'live' && !SAFE_LIVE_CHART_ENTITIES.has(sourceEntity)) {
    return {
      ok: false,
      error: 'Live mode is not permitted for this entity. Use Snapshot mode for approved summaries only.',
    }
  }

  const chartData = String(src.chartData ?? '').trim()
  if (!chartData || chartData.split(/\r?\n/).length < 2) {
    return { ok: false, error: 'Chart needs at least a header row and one data row.' }
  }

  const groupBy = String(src.groupBy ?? '').trim().replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 60)
  const liveQueryConfig: LiveQueryConfig | null =
    dataMode === 'live'
      ? {
          entitySlug: sourceEntity,
          groupBy,
          search: String(src.search ?? '').trim().slice(0, 120),
          filters: sanitizeFiltersRecord(src.filters),
          sort: String(src.sort ?? '').trim().slice(0, 64),
        }
      : null

  return {
    ok: true,
    data: {
      title,
      chartType,
      targetPage,
      customPath,
      slotPosition,
      sortOrder,
      dataMode,
      isPublished: src.isPublished !== false,
      caption: String(src.caption ?? '').trim().slice(0, 240),
      source: String(src.source ?? 'Kaskazini Intel Data Matrix').trim().slice(0, 120),
      xLabel: String(src.xLabel ?? '').trim().slice(0, 80),
      yLabel: String(src.yLabel ?? 'Count').trim().slice(0, 80),
      chartData,
      sourceEntity,
      liveQueryConfig,
    },
  }
}
