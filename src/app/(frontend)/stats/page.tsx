/**
 * stats/page.tsx
 * The staff-only analytics dashboard at /stats (editors and admins; others get a 404).
 * Shows, for the last 7, 30 or 90 days: page views, visits, bounce rate, pages per
 * visit, time on page, article scroll depth, a daily chart, how far readers get through
 * articles, top articles, best-performing topics and article types, traffic sources,
 * devices and other pages.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

const TZ = 'Africa/Nairobi'
const DAY = 86_400_000
const RANGES = [7, 30, 90]
const LIMIT = 50_000
const TYPE_LABEL: Record<string, string> = {
  news: 'News',
  feature: 'Feature',
  'our-people': 'Our People',
  'data-story': 'Data story',
  'press-release': 'Press release',
  sponsored: 'Sponsored',
}

const nf = (n: number) => n.toLocaleString('en-KE')
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
const dur = (s: number) =>
  s >= 60 ? `${Math.floor(s / 60)}m ${Math.round(s % 60)}s` : `${Math.round(s)}s`
const dayKey = (d: Date | string | number) =>
  new Date(d).toLocaleDateString('en-CA', { timeZone: TZ })

type Acc = {
  label: string
  href?: string
  views: number
  scrollSum: number
  secsSum: number
  secsN: number
  deep: number
}

function add(
  map: Map<string, Acc>,
  key: string,
  label: string,
  href: string | undefined,
  r: { maxScroll?: number | null; seconds?: number | null },
) {
  const a = map.get(key) ?? { label, href, views: 0, scrollSum: 0, secsSum: 0, secsN: 0, deep: 0 }
  a.views++
  a.scrollSum += r.maxScroll ?? 0
  if ((r.seconds ?? 0) > 0) {
    a.secsSum += r.seconds ?? 0
    a.secsN++
  }
  if ((r.maxScroll ?? 0) >= 75) a.deep++
  map.set(key, a)
}

const top = (m: Map<string, Acc>, n = 15) =>
  [...m.values()].sort((a, b) => b.views - a.views).slice(0, n)

function Kpi({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border border-rule p-4">
      <p className="kicker text-neutral-500">{label}</p>
      <p className="headline text-4xl">{value}</p>
      {note && <p className="kicker text-neutral-400">{note}</p>}
    </div>
  )
}

function Table({
  title,
  rows,
  engagement = true,
}: {
  title: string
  rows: Acc[]
  engagement?: boolean
}) {
  return (
    <section className="mb-10">
      <h2 className="kicker mb-2 border-b border-ink pb-1">{title}</h2>
      {rows.length === 0 ? (
        <p className="kicker text-neutral-500">No data yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1 pr-3">Name</th>
                <th className="py-1 pr-3 text-right">Views</th>
                {engagement && (
                  <>
                    <th className="py-1 pr-3 text-right">Avg scroll</th>
                    <th className="py-1 pr-3 text-right">Read to 75%</th>
                    <th className="py-1 text-right">Avg time</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.label}-${i}`} className="border-b border-rule">
                  <td className="max-w-[320px] truncate py-2 pr-3">
                    {r.href ? (
                      <Link href={r.href} className="underline">
                        {r.label}
                      </Link>
                    ) : (
                      r.label
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right font-bold">{nf(r.views)}</td>
                  {engagement && (
                    <>
                      <td className="py-2 pr-3 text-right">{Math.round(r.scrollSum / r.views)}%</td>
                      <td className="py-2 pr-3 text-right">{pct(r.deep, r.views)}%</td>
                      <td className="py-2 text-right">
                        {r.secsN ? dur(r.secsSum / r.secsN) : '-'}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

function DailyBars({ days }: { days: { day: string; views: number; sessions: number }[] }) {
  const W = 700,
    H = 170,
    L = 36,
    T = 8,
    B = 22
  const max = Math.max(1, ...days.map((d) => d.views))
  const bw = (W - L) / days.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Page views per day">
      {[0, 0.5, 1].map((f) => {
        const y = T + (1 - f) * (H - T - B)
        return (
          <g key={f}>
            <line x1={L} x2={W} y1={y} y2={y} stroke="#d9d9d9" />
            <text x={L - 4} y={y + 4} textAnchor="end" fontSize="10" fill="#666">
              {Math.round(max * f)}
            </text>
          </g>
        )
      })}
      {days.map((d, i) => {
        const h = (d.views / max) * (H - T - B)
        return (
          <rect
            key={d.day}
            x={L + i * bw + 1}
            y={H - B - h}
            width={Math.max(bw - 2, 1)}
            height={h}
            fill="#0a7cff"
          >
            <title>{`${d.day}: ${d.views} views, ${d.sessions} visits`}</title>
          </rect>
        )
      })}
      <text x={L} y={H - 6} fontSize="10" fill="#666">
        {days[0].day.slice(5)}
      </text>
      <text x={W} y={H - 6} textAnchor="end" fontSize="10" fill="#666">
        {days[days.length - 1].day.slice(5)}
      </text>
    </svg>
  )
}

export default async function Stats({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>
}) {
  const user = await getCurrentUser()
  if (!isEditorOrAdmin(user)) notFound()

  const sp = await searchParams
  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 30
  const since = new Date(Date.now() - days * DAY).toISOString()

  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'page-views',
    where: { createdAt: { greater_than_equal: since } },
    sort: 'createdAt',
    limit: LIMIT,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const docs = res.docs

  // ── totals ──
  const perSession = new Map<string, number>()
  const dayList = Array.from({ length: days }, (_, i) => dayKey(Date.now() - (days - 1 - i) * DAY))
  const perDay = new Map(dayList.map((d) => [d, { views: 0, sessions: new Set<string>() }]))

  const articles = new Map<string, Acc>()
  const topics = new Map<string, Acc>()
  const types = new Map<string, Acc>()
  const sources = new Map<string, Acc>()
  const devices = new Map<string, Acc>()
  const pages = new Map<string, Acc>()

  let artViews = 0,
    artScroll = 0,
    artDeep = 0
  const reach = [0, 0, 0, 0] // 25, 50, 75, 100
  let secsSum = 0,
    secsN = 0

  for (const r of docs) {
    perSession.set(r.session, (perSession.get(r.session) ?? 0) + 1)
    const d = perDay.get(dayKey(r.createdAt))
    if (d) {
      d.views++
      d.sessions.add(r.session)
    }
    if ((r.seconds ?? 0) > 0) {
      secsSum += r.seconds ?? 0
      secsN++
    }

    if (r.articleId) {
      add(articles, String(r.articleId), r.title || r.path, r.path, r)
      const cat = r.category || 'Uncategorised'
      add(topics, cat, cat, undefined, r)
      add(types, r.type || 'news', TYPE_LABEL[r.type ?? 'news'] ?? r.type ?? 'News', undefined, r)
      artViews++
      artScroll += r.maxScroll ?? 0
      const s = r.maxScroll ?? 0
      if (s >= 75) artDeep++
      ;[25, 50, 75, 100].forEach((t, i) => {
        if (s >= t) reach[i]++
      })
    } else {
      add(pages, r.path, r.path, r.path, r)
    }
    const src = r.source || 'Direct'
    add(sources, src, src, undefined, r)
    const dev = r.device || 'desktop'
    add(devices, dev, dev[0].toUpperCase() + dev.slice(1), undefined, r)
  }

  const views = docs.length
  const visits = perSession.size
  const bounces = [...perSession.values()].filter((n) => n === 1).length
  const series = dayList.map((d) => ({
    day: d,
    views: perDay.get(d)!.views,
    sessions: perDay.get(d)!.sessions.size,
  }))

  const pill = (active: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${active ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-10">
      <p className="kicker">Staff only</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">
        Site statistics
      </h1>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        {RANGES.map((r) => (
          <Link key={r} href={`/stats?days=${r}`} className={pill(r === days)}>
            Last {r} days
          </Link>
        ))}
        <Link href="/Kaskazini/globals/analytics-settings" className="kicker ml-auto underline">
          Analytics settings
        </Link>
      </div>

      {docs.length >= LIMIT && (
        <p className="kicker mb-4 text-red-700">
          This range has more than {nf(LIMIT)} page views, so only the oldest {nf(LIMIT)} are shown.
        </p>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Page views" value={nf(views)} />
        <Kpi label="Visits" value={nf(visits)} note="tab sessions, not people" />
        <Kpi label="Bounce rate" value={`${pct(bounces, visits)}%`} note="visits with one page" />
        <Kpi label="Pages per visit" value={visits ? (views / visits).toFixed(1) : '0'} />
        <Kpi label="Avg time on page" value={secsN ? dur(secsSum / secsN) : '-'} />
        <Kpi label="Articles read" value={nf(artViews)} />
        <Kpi
          label="Avg article scroll"
          value={`${artViews ? Math.round(artScroll / artViews) : 0}%`}
        />
        <Kpi label="Read to 75%+" value={`${pct(artDeep, artViews)}%`} note="of article views" />
      </div>

      <section className="mb-10">
        <h2 className="kicker mb-2 border-b border-ink pb-1">Page views per day</h2>
        <DailyBars days={series} />
      </section>

      <section className="mb-10">
        <h2 className="kicker mb-2 border-b border-ink pb-1">
          How far readers get through articles
        </h2>
        {['25%', '50%', '75%', '100%'].map((l, i) => (
          <div key={l} className="mb-2 flex items-center gap-3">
            <span className="kicker w-12">{l}</span>
            <div className="h-5 flex-1 bg-neutral-100">
              <div className="h-5 bg-accent" style={{ width: `${pct(reach[i], artViews)}%` }} />
            </div>
            <span className="kicker w-12 text-right">{pct(reach[i], artViews)}%</span>
          </div>
        ))}
      </section>

      <Table title="Top articles" rows={top(articles)} />
      <Table title="Topics (categories)" rows={top(topics)} />
      <Table title="Article types" rows={top(types)} />
      <Table title="Traffic sources" rows={top(sources)} engagement={false} />
      <Table title="Devices" rows={top(devices)} engagement={false} />
      <Table
        title="Other pages (home, categories, sections)"
        rows={top(pages)}
        engagement={false}
      />

      <p className="kicker text-neutral-500">
        Scroll depth and time are recorded when a reader leaves or hides the page, so some mobile
        visits may be missing them. Visits are anonymous tab sessions, so the same person on two
        devices counts twice. Staff visits are excluded unless you turn that off in the settings.
        These figures come from the built-in tracker only; Google Analytics and Meta show their own
        numbers in their own dashboards.
      </p>
    </div>
  )
}
