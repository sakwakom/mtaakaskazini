/**
 * livescores/page.tsx
 * /livescores: a sidebar listing every competition covered, and a main area that shows either one
 * competition (?c=ID, tabs for standings, scorers, fixtures and results) or, with none selected, the
 * matches of a chosen day.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CompetitionSidebar } from '@/components/CompetitionSidebar'
import { CompetitionView, isTab } from '@/components/CompetitionView'
import { Livescore } from '@/components/Livescore'
import { MatchCalendar } from '@/components/MatchCalendar'
import { getPayloadClient } from '@/lib/articles'
import { listCompetitions, loadCompetition } from '@/lib/competitionData'
import { adjacentMatchDay, matchDays, todayNairobi } from '@/lib/livescore'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Livescores',
  description:
    'Live and upcoming matches, standings, top scorers and clean sheets, including local leagues.',
  path: '/livescores',
})

type SP = { date?: string; sport?: string; c?: string; tab?: string; month?: string; list?: string }
const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const longDate = (d: string) =>
  new Date(`${d}T12:00:00+03:00`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })

export default async function LivescoresPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const allCompetitions = await listCompetitions()
  const openComp = sp.c ? allCompetitions.find((c) => String(c.id) === sp.c) : undefined
  const picked = sp.sport === 'all' ? '' : sp.sport || openComp?.sportSlug || 'football'
  const sameSport = (a: string, b: string) =>
    a === b || (/^football/i.test(a) && /^football/i.test(b))
  const competitions = allCompetitions.filter(
    (c) => !picked || sameSport(picked, c.sportSlug ?? ''),
  )
  const compId = Number(sp.c) || undefined

  let main: React.ReactNode
  if (compId) {
    const data = await loadCompetition(compId)
    if (!data) notFound()
    main = <CompetitionView data={data} tab={isTab(sp.tab) ? sp.tab : 'standings'} />
  } else {
    const today = todayNairobi()
    const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today
    const month = sp.month && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : date.slice(0, 7)
    const list: 'main' | 'other' = sp.list === 'other' ? 'other' : 'main'
    const sportsRes = await getPayloadClient().then((p) =>
      p.find({ collection: 'sports', limit: 50, sort: 'name', depth: 0 }),
    )
    const sports = [...sportsRes.docs].sort(
      (a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name),
    )
    const football = sports.find((s) => /^football/i.test(s.slug))
    const sport = sp.sport === 'all' ? undefined : sp.sport || football?.slug || undefined
    const [days, prevDay, nextDay] = await Promise.all([
      matchDays(month, sport),
      adjacentMatchDay(date, 'prev', sport),
      adjacentMatchDay(date, 'next', sport),
    ])

    // Rule #14: Standardized radius
    // Rule #15: High contrast active/inactive states
    const q = (d: string, s: string | undefined, l: 'main' | 'other' = list) =>
      `/livescores?date=${d}&sport=${s ?? 'all'}${l === 'other' ? '&list=other' : ''}`
    const pill = (on: boolean) =>
      `kicker whitespace-nowrap rounded-sm border px-4 py-2 transition-colors ${
        on
          ? 'border-ink bg-ink text-white shadow-sm'
          : 'border-rule text-neutral-600 hover:border-ink hover:text-text dark:hover:border-emerald-600'
      }`
    const view = (on: boolean) =>
      `kicker whitespace-nowrap border-b-2 px-4 py-3 transition-colors ${
        on
          ? 'border-accent font-bold text-text'
          : 'border-transparent text-neutral-500 hover:border-ink hover:text-text dark:hover:border-emerald-600'
      }`
    const step =
      'kicker border border-rule px-4 py-2 rounded-sm text-text hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors'
    const stepOff =
      'kicker border border-rule px-4 py-2 rounded-sm text-neutral-300 dark:text-neutral-700 bg-neutral-50/50 dark:bg-neutral-900/20'

    main = (
      <div>
        {/* Rule #9: Specific headline */}
        <h1 className="headline mb-6 border-b border-rule pb-4 text-5xl md:text-6xl text-text">
          Livescores
        </h1>

        {/* Navigation Tabs */}
        <nav
          className="mb-6 flex gap-2 overflow-x-auto border-b border-rule"
          aria-label="Livescore views"
        >
          <Link href={q(date, sport, 'main')} className={view(list === 'main')}>
            Main leagues
          </Link>
          <Link href={q(date, sport, 'other')} className={view(list === 'other')}>
            Other leagues
          </Link>
          <Link href="/livescores/calendar" className={view(false)}>
            Calendar
          </Link>
        </nav>

        {/* Sport Filters + Calendar Button */}
        <div className="mb-8 flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-2">
            {sports.map((s) => (
              <Link key={s.id} href={q(date, s.slug)} className={pill(sport === s.slug)}>
                {s.name}
              </Link>
            ))}
            <Link href={q(date, undefined)} className={pill(!sport)}>
              All sports
            </Link>
          </div>
          <MatchCalendar
            date={date}
            month={month}
            sport={sport}
            days={days}
            today={today}
            open={Boolean(sp.month)}
          />
        </div>

        {/* Date Navigation (Rule #8: Group with spacing, Rule #17: Align by eye) */}
        <div className="mb-6 flex items-center justify-between gap-4 rounded-sm border border-rule bg-paper p-3 shadow-sm dark:bg-neutral-900/50">
          {prevDay ? (
            <Link href={q(prevDay, sport)} className={step}>
              &larr; Earlier
            </Link>
          ) : (
            <span className={stepOff}>&larr; Earlier</span>
          )}

          <div className="text-center">
            <span className="kicker block text-neutral-500">
              {date === today ? 'Today' : longDate(date)}
            </span>
            {date !== today && (
              <Link
                href={q(today, sport)}
                className="mt-1 inline-block font-mono text-[10px] font-bold uppercase tracking-widest text-accent hover:underline"
              >
                Jump to today
              </Link>
            )}
          </div>

          {nextDay ? (
            <Link href={q(nextDay, sport)} className={step}>
              Later &rarr;
            </Link>
          ) : (
            <span className={stepOff}>Later &rarr;</span>
          )}
        </div>

        <Livescore date={date} sport={sport} list={list} title="Matches" showAllLink={false} />
      </div>
    )
  }

  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="lg:border-r lg:border-rule lg:pr-6">
        <CompetitionSidebar items={competitions} activeId={compId} />
      </aside>
      <div className="min-w-0">{main}</div>
    </div>
  )
}
