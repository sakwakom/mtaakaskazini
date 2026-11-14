/**
 * sports/ticket-platforms/teams/page.tsx
 * Ticket platforms, BY TEAM: which teams use the most platforms and switch most, how many
 * platforms teams use, each team's most and least used platform, how loyal teams are to their
 * favourite platform, the most common switches (A to B), and, for a chosen team, how often it used
 * each platform and the platform used in each home match, oldest first, with its gameweek. A switch
 * is two consecutive home matches of one team on different platforms; neutral matches are not
 * credited to a team. See lib/ticketPlatformStats.ts for the exact rules.
 */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { PlatformShell } from '@/components/PlatformShell'
import { pageMeta } from '@/lib/seo'
import { loadPlatformData } from '@/lib/ticketPlatformData'
import { plural, qs, teamStats, teamTimeline } from '@/lib/ticketPlatformStats'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Ticket platforms by team',
  description:
    'Which ticket platform each team uses most and least, which teams switch most, and how loyal teams are.',
  path: '/sports/ticket-platforms/teams',
})

const PATH = '/sports/ticket-platforms/teams'
const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'
const LIMIT = 200

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const data = await loadPlatformData(sp)
  const { rows, filters } = data
  const { teams, switches } = teamStats(rows)
  const wanted = (Array.isArray(sp.team) ? sp.team[0] : sp.team) ?? ''
  const chosen = teams.find((t) => t.key === wanted)
  const timeline = chosen ? teamTimeline(rows, chosen.key) : []

  const mostPlatforms = [...teams].sort(
    (a, b) =>
      b.platformsUsed - a.platformsUsed || b.matches - a.matches || a.name.localeCompare(b.name),
  )
  const mostSwitches = [...teams].sort(
    (a, b) => b.switches - a.switches || b.matches - a.matches || a.name.localeCompare(b.name),
  )
  const loyal = [...teams]
    .filter((t) => t.matches >= 3)
    .sort((a, b) => b.loyalty - a.loyalty || b.matches - a.matches || a.name.localeCompare(b.name))
  const spread = new Map<number, number>()
  for (const t of teams) spread.set(t.platformsUsed, (spread.get(t.platformsUsed) ?? 0) + 1)
  const spreadRows = [...spread.entries()].sort((a, b) => a[0] - b[0])
  const onlyOne = teams.filter((t) => t.onlyOne).length

  const teamSelect = (
    <select name="team" defaultValue={chosen?.key ?? ''} className={sel} aria-label="Team">
      <option value="">Team: pick one to see its history</option>
      {teams.map((t) => (
        <option key={t.key} value={t.key}>
          {t.name}
        </option>
      ))}
    </select>
  )

  return (
    <PlatformShell
      path={PATH}
      title="Ticket platforms by team"
      intro="Which platform each team uses most and least across its home matches, which teams change platform often, and how loyal teams are."
      filters={filters}
      seasons={data.seasons}
      organisers={data.organisers}
      comps={data.comps}
      extra={teamSelect}
      summary={[
        { label: 'Teams with a platform', value: teams.length },
        { label: 'Teams on one platform only', value: onlyOne },
        { label: 'Teams that switched', value: teams.filter((t) => t.switches > 0).length },
        { label: 'Switches in total', value: teams.reduce((n, t) => n + t.switches, 0) },
      ]}
    >
      {teams.length === 0 ? (
        <p className="kicker">
          No team in view has a home match with a ticket platform recorded yet.
        </p>
      ) : (
        <>
          <ChartGrid cols={3}>
            <ChartCard
              id="most-platforms"
              title="Teams using the most platforms"
              what="How many different ticket platforms each team has used for its home matches."
              how="A longer bar means a team spreads its sales across more platforms. A bar of 1 means it uses one platform only."
              quick={
                mostPlatforms[0]
                  ? `${mostPlatforms[0].name} has used the most platforms: ${mostPlatforms[0].platformsUsed} across ${plural(mostPlatforms[0].matches, 'home match', 'home matches')}.`
                  : undefined
              }
              rows={mostPlatforms.map((t) => ({
                label: t.name,
                value: t.platformsUsed,
                note: `${plural(t.matches, 'home match', 'home matches')} · most used ${t.top}`,
                hot: t.platformsUsed === mostPlatforms[0].platformsUsed && t.platformsUsed > 1,
              }))}
            />

            <ChartCard
              id="switches"
              title="Teams that switch platform most often"
              what="How many times each team changed ticket platform from one home match to the next."
              how="Each bar counts a switch: two home matches in a row on different platforms. A short bar means a team keeps the same platform."
              quick={
                mostSwitches[0] && mostSwitches[0].switches > 0
                  ? `${mostSwitches[0].name} switched most: ${plural(mostSwitches[0].switches, 'time', 'times')} in ${plural(mostSwitches[0].matches, 'home match', 'home matches')}.`
                  : 'No team has switched platform yet.'
              }
              rows={mostSwitches
                .filter((t) => t.switches > 0)
                .map((t) => ({
                  label: t.name,
                  value: t.switches,
                  note: `${plural(t.matches, 'home match', 'home matches')} · ${t.platformsUsed} platforms`,
                }))}
              empty="No team has switched platform yet."
            />

            <ChartCard
              id="spread"
              title="How many platforms do teams use?"
              what="The number of teams that used exactly 1, 2, 3 or more platforms."
              how="A long bar on '1 platform' means most teams stay with one platform."
              quick={`${plural(onlyOne, 'team uses', 'teams use')} only one platform, out of ${teams.length}.`}
              rows={spreadRows.map(([n, c]) => ({
                label: `${n} platform${n === 1 ? '' : 's'}`,
                value: c,
                hot: n === 1,
              }))}
            />

            <ChartCard
              id="loyalty"
              title="How loyal teams are to their favourite platform"
              what="The share of a team's home matches that used its most used platform. Teams with fewer than 3 matches are left out."
              how="A bar near 100% means the team nearly always uses the same platform. A short bar means it moves around."
              quick={
                loyal.length
                  ? `${loyal[0].name} is the most loyal: ${loyal[0].loyalty}% of its home matches on ${loyal[0].top}.`
                  : undefined
              }
              rows={loyal.map((t) => ({
                label: t.name,
                value: t.loyalty,
                note: `${t.top} · ${plural(t.matches, 'home match', 'home matches')}`,
                hot: t.loyalty === 100,
              }))}
              unit="%"
              empty="No team has 3 home matches with a platform yet."
            />

            <ChartCard
              id="pairs"
              title="Most common platform switches"
              what="Which change of platform happens most often, from one platform to another."
              how="Each bar is a change from the first platform to the second, between two home matches of the same team."
              quick={
                switches[0]
                  ? `The most common switch is from ${switches[0].from} to ${switches[0].to}, ${plural(switches[0].n, 'time', 'times')}.`
                  : 'No switches yet.'
              }
              rows={switches.map((s) => ({ label: `${s.from} to ${s.to}`, value: s.n }))}
              empty="No switches yet."
            />
          </ChartGrid>

          <section id="table" className="mb-10 border-t-4 border-ink pt-4">
            <h2 className="headline mb-2 text-2xl md:text-3xl">
              Most and least used platform, per team
            </h2>
            <p className="mb-1 text-sm text-neutral-700">
              <strong>What this shows:</strong> for every team, the platform it used most and least
              across its home matches, with the number of matches.
            </p>
            <p className="mb-4 text-sm text-neutral-700">
              <strong>How to read it:</strong> a team on one platform shows it as both most and
              least used. Tied platforms are listed together. Click a team to see its history below.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Team</th>
                    <th className="py-2 pr-3">County</th>
                    <th className={th}>Home matches</th>
                    <th className="py-2 pr-3">Most used</th>
                    <th className="py-2 pr-3">Least used</th>
                    <th className={th}>Platforms</th>
                    <th className={th}>Switches</th>
                    <th className="py-2 pr-3">All platforms used</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.slice(0, LIMIT).map((t) => (
                    <tr key={t.key} className="border-b border-rule align-top">
                      <td className="py-2 pr-3 font-bold">
                        <Link
                          href={`${qs(PATH, filters, { team: t.key })}#history`}
                          className="underline"
                        >
                          {t.name}
                        </Link>
                      </td>
                      <td className="py-2 pr-3">{t.county}</td>
                      <td className={td}>{t.matches}</td>
                      <td className="py-2 pr-3">
                        {t.top} ({t.topN})
                      </td>
                      <td className="py-2 pr-3">
                        {t.onlyOne ? 'Only one platform' : `${t.least} (${t.leastN})`}
                      </td>
                      <td className={td}>{t.platformsUsed}</td>
                      <td className={td}>{t.switches}</td>
                      <td className="py-2 pr-3">
                        {t.used.map((u) => `${u.name} ${u.n}`).join(', ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {teams.length > LIMIT && (
                <p className="kicker mt-2 text-neutral-500">
                  Showing {LIMIT} of {teams.length}.
                </p>
              )}
            </div>
          </section>

          {chosen && (
            <>
              <ChartCard
                id="history"
                title={`${chosen.name}: platforms used`}
                what={`How often ${chosen.name} used each platform for its home matches.`}
                how="Each bar is a platform. The dark bar is the most used."
                quick={`${chosen.name} used ${chosen.platformsUsed} platform${chosen.platformsUsed === 1 ? '' : 's'}, most often ${chosen.top}${chosen.onlyOne ? ' (its only one)' : `, least often ${chosen.least}`}.`}
                rows={chosen.used.map((u) => ({
                  label: u.name,
                  value: u.n,
                  hot: u.n === chosen.topN,
                }))}
              />

              <section id="timeline" className="mb-10 border-t-4 border-ink pt-4">
                <h2 className="headline mb-2 text-2xl md:text-3xl">
                  {chosen.name}: platform in each home match
                </h2>
                <p className="mb-1 text-sm text-neutral-700">
                  <strong>What this shows:</strong> the platform used in each of its home matches,
                  oldest first, with the gameweek or round.
                </p>
                <p className="mb-4 text-sm text-neutral-700">
                  <strong>How to read it:</strong> a row in bold is a switch: the platform differs
                  from the match before it. Look down the column to see when and how often it
                  changed.
                </p>
                <p className="mb-4 border-l-4 border-[#0a7cff] pl-3 font-bold">
                  <span className="kicker mr-2 font-normal text-neutral-500">Quick read</span>
                  {chosen.switches === 0
                    ? `${chosen.name} used the same platform in all its home matches.`
                    : `${chosen.name} switched platform ${plural(chosen.switches, 'time', 'times')} in ${plural(chosen.matches, 'home match', 'home matches')}.`}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Round or gameweek</th>
                        <th className="py-2 pr-3">Opponent</th>
                        <th className="py-2 pr-3">Platform</th>
                        <th className="py-2 pr-3">Played</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timeline.map((m, i) => {
                        const changed = i > 0 && timeline[i - 1].platform !== m.platform
                        return (
                          <tr
                            key={m.matchId}
                            className={`border-b border-rule ${changed ? 'font-bold' : ''}`}
                          >
                            <td className="whitespace-nowrap py-2 pr-3">{m.date}</td>
                            <td className="py-2 pr-3">{m.round || '-'}</td>
                            <td className="py-2 pr-3">{m.away || '-'}</td>
                            <td className="py-2 pr-3">
                              {m.platform}
                              {changed ? ' (switch)' : ''}
                            </td>
                            <td className="py-2 pr-3">{m.played ? 'Yes' : 'Upcoming'}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </PlatformShell>
  )
}
