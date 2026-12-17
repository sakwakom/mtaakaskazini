/**
 * livescores/calendar/page.tsx
 * /livescores/calendar: a month grid of fixtures and results. Pacer Dark Theme.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { KpiStrip } from '@/components/KpiStrip'
import { getPayloadClient } from '@/lib/articles'
import { todayNairobi } from '@/lib/livescore'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Fixtures calendar',
  description:
    'A month calendar of fixtures and results, with derbies and relegation battles marked.',
  path: '/livescores/calendar',
})

const pad = (n: number) => String(n).padStart(2, '0')
const shift = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + by, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const sel =
  'bg-[#101a14] border border-dotted border-white/30 p-2 font-mono text-[11px] uppercase tracking-widest text-white outline-none focus:border-[#83c68e]'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; sport?: string; tag?: string }>
}) {
  const sp = await searchParams
  const today = todayNairobi()
  const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : today.slice(0, 7)
  const tag = sp.tag === 'derby' || sp.tag === 'relegation' ? sp.tag : ''

  const payload = await getPayloadClient()
  const [sportsRes, res] = await Promise.all([
    payload.find({ collection: 'sports', sort: 'name', limit: 50, depth: 0 }),
    payload.find({
      collection: 'matches',
      where: {
        and: [
          { kickoff: { greater_than_equal: `${month}-01T00:00:00+03:00` } },
          { kickoff: { less_than: `${shift(month, 1)}-01T00:00:00+03:00` } },
          { hidden: { not_equals: true } },
        ],
      },
      select: {
        kickoff: true,
        home: true,
        away: true,
        homeScore: true,
        awayScore: true,
        status: true,
        competition: true,
        isDerby: true,
        isRelegationBattle: true,
      },
      sort: 'kickoff',
      limit: 3000,
      pagination: false,
      depth: 1,
    }),
  ])

  const sports = [...(sportsRes.docs as any[])].sort(
    (a, b) =>
      (/^football/i.test(a.slug) ? 0 : /rugby/i.test(a.slug) ? 1 : /basket/i.test(a.slug) ? 2 : 3) -
        (/^football/i.test(b.slug)
          ? 0
          : /rugby/i.test(b.slug)
            ? 1
            : /basket/i.test(b.slug)
              ? 2
              : 3) || a.name.localeCompare(b.name),
  )
  const sport = sports.find((s) => s.slug === sp.sport)?.slug as string | undefined

  const list = (res.docs as any[]).filter((m) => {
    const c = m.competition && typeof m.competition === 'object' ? m.competition : null
    if (!c || c.active === false) return false
    if (sport && (typeof c.sport === 'object' ? c.sport?.slug : '') !== sport) return false
    return tag === 'derby'
      ? m.isDerby === true
      : tag === 'relegation'
        ? m.isRelegationBattle === true
        : true
  })

  const byDay = new Map<string, any[]>()
  for (const m of list) byDay.set(day(m.kickoff), [...(byDay.get(day(m.kickoff)) ?? []), m])

  const [y, mo] = month.split('-').map(Number)
  const lead = (new Date(`${month}-01T12:00:00+03:00`).getUTCDay() + 6) % 7
  const total = new Date(Date.UTC(y, mo, 0)).getUTCDate()
  const cells: (number | null)[] = [
    ...Array(lead).fill(null),
    ...Array.from({ length: total }, (_, i) => i + 1),
  ]
  while (cells.length % 7) cells.push(null)

  const perDow = DOW.map((d, i) => ({
    label: d,
    value: [...byDay.entries()]
      .filter(([k]) => (new Date(`${k}T12:00:00+03:00`).getUTCDay() + 6) % 7 === i)
      .reduce((n, [, v]) => n + v.length, 0),
  }))
  const busy = [...perDow].sort((a, b) => b.value - a.value)[0]

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({ month, sport, tag: tag || undefined, ...p }).forEach(
      ([k, v]) => v && u.set(k, v),
    )
    return `/livescores/calendar?${u.toString()}`
  }

  const title = new Date(`${month}-01T12:00:00+03:00`).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })

  return (
    <div className="py-12 max-w-[1400px] mx-auto px-4 md:px-8">
      <div className="mb-8 border-b border-dotted border-white/15 pb-6">
        <h1 className="font-display text-[30px] sm:text-[42px] uppercase text-white leading-none">
          Fixtures Calendar
        </h1>
      </div>

      <nav
        className="mb-8 flex flex-wrap gap-4 sm:gap-6 border-b border-dotted border-white/15 pb-px"
        aria-label="Livescore views"
      >
        <Link
          href="/livescores"
          className="font-mono text-[13px] uppercase tracking-widest pb-3 pt-2 text-white/50 hover:text-white transition-colors"
        >
          Matches
        </Link>
        <Link
          href="/livescores/calendar"
          aria-current="page"
          className="font-mono text-[13px] uppercase tracking-widest pb-3 pt-2 text-[#83c68e] relative"
        >
          Calendar
          <span className="absolute bottom-[-1px] left-0 right-0 h-[1px] bg-[#83c68e]" />
        </Link>
      </nav>

      {/* Filters */}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Link
            href={link({ month: shift(month, -1) })}
            className="flex h-9 w-9 items-center justify-center border border-dotted border-white/30 text-white/50 hover:text-white hover:border-white transition-colors"
          >
            ←
          </Link>
          <span className="font-mono text-[14px] uppercase tracking-widest text-white min-w-[140px] text-center">
            {title}
          </span>
          <Link
            href={link({ month: shift(month, 1) })}
            className="flex h-9 w-9 items-center justify-center border border-dotted border-white/30 text-white/50 hover:text-white hover:border-white transition-colors"
          >
            →
          </Link>
        </div>

        <form className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto sm:ml-auto">
          <input type="hidden" name="month" value={month} />
          <select name="sport" defaultValue={sport ?? ''} className={sel}>
            <option value="">All sports</option>
            {sports.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="tag" defaultValue={tag} className={sel}>
            <option value="">All tags</option>
            <option value="derby">Derbies</option>
            <option value="relegation">Relegation battles</option>
          </select>
          <button
            type="submit"
            className="border border-dotted border-[#83c68e] bg-transparent px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-[#83c68e] hover:bg-[#83c68e] hover:text-[#101a14] transition-colors"
          >
            Filter
          </button>
        </form>
      </div>

      {/* Calendar Grid */}
      <div className="overflow-x-auto border border-dotted border-white/15 bg-[#101a14]">
        <div className="min-w-[640px]">
          {/* Days of Week */}
          <div className="grid grid-cols-7 border-b border-dotted border-white/15 bg-white/5">
          {DOW.map((d) => (
            <div
              key={d}
              className="p-3 text-center font-mono text-[10px] font-bold uppercase tracking-widest text-white/40"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const key = d ? `${month}-${pad(d)}` : `empty-${i}`
            const dayMatches = d ? (byDay.get(key) ?? []) : []
            const isToday = key === today

            return (
              <div
                key={key}
                className={`min-h-[140px] border-b border-r border-dotted border-white/15 p-2 relative flex flex-col ${
                  !d ? 'bg-transparent border-transparent' : 'bg-[#101a14]'
                } ${i % 7 === 6 ? 'border-r-0' : ''}`}
              >
                {d && (
                  <>
                    <Link
                      href={`/livescores?date=${key}`}
                      className={`inline-block self-start font-mono text-[12px] mb-2 px-1.5 py-0.5 transition-colors ${isToday ? 'bg-[#83c68e] text-[#101a14] font-bold' : 'text-white/40 hover:text-white'}`}
                    >
                      {d}
                    </Link>

                    <div className="flex flex-col gap-1 overflow-y-auto max-h-[100px] pr-1 scrollbar-none">
                      {dayMatches.map((m) => (
                        <Link
                          key={m.id}
                          href={`/match/${m.id}`}
                          className="group block text-[11px] leading-tight text-white/70 hover:text-[#83c68e] transition-colors"
                        >
                          <span className="font-mono text-white/30 mr-1 group-hover:text-[#83c68e]/50">
                            {clock(m.kickoff)}
                          </span>
                          <span className="font-semibold">{m.home}</span> v{' '}
                          <span className="font-semibold">{m.away}</span>
                          {m.isDerby && <span className="text-[#83c68e] ml-1">D</span>}
                          {m.isRelegationBattle && <span className="text-red-400 ml-1">R</span>}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )
          })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 font-mono text-[10px] uppercase tracking-widest text-white/30">
        D = Derby, R = Relegation battle. Both are set by hand on the match in the admin. A day
        number links to that day's livescores.
      </div>

      {/* Analytics Section */}
      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <ChartCard
          kicker="Analysis"
          title="Busiest days of the week"
          what="How many matches are scheduled on each day of the week for this month."
          how="A longer bar means more matches."
          quick={busy ? `${busy.label} is the busiest day with ${busy.value} matches.` : undefined}
          rows={perDow.map((d) => ({ label: d.label, value: d.value }))}
        />
      </div>
    </div>
  )
}
