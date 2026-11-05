/**
 * livescores/page.tsx
 * /livescores: a sidebar listing every competition covered, and a main area that shows either one
 * competition (?c=ID, tabs for standings, top scorers, clean sheets, fixtures and results) or, with
 * none selected, the matches of a chosen day with sport and date filters. The "Jump to date"
 * calendar (top right) highlights match days and jumps to any date. Earlier / Later matches jump
 * to the previous or next day that actually has matches, so past results can be scrolled through
 * without landing on empty days.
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
  const competitions = await listCompetitions()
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
    const sport = sp.sport || undefined
    const list: 'main' | 'other' = sp.list === 'other' ? 'other' : 'main'
    const [sports, days, prevDay, nextDay] = await Promise.all([
      getPayloadClient().then((p) =>
        p.find({ collection: 'sports', limit: 50, sort: 'name', depth: 0 }),
      ),
      matchDays(month, sport),
      adjacentMatchDay(date, 'prev', sport),
      adjacentMatchDay(date, 'next', sport),
    ])
    const href = (d: string, s?: string) => `/livescores?date=${d}${s ? `&sport=${s}` : ''}${list === 'other' ? '&list=other' : ''}`
    const pill = (on: boolean) =>
      `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`
    const step = 'kicker border border-ink px-3 py-2'
    const stepOff = 'kicker border border-rule px-3 py-2 text-neutral-400'

    main = (
      <div>
        <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl md:text-6xl">Livescores</h1>

        <nav className="mb-4 flex gap-1 overflow-x-auto" aria-label="Livescore views">
          <Link href={`/livescores?date=${date}${sport ? `&sport=${sport}` : ''}`} className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${list === 'main' ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}>Main leagues</Link>
          <Link href={`/livescores?date=${date}&list=other${sport ? `&sport=${sport}` : ''}`} className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${list === 'other' ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}>Other leagues</Link>
          <Link href="/livescores/calendar" className="kicker whitespace-nowrap border-b-4 border-transparent px-3 py-3 hover:border-rule">Calendar</Link>
        </nav>

        {/* filters on the left, Jump to date on the right */}
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            <Link href={href(date)} className={pill(!sport)}>
              All sports
            </Link>
            {sports.docs.map((s) => (
              <Link key={s.id} href={href(date, s.slug)} className={pill(sport === s.slug)}>
                {s.name}
              </Link>
            ))}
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

        <div className="mb-6 flex items-center justify-between gap-2">
          {prevDay ? (
            <Link href={href(prevDay, sport)} className={step}>
              ← Earlier matches
            </Link>
          ) : (
            <span className={stepOff}>← Earlier matches</span>
          )}
          <div className="text-center">
            <span className="kicker block">{date === today ? 'Today' : longDate(date)}</span>
            {date !== today && (
              <Link href={href(today, sport)} className="kicker underline">
                Back to today
              </Link>
            )}
          </div>
          {nextDay ? (
            <Link href={href(nextDay, sport)} className={step}>
              Later matches →
            </Link>
          ) : (
            <span className={stepOff}>Later matches →</span>
          )}
        </div>

        <Livescore date={date} sport={sport} list={list} title="Matches" showAllLink={false} />
      </div>
    )
  }

  return (
    <div className="grid gap-8 py-10 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="lg:border-r lg:border-rule lg:pr-4">
        <CompetitionSidebar items={competitions} activeId={compId} />
      </aside>
      <div className="min-w-0">{main}</div>
    </div>
  )
}

