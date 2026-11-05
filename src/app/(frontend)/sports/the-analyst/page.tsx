/**
 * sports/the-analyst/page.tsx
 * The Analyst home. Layout, top to bottom: the lead story, the latest analysis articles, a stats hub
 * (cards for Teams, Stadiums, Referees, Coaches and Matches, each with a live number and a link to
 * its pages), then the Kenya Premier League and Women Premier League top 5. Articles come from the
 * "the-analyst" category under Sports, newest first, 9 per page.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ArticleCard } from '@/components/ArticleCard'
import { KPL, LeagueTop5, WPL } from '@/components/SportsSidebar'
import { getPayloadClient } from '@/lib/articles'
import { ANALYST } from '@/lib/analystMenu'
import { articlesIn, scope } from '@/lib/sectionData'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'The Analyst',
  description:
    'Analysis of Kenyan sport: stories first, then the data behind them on teams, stadiums, referees and coaches.',
  path: '/sports/the-analyst',
})

const card = { background: 'var(--ki-surface-field)', borderColor: 'var(--ki-border)' } as const

export default async function Page({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const payload = await getPayloadClient()
  const sc = await scope('sports', 'the-analyst')
  const [articles, teams, stadiums, referees, coaches, matches] = await Promise.all([
    sc
      ? articlesIn(sc.ids, page, 9)
      : Promise.resolve({ docs: [] as any[], hasNextPage: false, hasPrevPage: false }),
    payload.count({ collection: 'teams' }),
    payload.count({ collection: 'stadiums' }),
    payload.count({ collection: 'referees' }),
    payload.count({ collection: 'coaches' }),
    payload.count({ collection: 'matches', where: { status: { equals: 'finished' } } }),
  ])
  const docs = articles.docs as any[]
  const [lead, ...rest] = docs
  const hub: { key: string; blurb: string; n: number; unit: string }[] = [
    {
      key: 'teams',
      blurb: 'By county, performance, national teams, players, gate collection and jerseys',
      n: teams.totalDocs,
      unit: 'teams',
    },
    {
      key: 'stadiums',
      blurb:
        'Usage, fill against capacity, ownership, school grounds, ticket offers and venue spend',
      n: stadiums.totalDocs,
      unit: 'grounds',
    },
    {
      key: 'referees',
      blurb: 'Matches, cards, busiest referees and appointments',
      n: referees.totalDocs,
      unit: 'referees',
    },
    {
      key: 'coaches',
      blurb: 'Licences, tenure, retention and records by tenure',
      n: coaches.totalDocs,
      unit: 'coaches',
    },
  ]

  return (
    <div className="py-8">
      <p className="kicker">Sports</p>
      <h1 className="headline mb-4 border-b border-ink pb-4 text-5xl md:text-6xl">The Analyst</h1>

      {lead ? (
        <section className="mb-8">
          <h2 className="kicker mb-2 inline-block bg-ink px-2 py-1 text-white">Lead story</h2>
          <ArticleCard article={lead} />
        </section>
      ) : (
        <p className="kicker mb-8 text-neutral-500">
          No Analyst stories yet. Publish an article in the The Analyst category.
        </p>
      )}

      {rest.length > 0 && (
        <section className="mb-8">
          <h2 className="kicker mb-3 border-b border-ink pb-1">Latest analysis</h2>
          <div className="grid gap-x-8 md:grid-cols-2">
            {rest.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            {articles.hasPrevPage && (
              <Link
                href={`/sports/the-analyst?page=${page - 1}`}
                className="kicker border border-ink px-3 py-2"
              >
                Newer
              </Link>
            )}
            {articles.hasNextPage && (
              <Link
                href={`/sports/the-analyst?page=${page + 1}`}
                className="kicker border border-ink px-3 py-2"
              >
                Older
              </Link>
            )}
          </div>
        </section>
      )}

      <section className="mb-8">
        <h2 className="kicker mb-3 border-b border-ink pb-1">The numbers</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {hub.map((h) => {
            const g = ANALYST.find((x) => x.key === h.key)!
            return (
              <div key={h.key} className="rounded-md border p-4" style={card}>
                <Link href={g.href} className="headline text-2xl hover:text-accent">
                  {g.label}
                </Link>
                <p className="mt-1 font-mono text-3xl font-bold tabular-nums">
                  {h.n.toLocaleString('en-US')}{' '}
                  <span className="text-xs font-normal text-neutral-500">{h.unit}</span>
                </p>
                <p className="mb-2 mt-1 text-xs text-neutral-500">{h.blurb}</p>
                <ul className="text-sm">
                  {g.children.slice(0, 4).map((c) => (
                    <li key={c.href}>
                      <Link href={c.href} className="hover:text-accent hover:underline">
                        {c.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <p className="kicker mt-3 text-neutral-500">
          {matches.totalDocs.toLocaleString('en-US')} finished matches on record.
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <LeagueTop5 pattern={KPL} label="Kenya Premier League" />
        <LeagueTop5 pattern={WPL} label="Women Premier League" />
      </section>
    </div>
  )
}
