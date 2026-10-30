/**
 * sports/ticket-platforms/trends/page.tsx
 * Ticket platforms, TRENDS AND PRICES: how a chosen platform's use changes month by month (matches
 * and share of platform matches), the leading platform each month, season by season use of every
 * platform, platform use in men's and women's competitions, and the average regular ticket price,
 * attendance and gate collection of matches on each platform (each average needs at least 3
 * matches, uses played non-neutral matches for attendance and collection, and describes groups of
 * matches: it does not show that a platform caused a difference). The season chart ignores the
 * season filter so the trend shows. See lib/ticketPlatformStats.ts for the exact rules.
 */
import { ChartCard } from '@/components/ChartCard'
import { PlatformShell } from '@/components/PlatformShell'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'
import { loadPlatformData } from '@/lib/ticketPlatformData'
import {
  MIN_GROUP,
  SHOW_MONEY_BY_PLATFORM,
  genderFor,
  monthlyFor,
  monthlyLeaders,
  onPlatform,
  platformMeans,
  platformStats,
  plural,
} from '@/lib/ticketPlatformStats'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Ticket platform trends and prices',
  description:
    'How ticket platform use changes through the season, the leading platform each month, and ticket prices and attendance by platform.',
  path: '/sports/ticket-platforms/trends',
})

