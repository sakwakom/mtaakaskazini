/**
 * livescores/page.tsx
 * /livescores: a sidebar listing every competition covered, and a main area that shows either one
 * competition (?c=ID, tabs for standings, top scorers, clean sheets, fixtures and results) or, with
 * none selected, the matches of a chosen day with sport and date filters.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CompetitionSidebar } from '@/components/CompetitionSidebar'
import { CompetitionView, isTab } from '@/components/CompetitionView'
import { Livescore } from '@/components/Livescore'
import { getPayloadClient } from '@/lib/articles'
import { listCompetitions, loadCompetition } from '@/lib/competitionData'
import { shiftDate, todayNairobi } from '@/lib/livescore'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Livescores',
  description:
    'Live and upcoming matches, standings, top scorers and clean sheets, including local leagues.',
  path: '/livescores',
})

type SP = { date?: string; sport?: string; c?: string; tab?: string }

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
    const sport = sp.sport || undefined
    const sports = await (
      await getPayloadClient()
    ).find({ collection: 'sports', limit: 50, sort: 'name', depth: 0 })
    const href = (d: string, s?: string) => `/livescores?date=${d}${s ? `&sport=${s}` : ''}`
    const pill = (on: boolean) =>
      `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

    main = (
      <div>
        <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl md:text-6xl">Livescores</h1>
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          <Link href={href(date)} className={pill(!sport)}>
            All sports
          </Link>
          {sports.docs.map((s) => (
            <Link key={s.id} href={href(date, s.slug)} className={pill(sport === s.slug)}>
              {s.name}
            </Link>
          ))}
        </div>
        <div className="mb-6 flex items-center justify-between">
          <Link
            href={href(shiftDate(date, -1), sport)}
            className="kicker border border-ink px-3 py-2"
          >
            ← Prev
          </Link>
          <span className="kicker">{date === today ? 'Today' : date}</span>
          <Link
            href={href(shiftDate(date, 1), sport)}
            className="kicker border border-ink px-3 py-2"
          >
            Next →
          </Link>
        </div>
        <Livescore date={date} sport={sport} title="Matches" showAllLink={false} />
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
