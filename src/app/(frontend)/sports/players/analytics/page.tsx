/**
 * sports/players/analytics/page.tsx
 */
import { getPayloadClient } from '@/lib/articles'
import { pageMeta } from '@/lib/seo'
import { SubTabs } from '@/components/SubTabs'
import { ChartCard } from '@/components/ChartCard'
import { Scatter } from '@/components/Scatter'
import { StackedBars } from '@/components/StackedBars'
import { LineChart } from '@/components/LineChart'
import { GanttChart } from '@/components/GanttChart'
import { DivergingBar } from '@/components/DivergingBar'
import {
  calculateClutch,
  calculateIronMan,
  calculatePPGImpact,
  calculateSuperSubs,
  calculateCardTimeline,
  calculateDiscipline,
  calculateInjuries,
  calculateGKProfile,
} from '@/lib/playerAnalytics'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Player Analytics',
  description: 'Advanced deep-dive statistics for goals, minutes, impact, and injuries.',
  path: '/sports/players/analytics',
})

const PLAYER_TABS: [string, string, string][] = [
  ['overview', 'Overview', '/sports/players'],
  ['lineups', 'Line-up trends', '/sports/players/lineups'],
  ['minutes', 'Minutes and subs', '/sports/players/minutes'],
  ['positions', 'By position', '/sports/players/positions'],
  ['analytics', 'Deep Analytics', '/sports/players/analytics'],
]

export default async function AnalyticsPage() {
  const payload = await getPayloadClient()
  const [matchesRes, lineupsRes, playersRes] = await Promise.all([
    payload.find({
      collection: 'matches',
      where: { status: { equals: 'finished' } },
      limit: 5000,
      depth: 1,
    }),
    payload.find({ collection: 'lineups', limit: 10000, depth: 2 }),
    payload.find({ collection: 'squad-players', limit: 5000, depth: 1 }),
  ])

  const matches = matchesRes.docs
  const lineups = lineupsRes.docs
  const players = playersRes.docs

  const clutch = calculateClutch(matches, lineups)
  const ironMan = calculateIronMan(players, lineups)
  const ppgImpact = calculatePPGImpact(matches, lineups)
  const superSubs = calculateSuperSubs(matches)
  const cardTimeline = calculateCardTimeline(matches)
  const discipline = calculateDiscipline(players, lineups, matches)
  const injuries = calculateInjuries(players)
  const gkProfile = calculateGKProfile(matches, lineups)

  return (
    <div className="py-8 max-w-[1400px] mx-auto px-4 md:px-8">
      <h1 className="headline mb-3 border-b border-rule pb-4 text-5xl md:text-6xl text-text">
        Player Analytics
      </h1>
      <SubTabs tabs={PLAYER_TABS} current="analytics" label="Player pages" />

      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        <ChartCard
          id="ppg-impact"
          title="Points Per Game: With vs Without"
          what="How much better or worse a team performs when this player starts."
          how="Green means the team gets more points when they play. Red means the team drops points. Requires 5 starts."
          kicker="Impact"
        >
          <DivergingBar rows={ppgImpact} />
        </ChartCard>

        <ChartCard
          id="iron-man"
          title="The Iron Man Profile"
          what="Total minutes played vs the player's age."
          how="Look for older players with high minutes (veterans) or teenagers logging heavy minutes."
          kicker="Minutes vs Age"
        >
          <Scatter
            name="Minutes vs Age"
            xLabel="Age"
            yLabel="Minutes Played"
            quads={['Young/Backup', 'Old/Starter', 'Young/Starter', 'Old/Backup']}
            points={ironMan.map((p) => ({
              label: p.name,
              x: p.age,
              y: p.minutes,
              note: `${p.minutes} mins`,
            }))}
          />
        </ChartCard>

        <ChartCard
          id="clutch"
          title="The Clutch Scorer"
          what="When do these players score? Are they stat-padding or winning games?"
          how="Goals are split by the match state when they scored. High 'Losing' or 'Drawing' bars are match-winners."
          kicker="Goal Context"
        >
          <StackedBars
            rows={clutch.map((c) => ({
              team: c.name,
              w: c.winning,
              d: c.drawing,
              l: c.losing,
              n: c.winning + c.drawing + c.losing,
            }))}
          />
        </ChartCard>

        <ChartCard
          id="super-subs"
          title="Super Subs"
          what="Players who come off the bench and immediately impact the game."
          how="Ranked by goals and assists scored after being substituted on."
          kicker="Bench Impact"
        >
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-rule">
                <tr>
                  <th className="py-2">Player</th>
                  <th className="py-2 text-right">Sub Apps</th>
                  <th className="py-2 text-right">G+A</th>
                </tr>
              </thead>
              <tbody>
                {superSubs.map((s, i) => (
                  <tr key={i} className="border-b border-rule last:border-0">
                    <td className="py-2 font-bold">{s.name}</td>
                    <td className="py-2 text-right tabular-nums">{s.count}</td>
                    <td className="py-2 text-right font-bold tabular-nums text-[#0a7cff]">
                      {s.goals + s.assists}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>

        <ChartCard
          id="discipline"
          title="Discipline Efficiency"
          what="Who gets booked the most often, relative to their playing time?"
          how="Lower is worse. A player with 1000 minutes and 1 card is highly disciplined."
          kicker="Minutes vs Cards"
        >
          <Scatter
            name="Minutes vs Cards"
            xLabel="Minutes Played"
            yLabel="Cards"
            quads={['Risky', 'Reckless', 'Clean', 'Squeaky Clean']}
            points={discipline.map((p) => ({
              label: p.name,
              x: p.minutes,
              y: p.cards,
              note: `${p.cards} cards`,
            }))}
          />
        </ChartCard>

        <ChartCard
          id="cards"
          title="Yellow Card Danger Zone"
          what="Cumulative yellow cards across the season."
          how="Shows when the league gets dirtier or cleaner as the season progresses."
          kicker="Trend"
          asLine
          rows={cardTimeline.map((c) => ({
            label: c.round,
            value: c.cumulative,
            note: `Total: ${c.cumulative}`,
          }))}
        />

        <ChartCard
          id="injuries"
          title="The Injury Ward"
          what="Days missed by the most injured players."
          how="Longer bars mean the player was out of action for a significant chunk of the season."
          kicker="Availability"
        >
          <GanttChart rows={injuries} />
        </ChartCard>

        <ChartCard
          id="gk-profile"
          title="Goalkeeper Profile"
          what="Goals conceded vs Clean Sheets."
          how="Top-left are elite keepers. Bottom-right are keepers facing a barrage of shots."
          kicker="Goalkeepers"
        >
          <Scatter
            name="GK Conceded vs CS"
            xLabel="Goals Conceded"
            yLabel="Clean Sheets"
            quads={['Leaky', 'Busy', 'Elite', 'Untested']}
            points={gkProfile.map((g) => ({
              label: g.name,
              x: g.conceded,
              y: g.cleanSheets,
              note: `${g.games} games`,
            }))}
          />
        </ChartCard>
      </div>
    </div>
  )
}
