/**
 * livescores/calendar/page.tsx
 * /livescores/calendar: a month grid of fixtures and results. Each day lists its matches with the
 * time or score and two tags set by hand on the match: Derby and Relegation battle. Filters: sport
 * and tag (all, derbies, relegation battles). Month arrows move between months; a day links to
 * that day's livescores. Hidden matches and inactive competitions are left out.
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
const sel = 'border border-ink p-2 text-sm'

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
  const sports = [...(sportsRes.docs as any[])].sort((a, b) => (/^football$/i.test(a.slug) ? 0 : /rugby/i.test(a.slug) ? 1 : /basket/i.test(a.slug) ? 2 : 3) - (/^football$/i.test(b.slug) ? 0 : /rugby/i.test(b.slug) ? 1 : /basket/i.test(b.slug) ? 2 : 3) || a.name.localeCompare(b.name))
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
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Fixtures calendar
      </h1>
      <nav className="mb-5 flex gap-1" aria-label="Livescore views">
        <Link
          href="/livescores"
          className="kicker border-b-4 border-transparent px-3 py-3 hover:border-rule"
        >
          Matches
        </Link>
        <Link
          href="/livescores/calendar"
          aria-current="page"
          className="kicker border-b-4 border-accent px-3 py-3 font-bold"
        >
          Calendar
        </Link>
      </nav>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Link
          href={link({ month: shift(month, -1) })}
          className="kicker border border-ink px-3 py-2"
        >
          ← {shift(month, -1)}
        </Link>
        <strong className="headline text-2xl">{title}</strong>
        <Link
          href={link({ month: shift(month, 1) })}
          className="kicker border border-ink px-3 py-2"
        >
          {shift(month, 1)} →
        </Link>
        <Link href={link({ month: today.slice(0, 7) })} className="kicker underline">
          This month
        </Link>
        <form action="/livescores/calendar" className="ml-auto flex flex-wrap gap-2">
          <input type="hidden" name="month" value={month} />
          <select name="sport" defaultValue={sport ?? ''} className={sel} aria-label="Sport">
            <option value="">All sports</option>
            {sports.map((s) => (
              <option key={s.id} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          <select name="tag" defaultValue={tag} className={sel} aria-label="Tag">
            <option value="">All matches</option>
            <option value="derby">Derbies only</option>
            <option value="relegation">Relegation battles only</option>
          </select>
          <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Filter</button>
        </form>
      </div>

      <KpiStrip
        items={[
          { label: 'Matches this month', value: list.length },
          { label: 'Days with matches', value: byDay.size },
          { label: 'Derbies', value: list.filter((m) => m.isDerby).length },
          { label: 'Relegation battles', value: list.filter((m) => m.isRelegationBattle).length },
        ]}
      />

      <div className="mb-8 overflow-x-auto">
        <div className="grid min-w-[760px] grid-cols-7 gap-px border border-rule bg-rule">
          {DOW.map((d) => (
            <div key={d} className="kicker bg-paper p-2 text-center text-neutral-500">
              {d}
            </div>
          ))}
          {cells.map((d, i) => {
            if (d === null) return <div key={i} className="min-h-[96px] bg-neutral-50" />
            const key = `${month}-${pad(d)}`
            const ms = byDay.get(key) ?? []
            return (
              <div
                key={i}
                className={`min-h-[96px] bg-paper p-1.5 ${key === today ? 'outline outline-2 outline-accent' : ''}`}
              >
                <Link
                  href={`/livescores?date=${key}`}
                  className={`kicker block ${ms.length ? 'font-bold underline' : 'text-neutral-500'}`}
                >
                  {d}
                </Link>
                <ul className="mt-1 space-y-1">
                  {ms.slice(0, 3).map((m) => {
                    const done =
                      m.homeScore != null && m.awayScore != null && m.status !== 'scheduled'
                    return (
                      <li key={m.id} className="text-[11px] leading-tight">
                        <span className="text-neutral-500">
                          {done ? `${m.homeScore}-${m.awayScore}` : clock(m.kickoff)}
                        </span>{' '}
                        <span className="font-bold">
                          {m.home} v {m.away}
                        </span>
                        {m.isDerby && <span className="kicker ml-1 text-accent">D</span>}
                        {m.isRelegationBattle && (
                          <span className="kicker ml-1 text-red-600">R</span>
                        )}
                      </li>
                    )
                  })}
                </ul>
                {ms.length > 3 && (
                  <Link href={`/livescores?date=${key}`} className="kicker text-[10px] underline">
                    +{ms.length - 3} more
                  </Link>
                )}
              </div>
            )
          })}
        </div>
        <p className="kicker mt-2 text-neutral-500">
          D = derby, R = relegation battle. Both are set by hand on the match in the admin. A day
          number links to that day's livescores.
        </p>
      </div>

      <ChartCard
        id="weekdays"
        title="Matches by day of the week"
        what={`How many matches fall on each day of the week in ${title}.`}
        how="A longer bar means a busier day. Use it to see whether your matches cluster on weekends."
        quick={
          busy && busy.value > 0
            ? `${busy.label} is the busiest day, with ${busy.value} ${busy.value === 1 ? 'match' : 'matches'}.`
            : undefined
        }
        rows={perDow}
        max={7}
        empty="No matches this month."
      />
    </div>
  )
}
