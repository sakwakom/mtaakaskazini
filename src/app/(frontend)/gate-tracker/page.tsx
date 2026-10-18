import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { GateChart, type ClubSeries } from '@/components/GateChart'

export const metadata = pageMeta({ title: 'Football gate collection tracker', description: 'Gate collections reported by clubs through the season.', path: '/gate-tracker' }

export const dynamic = 'force-dynamic'

const LEVELS = [
  { value: 'kpl', label: 'KPL' },
  { value: 'nsl', label: 'NSL' },
  { value: 'div1', label: 'Division 1' },
  { value: 'div2', label: 'Division 2' },
  { value: 'regional', label: 'Regional' },
] as const

type Row = {
  club: string
  level: string
  season: string
  date: string
  opponent: string
  amount: number
}

function buildSeries(rows: Row[]): ClubSeries[] {
  const m = new Map<string, ClubSeries>()
  for (const r of rows) {
    const key = r.club.trim().toLowerCase()
    const s = m.get(key) ?? { name: r.club.trim(), total: 0, points: [] }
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
  const res = await payload.find({
    collection: 'gate-reports',
    sort: 'date',
    limit: 5000,
    pagination: false,
    depth: 0,
  })

  const seasons = [...new Set(res.docs.map((d) => d.season))].sort().reverse()
  const season = sp.season && seasons.includes(sp.season) ? sp.season : seasons[0]
  const rows = res.docs.filter((d) => d.season === season)

  const pill = (active: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${active ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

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
        {LEVELS.map((l) => (
          <a key={l.value} href={`#${l.value}`} className={pill(false)}>
            {l.label}
          </a>
        ))}
      </div>

      {LEVELS.map((l) => (
        <section
          key={l.value}
          id={l.value}
          className="mb-12 scroll-mt-4 border-t-4 border-ink pt-4"
        >
          <h2 className="headline mb-3 text-3xl md:text-4xl">{l.label}</h2>
          <GateChart series={buildSeries(rows.filter((r) => r.level === l.value))} />
        </section>
      ))}
    </div>
  )
}
