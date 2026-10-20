/**
 * gate-tracker/page.tsx
 * The public Gate collection tracker. One line chart per COMPETITION (from the gate reports'
 * competition, falling back to the old level for earlier reports), each club a line, each point one
 * reported game. A season filter and anchor chips jump between competitions. Only club, date,
 * opponent and the collection are shown; nothing staff-only.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { GateChart, type ClubSeries } from '@/components/GateChart'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Football gate collection tracker',
  description: 'Gate collections reported by clubs through the season.',
  path: '/gate-tracker',
})

const LEGACY: Record<string, string> = {
  kpl: 'KPL',
  nsl: 'NSL',
  div1: 'Division 1',
  div2: 'Division 2',
  regional: 'Regional',
}
const anchor = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-')

function buildSeries(rows: any[]): ClubSeries[] {
  const m = new Map<string, ClubSeries>()
  for (const r of rows) {
    const key = String(r.club).trim().toLowerCase()
    const s = m.get(key) ?? { name: String(r.club).trim(), total: 0, points: [] }
    s.total += r.amount
    s.points.push({
      t: new Date(r.date).getTime(),
      date: r.date,
      opponent: r.opponent,
      amount: r.amount,
    })
    m.set(key, s)
  }
  return [...m.values()].sort((a, b) => b.total - a.total)
}

export default async function GateTracker({
  searchParams,
}: {
  searchParams: Promise<{ season?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const docs = (
    await payload.find({
      collection: 'gate-reports',
      sort: 'date',
      limit: 5000,
      pagination: false,
      depth: 1,
    })
  ).docs as any[]

  const seasons = [...new Set(docs.map((d) => d.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : seasons[0]

  const byComp = new Map<string, any[]>()
  for (const d of docs.filter((x) => x.season === season)) {
    const name =
      typeof d.competition === 'object' && d.competition
        ? d.competition.name
        : (LEGACY[d.level] ?? 'Other')
    byComp.set(name, [...(byComp.get(name) ?? []), d])
  }
  const sections = [...byComp.entries()].sort(([a], [b]) => a.localeCompare(b))

  const pill = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-10">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">
        Gate collection tracker
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Gate collections reported by clubs through the season. Reporting is voluntary, so figures
        are incomplete and unaudited.
      </p>

      {seasons.length > 1 && (
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {seasons.map((s) => (
            <Link
              key={s}
              href={`/gate-tracker?season=${encodeURIComponent(s)}`}
              className={pill(s === season)}
            >
              {s}
            </Link>
          ))}
        </div>
      )}
      <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
        {sections.map(([name]) => (
          <a key={name} href={`#${anchor(name)}`} className={pill(false)}>
            {name}
          </a>
        ))}
      </div>

      {sections.length === 0 && <p className="kicker">No gate collections reported yet.</p>}
      {sections.map(([name, rows]) => (
        <section
          key={name}
          id={anchor(name)}
          className="mb-12 scroll-mt-4 border-t-4 border-ink pt-4"
        >
          <h2 className="headline mb-3 text-3xl md:text-4xl">{name}</h2>
          <GateChart series={buildSeries(rows)} />
        </section>
      ))}
    </div>
  )
}
