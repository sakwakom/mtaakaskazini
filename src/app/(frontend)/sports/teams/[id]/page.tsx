/**
 * sports/teams/[id]/page.tsx
 * The club profile: a header with squad size, league position, years in the league, national team
 * call-ups, stadium and trophy history, then seven tabs (?tab=): Overview, Fixtures, Results, Standings,
 * Squad (?season=), Player stats (?season=, ?comp=, ?stat=) and News (stories tagged with the club's
 * name). The latest three tagged stories close every other tab. Everything is read from existing data,
 * see lib/clubData.ts; only the trophy history is entered on the team in the admin.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClubHeader, Fixtures, LatestStories, News, Overview, Results, Squad, Standings, Stats, TabBar } from '@/components/club/ClubViews'
import { loadClub, loadTeamHead, type Params } from '@/lib/clubData'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const n = Number((await params).id)
  const t = Number.isInteger(n) ? await loadTeamHead(n) : null
  return pageMeta({
    title: t ? `${t.name}: fixtures, results, squad and stats` : 'Club',
    description: t ? `${t.name} on Kaskazini Intel: results, standings, squad, player stats and the latest news.` : 'Club profile',
    path: `/sports/teams/${n}`,
  })
}

export default async function ClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Params>
}) {
  const n = Number((await params).id)
  if (!Number.isInteger(n)) notFound()
  const sp = await searchParams
  const c = await loadClub(n, sp)
  if (!c) notFound()

  return (
    <div>
      <nav className="type-mono mb-[16px] flex flex-wrap gap-[8px] text-white/60" aria-label="Breadcrumb">
        <Link href="/sports" className="hover:text-accent hover:underline">Sports</Link>
        <span aria-hidden="true">/</span>
        <Link href="/sports/teams" className="hover:text-accent hover:underline">Teams</Link>
        <span aria-hidden="true">/</span>
        <span className="text-white">{c.name}</span>
      </nav>
      <ClubHeader c={c} />
      <TabBar c={c} />
      {c.tab === 'overview' && <Overview c={c} />}
      {c.tab === 'fixtures' && <Fixtures c={c} />}
      {c.tab === 'results' && <Results c={c} />}
      {c.tab === 'standings' && <Standings c={c} view={sp.view} />}
      {c.tab === 'squad' && <Squad c={c} />}
      {c.tab === 'stats' && <Stats c={c} stat={sp.stat} />}
      {c.tab === 'news' && <News c={c} />}
      {c.tab !== 'news' && <LatestStories c={c} />}
    </div>
  )
}
