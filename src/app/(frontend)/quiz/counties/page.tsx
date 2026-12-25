/**
 * quiz/counties/page.tsx
 * Public-facing Kenya County Leaderboard (overall & by quiz category) plus an opt-in
 * County Groups Leaderboard tab.
 *
 * Privacy guarantee:
 *  - Shows ONLY rolled-up county totals (and groups whose owner explicitly opted in).
 *  - NEVER exposes individual player profiles, usernames, phone numbers, or emails.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/articles'
import { COUNTY_OPTIONS } from '@/lib/counties'
import { RANK_VIEWS, resolveView } from '@/lib/quizCore'
import { countyGroupRankings, countyRankings } from '@/lib/quizRank'
import { pageMeta } from '@/lib/seo'
import { QuizNav } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Kenya County Quiz Leaderboard',
  description:
    'Aggregate county-by-county quiz standings across Kenya — overall, by category, and for opted-in quiz groups.',
  path: '/quiz/counties',
})

export default async function CountiesLeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; cat?: string; tab?: string; county?: string }>
}) {
  const sp = await searchParams
  const view = resolveView(sp.view || 'overall')
  const tab = sp.tab === 'groups' ? 'groups' : 'counties'
  const categoryId = sp.cat ? Number(sp.cat) || null : null
  const countyFilter = sp.county || null

  const payload = await getPayloadClient()
  const [catsRes, countyRows, groupRows] = await Promise.all([
    payload.find({
      collection: 'categories',
      sort: 'title',
      limit: 50,
      depth: 0,
      overrideAccess: true,
    }),
    tab === 'counties'
      ? countyRankings(view.period, view.key, categoryId)
      : Promise.resolve([]),
    tab === 'groups'
      ? countyGroupRankings(view.period, view.key, countyFilter)
      : Promise.resolve([]),
  ])

  const categories = (catsRes.docs ?? []) as any[]

  const makeUrl = (overrides: Record<string, string | null | undefined>) => {
    const params = new URLSearchParams()
    const nextTab = overrides.tab !== undefined ? overrides.tab : tab
    const nextView = overrides.view !== undefined ? overrides.view : view.id
    const nextCat = overrides.cat !== undefined ? overrides.cat : sp.cat
    const nextCounty = overrides.county !== undefined ? overrides.county : countyFilter
    if (nextTab && nextTab !== 'counties') params.set('tab', nextTab)
    if (nextView && nextView !== 'overall') params.set('view', nextView)
    if (nextTab === 'counties' && nextCat) params.set('cat', nextCat)
    if (nextTab === 'groups' && nextCounty) params.set('county', nextCounty)
    const qs = params.toString()
    return qs ? `/quiz/counties?${qs}` : '/quiz/counties'
  }

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">Kenya Quiz Arena</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        County Leaderboard
      </h1>
      <QuizNav />

      <p className="mb-4 text-sm text-neutral-700">
        Aggregate standings across Kenya&apos;s 47 counties based on players who confirmed their
        county. Individual player profiles are never shown here. Groups can opt in from their group
        page to appear under <strong>Opted-in Groups</strong>.
      </p>

      <div className="mb-4 flex flex-wrap gap-2 border-b border-rule pb-3">
        <Link
          href={makeUrl({ tab: 'counties', county: null })}
          className={`kicker border px-3 py-1.5 ${
            tab === 'counties' ? 'border-ink bg-ink text-white' : 'border-ink hover:bg-neutral-100'
          }`}
        >
          Counties (aggregate)
        </Link>
        <Link
          href={makeUrl({ tab: 'groups', cat: null })}
          className={`kicker border px-3 py-1.5 ${
            tab === 'groups' ? 'border-ink bg-ink text-white' : 'border-ink hover:bg-neutral-100'
          }`}
        >
          Opted-in Groups
        </Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {RANK_VIEWS.map((v) => (
          <Link
            key={v.id}
            href={makeUrl({ view: v.id })}
            className={`kicker border px-2.5 py-1 text-xs ${
              view.id === v.id ? 'border-accent bg-accent text-white' : 'border-rule hover:border-ink'
            }`}
          >
            {v.label}
          </Link>
        ))}
      </div>

      {tab === 'counties' ? (
        <>
          {categories.length > 0 && (
            <div className="mb-6 flex flex-wrap gap-2">
              <Link
                href={makeUrl({ cat: null })}
                className={`kicker border px-2.5 py-1 text-xs ${
                  !categoryId ? 'border-ink bg-ink text-white' : 'border-rule hover:border-ink'
                }`}
              >
                All categories
              </Link>
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={makeUrl({ cat: String(c.id) })}
                  className={`kicker border px-2.5 py-1 text-xs ${
                    categoryId === Number(c.id)
                      ? 'border-ink bg-ink text-white'
                      : 'border-rule hover:border-ink'
                  }`}
                >
                  {c.title}
                </Link>
              ))}
            </div>
          )}

          {countyRows.length === 0 ? (
            <div className="border border-rule bg-neutral-50 p-6">
              <p className="font-medium">No confirmed county scores yet for this period.</p>
              <p className="mt-1 text-sm text-neutral-600">
                Confirm your county on your{' '}
                <Link href="/quiz/profile" className="underline">
                  quiz profile
                </Link>{' '}
                to put your county on the board.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="kicker border-b border-ink text-left">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">County</th>
                    <th className="py-2 pr-3 text-right">Total Score</th>
                    <th className="py-2 pr-3 text-right">Avg / Play</th>
                    <th className="py-2 pr-3 text-right">Plays</th>
                    <th className="py-2 text-right">Players</th>
                  </tr>
                </thead>
                <tbody>
                  {countyRows.map((row, idx) => (
                    <tr key={row.county} className="border-b border-rule">
                      <td className="py-2 pr-3 tabular-nums">{idx + 1}</td>
                      <td className="py-2 pr-3 font-bold">{row.county}</td>
                      <td className="py-2 pr-3 text-right font-bold tabular-nums">
                        {row.totalScore.toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{row.avgScore}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{row.plays}</td>
                      <td className="py-2 text-right tabular-nums text-neutral-600">
                        {row.playerCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <>
          <form method="GET" action="/quiz/counties" className="mb-6 flex flex-wrap gap-2">
            <input type="hidden" name="tab" value="groups" />
            <input type="hidden" name="view" value={view.id} />
            <select
              name="county"
              defaultValue={countyFilter || ''}
              className="border border-ink p-2 text-sm"
            >
              <option value="">All counties</option>
              {COUNTY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Filter</button>
          </form>

          {groupRows.length === 0 ? (
            <div className="border border-rule bg-neutral-50 p-6">
              <p className="font-medium">No opted-in county groups yet.</p>
              <p className="mt-1 text-sm text-neutral-600">
                Group owners can enable the County Leaderboard toggle from{' '}
                <Link href="/quiz/groups" className="underline">
                  My groups
                </Link>
                .
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="kicker border-b border-ink text-left">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Group</th>
                    <th className="py-2 pr-3">County</th>
                    <th className="py-2 pr-3 text-right">Total Score</th>
                    <th className="py-2 pr-3 text-right">Avg / Play</th>
                    <th className="py-2 text-right">Members</th>
                  </tr>
                </thead>
                <tbody>
                  {groupRows.map((g, idx) => (
                    <tr key={g.groupId} className="border-b border-rule">
                      <td className="py-2 pr-3 tabular-nums">{idx + 1}</td>
                      <td className="py-2 pr-3 font-bold">{g.name}</td>
                      <td className="py-2 pr-3 text-neutral-600">{g.county}</td>
                      <td className="py-2 pr-3 text-right font-bold tabular-nums">
                        {g.totalScore.toLocaleString()}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums">{g.avgScore}</td>
                      <td className="py-2 text-right tabular-nums text-neutral-600">
                        {g.memberCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <div className="mt-8">
        <ShareBar
          path="/quiz/counties"
          title="Kenya County Quiz Leaderboard on Kaskazini Intel"
        />
      </div>
    </div>
  )
}
