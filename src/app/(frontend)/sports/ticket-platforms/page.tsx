/**
 * sports/ticket-platforms/page.tsx
 * Ticket platforms, OVERVIEW: which platform is used most, how many matches, teams and competitions
 * each covers, its share of matches, how tickets are sold overall (data coverage), and Buy ticket
 * clicks. Every chart has its own card with what it shows, how to read it and a one-line quick
 * read. The filters (season, organiser, competition, men's or women's, played or all) are shared
 * by all the ticket platform pages. See lib/ticketPlatformStats.ts for the exact rules.
 */
import { ChartCard } from '@/components/ChartCard'
import { PlatformShell } from '@/components/PlatformShell'
import { loadPlatformData } from '@/lib/ticketPlatformData'
import { coverage, plural, platformStats } from '@/lib/ticketPlatformStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Ticket platforms',
  description:
    'Which ticket platforms are used most for matches, how many teams and competitions use each, and how tickets are sold.',
  path: '/sports/ticket-platforms',
})

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const data = await loadPlatformData(await searchParams)
  const { rows, filters } = data
  const stats = platformStats(rows)
  const cov = coverage(rows)
  const withPlatform = stats.reduce((n, s) => n + s.matches, 0)
  const top = stats[0]
  const topTied = top ? stats.filter((s) => s.matches === top.matches) : []
  const teamLead = [...stats].sort((a, b) => b.teams - a.teams || a.name.localeCompare(b.name))[0]
  const compLead = [...stats].sort(
    (a, b) => b.competitions - a.competitions || a.name.localeCompare(b.name),
  )[0]
  const clickLead = [...stats].sort(
    (a, b) => b.clicks - a.clicks || a.name.localeCompare(b.name),
  )[0]
  const coverageNote =
    cov.find((c) => c.kind === 'none')!.n + cov.find((c) => c.kind === 'online-no-platform')!.n

  return (
    <PlatformShell
      path="/sports/ticket-platforms"
      title="Ticket platforms"
      intro="Which online ticket platforms clubs use for their matches, how often, and how many teams and competitions each one covers."
      filters={filters}
      seasons={data.seasons}
      organisers={data.organisers}
      comps={data.comps}
      summary={[
        { label: 'Matches in view', value: rows.length.toLocaleString('en-US') },
        { label: 'On a ticket platform', value: withPlatform.toLocaleString('en-US') },
        { label: 'Platforms used', value: stats.length },
        {
          label: 'Most used',
          value: top ? (topTied.length > 1 ? `${topTied.length} tied` : top.name) : '-',
        },
      ]}
    >
      {stats.length === 0 ? (
        <p className="kicker">
          No match in view has a ticket platform recorded yet. Pick the platform on a match in the
          admin (Gate and tickets tab) and it appears here.
        </p>
      ) : (
        <>
          <ChartCard
            id="most-used"
            title="Most used ticket platforms"
            what="How many matches used each platform to sell tickets."
            how="The longer the bar, the more matches. The dark bar is the leader."
            quick={
              top
                ? topTied.length > 1
                  ? `${topTied.map((s) => s.name).join(' and ')} are tied on ${plural(top.matches, 'match', 'matches')} each.`
                  : `${top.name} is the most used platform, on ${plural(top.matches, 'match', 'matches')} (${top.share}% of matches with a platform).`
                : undefined
            }
            rows={stats.map((s) => ({
              label: s.name,
              value: s.matches,
              note: `${s.share}% of matches with a platform · ${s.played} already played`,
              hot: s.matches === top.matches,
            }))}
          />

          <ChartCard
            id="share"
            title="Share of matches by platform"
            what="Each platform's share of all matches that have a ticket platform recorded."
            how="Read the number as a percentage. All shares add up to about 100%."
            quick={top ? `${top.name} covers ${top.share}% of platform matches.` : undefined}
            rows={stats.map((s) => ({
              label: s.name,
              value: s.share,
              hot: s.matches === top.matches,
            }))}
            unit="%"
          />

          <ChartCard
            id="teams"
            title="How many teams use each platform"
            what="The number of different home teams that sold tickets through each platform."
            how="A longer bar means more clubs rely on it, not just one club using it often."
            quick={
              teamLead
                ? `${teamLead.name} is used by the most teams: ${plural(teamLead.teams, 'team', 'teams')}.`
                : undefined
            }
            rows={[...stats]
              .sort((a, b) => b.teams - a.teams || a.name.localeCompare(b.name))
              .map((s) => ({
                label: s.name,
                value: s.teams,
                note: `${plural(s.matches, 'match', 'matches')} in total`,
                hot: s.teams === teamLead.teams,
              }))}
          />

          <ChartCard
            id="competitions"
            title="How many competitions use each platform"
            what="The number of different competitions where each platform was used."
            how="A longer bar means the platform is used in more leagues and cups."
            quick={
              compLead
                ? `${compLead.name} appears in the most competitions: ${compLead.competitions}.`
                : undefined
            }
            rows={[...stats]
              .sort((a, b) => b.competitions - a.competitions || a.name.localeCompare(b.name))
              .map((s) => ({
                label: s.name,
                value: s.competitions,
                hot: s.competitions === compLead.competitions,
              }))}
          />

          <ChartCard
            id="played"
            title="Played matches by platform"
            what="Of each platform's matches, how many have already been played."
            how="This leaves out upcoming fixtures, so it shows what clubs actually used."
            rows={[...stats]
              .sort((a, b) => b.played - a.played || a.name.localeCompare(b.name))
              .map((s) => ({
                label: s.name,
                value: s.played,
                note: `${s.matches - s.played} still to be played`,
              }))}
            empty="No played match has a platform yet."
          />

          <ChartCard
            id="coverage"
            title="How tickets are sold: how complete is the data?"
            what="Every match in view, by how its tickets are sold: on a platform, online with no platform recorded, at the gate only, free entry, or ticket details not entered."
            how="This tells you how much to trust the other charts. The more matches on a platform, the fuller the picture."
            quick={
              coverageNote > 0
                ? `${plural(coverageNote, 'match', 'matches')} sold online or with no ticket details have no platform recorded, so they are left out of the platform charts.`
                : 'Every match that sells tickets online has a platform recorded.'
            }
            rows={cov.map((c) => ({ label: c.label, value: c.n, hot: c.kind === 'platform' }))}
          />

          <ChartCard
            id="clicks"
            title="Buy ticket clicks by platform"
            what="How many times visitors clicked Buy ticket on a fixture that sells through each platform."
            how="Clicks count once per browser per match per 30 minutes. No personal data is stored. They cover all time, not just the filters."
            quick={
              clickLead && clickLead.clicks > 0
                ? `${clickLead.name} received the most clicks: ${plural(clickLead.clicks, 'click', 'clicks')}.`
                : 'No Buy ticket clicks have been counted yet.'
            }
            rows={[...stats]
              .sort((a, b) => b.clicks - a.clicks || a.name.localeCompare(b.name))
              .filter((s) => s.clicks > 0)
              .map((s) => ({ label: s.name, value: s.clicks, hot: s.clicks === clickLead.clicks }))}
            empty="No clicks yet."
          />

          <ChartCard
            id="clicks-per-match"
            title="Clicks per match by platform"
            what="Buy ticket clicks divided by the matches that used each platform."
            how="A longer bar means each match on that platform gets more clicks. A platform needs at least 3 matches to appear."
            rows={[...stats]
              .filter((s) => s.clicksPerMatch !== null && s.clicks > 0)
              .sort(
                (a, b) =>
                  (b.clicksPerMatch ?? 0) - (a.clicksPerMatch ?? 0) || a.name.localeCompare(b.name),
              )
              .map((s) => ({
                label: s.name,
                value: s.clicksPerMatch as number,
                note: `${s.clicks} clicks over ${s.matches} matches`,
              }))}
            empty="No platform has 3 matches with clicks yet."
          />
        </>
      )}
    </PlatformShell>
  )
}
