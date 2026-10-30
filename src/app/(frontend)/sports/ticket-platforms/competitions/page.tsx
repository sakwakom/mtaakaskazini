/**
 * sports/ticket-platforms/competitions/page.tsx
 * Ticket platforms, BY COMPETITION: the leading platform in each competition and how dominant it
 * is, where a chosen platform ranks in every competition (ties share a rank), the chosen platform's
 * use across all competitions of each organiser (all FKF leagues together), a full table of every
 * platform in every competition, and the chosen platform's use by county of the home team and in
 * men's and women's competitions. The platform is chosen in the "Platform" filter (the most used
 * one when none is chosen). See lib/ticketPlatformStats.ts for the exact rules.
 */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { PlatformShell } from '@/components/PlatformShell'
import { loadPlatformData } from '@/lib/ticketPlatformData'
import {
  compPlatforms,
  countyFor,
  genderFor,
  organiserStats,
  platformStats,
  plural,
  qs,
} from '@/lib/ticketPlatformStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Ticket platforms by competition',
  description:
    'How each ticket platform ranks in every competition, and its use across all competitions of one organiser.',
  path: '/sports/ticket-platforms/competitions',
})

const PATH = '/sports/ticket-platforms/competitions'
const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const data = await loadPlatformData(sp)
  const { rows, filters } = data
  const stats = platformStats(rows)
  const wanted = Array.isArray(sp.platform) ? sp.platform[0] : sp.platform
  const chosen = stats.find((s) => String(s.id) === wanted) ?? stats[0]
  const comps = compPlatforms(rows)
  const orgs = chosen ? organiserStats(rows, chosen.id) : []
  const counties = chosen ? countyFor(rows, chosen.id) : []
  const genders = chosen ? genderFor(rows, chosen.id) : []

  // where the chosen platform ranks in each competition
  const ranked = chosen
    ? comps
        .map((c) => ({ c, p: c.platforms.find((x) => x.id === chosen.id) }))
        .filter((x) => x.p)
        .map((x) => ({
          name: x.c.competition,
          rank: x.p!.rank,
          of: x.c.platforms.length,
          matches: x.p!.matches,
          share: x.p!.share,
          total: x.c.total,
        }))
        .sort((a, b) => a.rank - b.rank || b.share - a.share || a.name.localeCompare(b.name))
    : []
  const leads = chosen ? ranked.filter((r) => r.rank === 1).length : 0
  const leaderCounts = new Map<string, number>()
  for (const c of comps)
    for (const n of c.leader.split(' / ')) leaderCounts.set(n, (leaderCounts.get(n) ?? 0) + 1)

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
      title="Ticket platforms by competition"
      intro="How each platform ranks inside every competition, and how much of a whole organiser's matches (all FKF leagues, for example) it covers."
      filters={filters}
      seasons={data.seasons}
      organisers={data.organisers}
      comps={data.comps}
      extra={platformSelect}
      summary={[
        { label: 'Competitions with a platform', value: comps.length },
        { label: 'Platform chosen', value: chosen ? chosen.name : '-' },
        { label: 'Competitions it leads', value: chosen ? leads : '-' },
        { label: 'Competitions it is in', value: chosen ? ranked.length : '-' },
      ]}
    >
      {comps.length === 0 ? (
        <p className="kicker">No match in view has a ticket platform recorded yet.</p>
      ) : (
        <>
          <ChartCard
            id="leaders"
            title="Which platform leads in each competition"
            what="For each competition, the platform that sold tickets for the most matches, and its share of that competition's platform matches."
            how="Each bar is a competition. A short bar means a few matches; read the note for the leader and its share."
            quick={`${[...leaderCounts.entries()].sort((a, b) => b[1] - a[1])[0][0]} leads the most competitions (${[...leaderCounts.entries()].sort((a, b) => b[1] - a[1])[0][1]} of ${comps.length}).`}
            rows={comps.map((c) => ({
              label: c.competition,
              value: c.leaderMatches,
              note: `${c.leader}${c.tied ? ' (tied)' : ''} · ${c.leaderShare}% of ${plural(c.total, 'match', 'matches')}`,
            }))}
          />

          <ChartCard
            id="dominance"
            title="How dominant is the leader in each competition"
            what="The leading platform's share of a competition's platform matches."
            how="A bar near 100% means almost every match uses the same platform. A short bar means the competition is split between several."
            quick={`${[...comps].sort((a, b) => b.leaderShare - a.leaderShare)[0].competition} is the most concentrated: ${[...comps].sort((a, b) => b.leaderShare - a.leaderShare)[0].leaderShare}% on ${[...comps].sort((a, b) => b.leaderShare - a.leaderShare)[0].leader}.`}
            rows={[...comps]
              .sort(
                (a, b) =>
                  b.leaderShare - a.leaderShare || a.competition.localeCompare(b.competition),
              )
              .map((c) => ({
                label: c.competition,
                value: c.leaderShare,
                note: `${c.leader}`,
                hot: c.leaderShare >= 80,
              }))}
            unit="%"
          />

          {chosen && (
            <>
              <ChartCard
                id="rank"
                title={`Where ${chosen.name} ranks in each competition`}
                what={`In every competition where ${chosen.name} was used, its rank against the other platforms (1 is the most used), and its matches there.`}
                how="Ranks run 1, 2, 3... Two platforms with the same number of matches share a rank. The bar shows its matches; the note gives its rank and share."
                quick={
                  ranked.length
                    ? `${chosen.name} ranks first in ${leads} of ${ranked.length} competitions where it is used.`
                    : undefined
                }
                rows={ranked.map((r) => ({
                  label: r.name,
                  value: r.matches,
                  note: `Rank ${r.rank} of ${r.of} · ${r.share}% of ${plural(r.total, 'match', 'matches')}`,
                  hot: r.rank === 1,
                }))}
              />

              <ChartCard
                id="organiser"
                title={`${chosen.name} across all competitions of one organiser`}
                what={`How many matches ${chosen.name} covers in total across each organiser's competitions (all FKF leagues together, for example), out of that organiser's platform matches.`}
                how="Each bar is an organiser. The note shows its share. Competitions with no organiser set are grouped as Organiser not set. Set the organiser on each competition in the admin."
                quick={
                  orgs[0] && orgs[0].chosen > 0
                    ? `${chosen.name} is used most under ${orgs[0].organiser}: ${plural(orgs[0].chosen, 'match', 'matches')}, ${orgs[0].share}% of its platform matches.`
                    : undefined
                }
                rows={orgs
                  .filter((o) => o.chosen > 0)
                  .map((o) => ({
                    label: o.organiser,
                    value: o.chosen,
                    note: `${o.share}% of ${plural(o.total, 'platform match', 'platform matches')} · ${plural(o.competitions, 'competition', 'competitions')}`,
                  }))}
              />

              <ChartCard
                id="county"
                title={`${chosen.name} by county of the home team`}
                what={`Where the home teams that used ${chosen.name} are based.`}
                how="Each bar is a county. Neutral-venue matches are left out, and teams with no county set are grouped together."
                quick={
                  counties[0]
                    ? `${counties[0].county} has the most: ${plural(counties[0].n, 'match', 'matches')}.`
                    : undefined
                }
                rows={counties.map((c) => ({ label: c.county, value: c.n }))}
              />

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
            </>
          )}

          <section className="mb-10 border-t-4 border-ink pt-4">
            <h2 className="headline mb-2 text-2xl md:text-3xl">
              Every platform in every competition
            </h2>
            <p className="mb-1 text-sm text-neutral-700">
              <strong>What this shows:</strong> a table of each competition with every platform used
              in it, its matches, its share and its rank.
            </p>
            <p className="mb-4 text-sm text-neutral-700">
              <strong>How to read it:</strong> look along a row for a competition. Rank 1 is the
              most used platform there. Click a platform name to see its ranking in every
              competition.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Competition</th>
                    <th className="py-2 pr-3">Organiser</th>
                    <th className={th}>Platform matches</th>
                    <th className="py-2 pr-3">Platforms, with rank, matches and share</th>
                  </tr>
                </thead>
                <tbody>
                  {comps.map((c) => (
                    <tr key={c.compKey} className="border-b border-rule align-top">
                      <td className="py-2 pr-3 font-bold">{c.competition}</td>
                      <td className="py-2 pr-3">{c.organiser || '-'}</td>
                      <td className={td}>{c.total}</td>
                      <td className="py-2 pr-3">
                        {c.platforms.map((p, i) => (
                          <span key={p.id}>
                            {i > 0 && ' · '}
                            <Link
                              href={qs(PATH, filters, { platform: String(p.id) })}
                              className="underline"
                            >
                              {p.name}
                            </Link>{' '}
                            #{p.rank}: {p.matches} ({p.share}%)
                          </span>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </PlatformShell>
  )
}