const PATH = '/sports/ticket-platforms/trends'
const sel = 'w-full border border-ink p-2 text-sm'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  // the season-by-season chart needs every season, so load once without the season filter
  const { season: _season, ...withoutSeason } = sp
  void _season
  const data = await loadPlatformData(sp)
  const all = data.filters.season ? await loadPlatformData(withoutSeason) : data
  const { rows, filters } = data
  const stats = platformStats(rows)
  const wanted = Array.isArray(sp.platform) ? sp.platform[0] : sp.platform
  const chosen = stats.find((s) => String(s.id) === wanted) ?? stats[0]
  const monthly = chosen ? monthlyFor(rows, chosen.id) : []
  const leaders = monthlyLeaders(rows)
  const means = platformMeans(rows)
  const genders = chosen ? genderFor(rows, chosen.id) : []

  // each platform's matches in each season (every season, so the trend shows)
  const onAll = onPlatform(all.rows)
  const seasons = [...new Set(onAll.map((r) => r.season))].sort()
  const bySeason = seasons.map((season) => {
    const inSeason = onAll.filter((r) => r.season === season)
    const per = new Map<string, number>()
    for (const r of inSeason) per.set(r.platform, (per.get(r.platform) ?? 0) + 1)
    return {
      season,
      total: inSeason.length,
      per: [...per.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    }
  })

  const withMeans = (pick: (m: (typeof means)[number]) => { n: number; avg: number | null }) =>
    means
      .filter((m) => pick(m).avg !== null)
      .sort((a, b) => (pick(b).avg ?? 0) - (pick(a).avg ?? 0) || a.name.localeCompare(b.name))
  const price = withMeans((m) => m.price)
  const att = withMeans((m) => m.attendance)
  const col = withMeans((m) => m.collection)
  const peak = [...monthly].sort((a, b) => b.n - a.n)[0]
  const firstShare = monthly[0]
  const lastShare = monthly[monthly.length - 1]

  const platformSelect = (
    <select
      name="platform"
      defaultValue={chosen ? String(chosen.id) : ''}
      className={sel}
      aria-label="Platform"
    >
      {stats.map((s) => (
        <option key={s.id} value={s.id}>
          Platform: {s.name}
        </option>
      ))}
    </select>
  )

  return (
    <PlatformShell
      path={PATH}
      title="Ticket platform trends and prices"
      intro="How platform use changes through the year, who leads each month, and what the matches on each platform look like in price, crowd and gate."
      filters={filters}
      seasons={data.seasons}
      organisers={data.organisers}
      comps={data.comps}
      extra={platformSelect}
      summary={[
        { label: 'Platform chosen', value: chosen ? chosen.name : '-' },
        { label: 'Its matches in view', value: chosen ? chosen.matches : '-' },
        { label: 'Months with matches', value: monthly.length },
        { label: 'Seasons in the data', value: seasons.length },
      ]}
    >
      {stats.length === 0 ? (
        <p className="kicker">No match in view has a ticket platform recorded yet.</p>
      ) : (
        <>
          <ChartCard
            id="monthly"
            title={`${chosen.name}: matches each month`}
            what={`How many matches used ${chosen.name} in each month.`}
            how="Each bar is a month, oldest first. A taller bar means a busier month for the platform. Upcoming matches are included unless you chose played matches only."
            quick={
              peak
                ? `${chosen.name} was busiest in ${peak.month}, with ${plural(peak.n, 'match', 'matches')}.`
                : undefined
            }
            rows={monthly.map((m) => ({
              label: m.month,
              value: m.n,
              note: `${m.total} platform matches that month`,
              hot: peak && m.n === peak.n,
            }))}
            max={36}
          />

          <ChartCard
            id="monthly-share"
            title={`${chosen.name}: share of platform matches each month`}
            what={`${chosen.name}'s share of all platform matches in each month.`}
            how="This removes the effect of busy and quiet months. A rising run of bars means the platform is gaining ground; a falling run means it is losing ground."
            quick={
              firstShare && lastShare && firstShare.month !== lastShare.month
                ? `Its share went from ${firstShare.share}% in ${firstShare.month} to ${lastShare.share}% in ${lastShare.month}.`
                : undefined
            }
            rows={monthly.map((m) => ({
              label: m.month,
              value: m.share,
              note: `${m.n} of ${m.total}`,
            }))}
            unit="%"
            max={36}
          />

          <ChartCard
            id="leaders"
            title="The leading platform each month"
            what="The platform that sold tickets for the most matches in each month."
            how="Each bar is a month and the note names the leader. If the leader changes from month to month, no platform has a hold on the market."
            quick={
              leaders.length
                ? `${[...leaders.reduce((m, l) => m.set(l.leader, (m.get(l.leader) ?? 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1])[0][0]} led the most months.`
                : undefined
            }
            rows={leaders.map((l) => ({
              label: l.month,
              value: l.n,
              note: `${l.leader}${l.tied ? ' (tied)' : ''} · of ${plural(l.total, 'platform match', 'platform matches')}`,
            }))}
            max={36}
          />

          <ChartCard
            id="by-season"
            title="Platform use season by season"
            what="How many matches each platform covered in every season in the data."
            how="Compare seasons to see whether a platform is growing. This chart ignores the season filter so the whole trend shows."
            quick={
              bySeason.length > 1
                ? `Across ${bySeason.length} seasons the leading platform was ${bySeason[bySeason.length - 1].per[0]?.[0] ?? '-'} in the latest one.`
                : 'Only one season has data so far, so there is no trend yet.'
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Season</th>
                    <th className="py-2 pr-3 text-right">Platform matches</th>
                    <th className="py-2 pr-3">Platforms, most used first</th>
                  </tr>
                </thead>
                <tbody>
                  {bySeason.map((s) => (
                    <tr key={s.season} className="border-b border-rule align-top">
                      <td className="py-2 pr-3 font-bold">{s.season}</td>
                      <td className="py-2 pr-3 text-right">{s.total}</td>
                      <td className="py-2 pr-3">
                        {s.per.map(([n, c]) => `${n} ${c}`).join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>

          <ChartCard
            id="gender"
            title={`${chosen.name} in men's and women's competitions`}
            what={`How many of ${chosen.name}'s matches were in men's, women's and mixed competitions.`}
            how="Compare the bars to see whether the platform is used more in men's or women's football."
            quick={
              genders[0]
                ? `Most of its matches are in ${genders[0].name.toLowerCase()}.`
                : undefined
            }
            rows={genders.map((g) => ({ label: g.name, value: g.n }))}
          />

          <ChartCard
            id="price"
            title="Average regular ticket price by platform"
            what="The average regular ticket price of the matches on each platform."
            how={`A longer bar means dearer regular tickets on average. A platform needs at least ${MIN_GROUP} matches with a regular price to appear. Different platforms may simply be used for different kinds of matches.`}
            quick={
              price[0]
                ? `${price[0].name} has the highest average regular price: ${kesText(price[0].price.avg as number)}.`
                : undefined
            }
            rows={price.map((m) => ({
              label: m.name,
              value: m.price.avg as number,
              note: `${plural(m.price.n, 'match', 'matches')} with a regular price`,
            }))}
            unit=" KES"
            empty={`No platform has ${MIN_GROUP} matches with a regular price yet.`}
          />

          {SHOW_MONEY_BY_PLATFORM && (
            <>
              <ChartCard
                id="attendance"
                title="Average attendance by platform"
                what="The average crowd at played home matches on each platform, where the club gave the figure."
                how={`A longer bar means bigger crowds on average. A platform needs at least ${MIN_GROUP} played home matches with attendance to appear. This compares groups of matches: it does not show that the platform changed the crowd.`}
                quick={
                  att[0]
                    ? `${att[0].name} has the biggest average crowd: ${(att[0].attendance.avg as number).toLocaleString('en-US')}.`
                    : undefined
                }
                rows={att.map((m) => ({
                  label: m.name,
                  value: m.attendance.avg as number,
                  note: `${plural(m.attendance.n, 'match', 'matches')} with attendance`,
                }))}
                empty={`No platform has ${MIN_GROUP} played home matches with attendance yet.`}
              />

              <ChartCard
                id="collection"
                title="Average gate collection by platform"
                what="The average gate collection of played home matches on each platform, where the club gave the figure."
                how={`A longer bar means more collected per match on average. A platform needs at least ${MIN_GROUP} matches with a collection to appear. This compares groups of matches: it does not show that the platform changed the gate.`}
                quick={
                  col[0]
                    ? `${col[0].name} has the highest average gate collection: ${kesText(col[0].collection.avg as number)}.`
                    : undefined
                }
                rows={col.map((m) => ({
                  label: m.name,
                  value: m.collection.avg as number,
                  note: `${plural(m.collection.n, 'match', 'matches')} with a collection`,
                }))}
                unit=" KES"
                empty={`No platform has ${MIN_GROUP} matches with a gate collection yet.`}
              />
            </>
          )}
        </>
      )}
    </PlatformShell>
  )
}
