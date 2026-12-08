'use client'

import { ChartCard } from '@/components/ChartCard'
import { StackedBars } from '@/components/StackedBars'
import { BarChart } from '@/components/BarChart'
import { Heatmap } from '@/components/Heatmap'
import { GameStateChart } from '@/components/GameStateChart'
import { LineChart } from '@/components/LineChart'
import { TeamScatter } from '@/components/TeamScatter'
import {
  firstGoal,
  scorelineList,
  topByKind,
  btts,
  dropped,
  teamGoals,
  specials,
  cumulative,
  goalMinutes,
  toTeamGoals,
  gameStateDurations,
  topTeamsByGameState,
  toConcedingGoals,
  comebacks,
  firstGoalTiming,
  matchVolatility,
  overUnder25,
  winningMargins,
  homeAwayGoals,
  lateDrama,
  cleanSheetVsFailedToScore,
} from '@/lib/scoreStats'

export function ScorelineCharts({
  matches,
  logos = {},
}: {
  matches: any[]
  logos?: Record<string, string>
}) {
  // â”€â”€ Data Processing â”€â”€
  const firstGoalData = firstGoal(matches)
  const gameStates = gameStateDurations(matches)
  const topGameStates = topTeamsByGameState(gameStates)
  const scoringData = toTeamGoals(
    matches
      .filter((m) => m.status === 'finished')
      .flatMap((m) => {
        const evs = Array.isArray(m.events) ? m.events : []
        return evs
          .filter(
            (e: any) => ['goal', 'penalty', 'own-goal'].includes(e.type) && typeof e.minute === 'number',
          )
          .map((e: any) => ({
            team: String(
              e.type === 'own-goal'
                ? e.team === 'home'
                  ? m.away
                  : m.home
                : e.team === 'home'
                  ? m.home
                  : m.away,
            ),
            minute: e.minute,
          }))
      }),
  )
  const concedingData = toConcedingGoals(matches)
  const bttsData = btts(matches, 1)
  const droppedData = dropped(matches)
  const teamGoalsData = teamGoals(matches)
  const specialsData = specials(matches)
  const cumulativeData = cumulative(matches)
  const scorelines = scorelineList(matches)
  const commonWins = topByKind(scorelines, 'W', 3)
  const commonDraws = topByKind(scorelines, 'D', 3)
  const rawGoalMins = goalMinutes(matches)

  const goalDistIntervals = [
    { label: '1-15', min: 1, max: 15, count: 0 },
    { label: '16-30', min: 16, max: 30, count: 0 },
    { label: '31-45', min: 31, max: 45, count: 0 },
    { label: '46-60', min: 46, max: 60, count: 0 },
    { label: '61-75', min: 61, max: 75, count: 0 },
    { label: '76-90+', min: 76, max: 120, count: 0 },
  ]
  rawGoalMins.forEach((m) => {
    const int = goalDistIntervals.find((i) => m >= i.min && m <= i.max)
    if (int) int.count++
  })

  const quarters = ['1-22', '23-45', '46-67', '68+']
  const getHeatmapValues = (data: any[]) => data.map((d) => d.goalsByInterval)
  const getHeatmapRows = (data: any[]) => data.map((d) => d.teamName)

  const comebackData = comebacks(matches)
  const firstGoalTimingData = firstGoalTiming(matches)
  const volatilityData = matchVolatility(matches)
  const overUnderData = overUnder25(matches)
  const marginData = winningMargins(matches)
  const homeAwayData = homeAwayGoals(matches)
  const lateDramaData = lateDrama(matches, 1)
  const scatterData = cleanSheetVsFailedToScore(matches)

  return (
    <div className="space-y-24 pb-12">
      {/* â”€â”€ SECTION 1: Match Dynamics â”€â”€ */}
      <section>
        <h2 className="type-title text-white mb-6 border-b border-dotted border-white/15 pb-2">
          Match Drama & Volatility
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-12">
          <ChartCard
            title="Comeback Kings"
            what="Points gained from losing positions."
            how="Shows resilience. Teams that trailed but won or drew."
          >
            <BarChart
              rows={comebackData.map((r) => ({
                label: r.team,
                value: r.points,
                note: `${r.times} times`,
              }))}
              unit="pts"
              max={10}
              name="Comebacks"
            />
          </ChartCard>
          <ChartCard
            title="Points dropped from winning positions"
            what="Teams that took the lead but failed to win."
            how="Points lost: 3 for a loss, 2 for a draw."
          >
            <BarChart
              rows={droppedData.map((r) => ({
                label: r.team,
                value: r.points,
                note: `${r.times} times`,
              }))}
              unit="pts"
              max={10}
              name="Points Dropped"
            />
          </ChartCard>
          <ChartCard
            title="Late Drama (85+ mins)"
            what="Goals scored in the dying minutes of matches."
            how="Highlights teams that fight to the final whistle."
          >
            <BarChart
              rows={lateDramaData.map((r) => ({ label: r.team, value: r.goals }))}
              unit="goals"
              max={10}
              name="Late Goals"
            />
          </ChartCard>
          <ChartCard
            title="Match Volatility"
            what="How often does the lead change in a match?"
            how="High lead changes = unpredictable, high-drama league."
          >
            <BarChart rows={volatilityData} unit="matches" max={6} name="Volatility" />
          </ChartCard>
        </div>
      </section>

      {/* â”€â”€ SECTION 2: Goal Timings & Heatmaps â”€â”€ */}
      <section>
        <h2 className="type-title text-white mb-6 border-b border-dotted border-white/15 pb-2">
          Goal Timings & Trends
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-12 mb-12">
          <ChartCard
            title="First Goal Timing"
            what="When is the deadlock usually broken?"
            how="Shows if the league features early blitzes or cagey first halves."
          >
            <BarChart rows={firstGoalTimingData} unit="matches" max={6} name="First Goal Timing" />
          </ChartCard>
          <ChartCard
            title="When goals are scored"
            what="The distribution of all goals across the 90 minutes."
            how="Shows which periods of the match are most dangerous."
          >
            <BarChart
              rows={goalDistIntervals.map((i) => ({ label: `${i.label} min`, value: i.count }))}
              unit="goals"
              max={6}
              name="Goal Distribution"
            />
          </ChartCard>
        </div>

        {/* Heatmaps immediately after Timing */}
        <div className="space-y-12">
          <ChartCard
            title="When teams score"
            what="The minutes in which teams score their goals, split into four quarters."
            how="Hover a cell to see the exact number of goals."
          >
            <Heatmap
              rows={getHeatmapRows(scoringData)}
              cols={quarters}
              values={getHeatmapValues(scoringData)}
              name="Scoring Heatmap"
              unit="goals"
            />
          </ChartCard>
          <ChartCard
            title="When teams concede"
            what="The minutes in which teams concede goals, split into four quarters."
            how="Hover a cell to see the exact number of goals conceded."
          >
            <Heatmap
              rows={getHeatmapRows(concedingData)}
              cols={quarters}
              values={getHeatmapValues(concedingData)}
              name="Conceding Heatmap"
              unit="goals"
            />
          </ChartCard>
        </div>
      </section>

      {/* â”€â”€ SECTION 3: Attack vs Defense â”€â”€ */}
      <section>
        <h2 className="type-title text-white mb-6 border-b border-dotted border-white/15 pb-2">
          Attack vs Defense
        </h2>
        <div className="space-y-16">
          <ChartCard
            title="Clean Sheets vs Failed to Score"
            what="Team performance matrix."
            how="Top-Left: Solid defense, struggles to score. Bottom-Right: Leaky defense, free-scoring. Hover for exact numbers."
          >
            <TeamScatter
              data={scatterData}
              logos={logos}
              xLabel="Clean Sheets"
              yLabel="Failed to Score"
            />
          </ChartCard>

          <ChartCard
            title="Goals scored vs conceded"
            what="The total number of goals each team has scored and conceded."
            how="A higher 'For' number means a more potent attack."
          >
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {teamGoalsData.map((r) => (
                <div
                  key={r.team}
                  className="border border-dotted border-white/15 p-3 flex flex-col gap-2 bg-white/5"
                >
                  <span className="truncate font-sans text-[13px] font-bold text-white">
                    {r.team}
                  </span>
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-[11px] text-[#83c68e]">{r.gf} For</span>
                    <span className="font-mono text-[11px] text-[#ef4444]">{r.ga} Ag</span>
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </section>

      {/* â”€â”€ SECTION 4: Match Outcomes â”€â”€ */}
      <section>
        <h2 className="type-title text-white mb-6 border-b border-dotted border-white/15 pb-2">
          Match Outcomes & Scorelines
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-12">
          <ChartCard
            title="Scoring first: what happens next"
            what="When a team scores first, how often it goes on to win, draw or lose."
            how="Hover a segment for the count."
          >
            <StackedBars
              rows={firstGoalData.rows.map((r) => ({
                team: r.team,
                w: r.w,
                d: r.d,
                l: r.l,
                n: r.n,
              }))}
            />
          </ChartCard>
          <ChartCard
            title="Most common scorelines"
            what="The most frequent full-time results in this competition."
            how="The top 3 winning and drawing scorelines."
          >
            <div className="grid grid-cols-2 gap-8">
              <div>
                <h4 className="type-mono text-white/40 mb-4">Winning</h4>
                <div className="space-y-4">
                  {commonWins.length > 0 ? (
                    commonWins.map((s) => (
                      <div key={s.label} className="flex flex-col gap-1">
                        <span className="type-title text-white">{s.label}</span>
                        <span className="type-mono text-[#83c68e]">{s.n} times</span>
                      </div>
                    ))
                  ) : (
                    <p className="type-mono text-white/40">No wins yet.</p>
                  )}
                </div>
              </div>
              <div>
                <h4 className="type-mono text-white/40 mb-4">Drawing</h4>
                <div className="space-y-4">
                  {commonDraws.length > 0 ? (
                    commonDraws.map((s) => (
                      <div key={s.label} className="flex flex-col gap-1">
                        <span className="type-title text-white">{s.label}</span>
                        <span className="type-mono text-white/60">{s.n} times</span>
                      </div>
                    ))
                  ) : (
                    <p className="type-mono text-white/40">No draws yet.</p>
                  )}
                </div>
              </div>
            </div>
          </ChartCard>
          <ChartCard
            title="Both teams to score (BTTS)"
            what="The percentage of matches where both teams found the net."
            how="A higher percentage means high-scoring matches."
          >
            <BarChart
              rows={bttsData.map((r) => ({
                label: r.team,
                value: r.pct,
                note: `${r.both} of ${r.n} matches`,
              }))}
              unit="%"
              max={10}
              name="BTTS"
            />
          </ChartCard>
          <ChartCard
            title="Over / Under 2.5 Goals"
            what="Match total goal lines."
            how="A 50/50 split indicates an average of 2.5 goals per game."
          >
            <BarChart rows={overUnderData} unit="matches" max={5} name="Over/Under 2.5" />
          </ChartCard>
          <ChartCard
            title="Winning Margins"
            what="How close are the matches?"
            how="A dominance of 1-goal margins means a highly competitive league."
          >
            <BarChart rows={marginData} unit="matches" max={5} name="Winning Margins" />
          </ChartCard>

          {/* Updated Home vs Away Chart */}
          <ChartCard
            title="Home vs Away Advantage"
            what={`The goal split per team. Total Home Goals: ${homeAwayData.totalHome} | Total Away Goals: ${homeAwayData.totalAway}.`}
            how="Shows if a team relies on home advantage or travels well. Sorted by most goals in each category."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Home Column */}
              <div>
                <h4 className="type-mono text-[#83c68e] mb-4 border-b border-dotted border-white/15 pb-2">
                  Home Goals
                </h4>
                <div className="space-y-1">
                  {homeAwayData.homeRankings.map((r, i) => (
                    <div
                      key={r.team}
                      className="group relative flex justify-between items-center hover:bg-white/5 px-2 py-1.5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[10px] text-white/40 w-4 text-right">
                          {i + 1}.
                        </span>
                        <span className="font-sans text-[13px] text-white truncate max-w-[120px]">
                          {r.team}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-bold text-[#83c68e]">
                        {r.home}
                      </span>

                      {/* Tooltip */}
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover:block">
                        {r.team}: {r.home} Home Goals (Total: {r.total})
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Away Column */}
              <div>
                <h4 className="type-mono text-white/60 mb-4 border-b border-dotted border-white/15 pb-2">
                  Away Goals
                </h4>
                <div className="space-y-1">
                  {homeAwayData.awayRankings.map((r, i) => (
                    <div
                      key={r.team}
                      className="group relative flex justify-between items-center hover:bg-white/5 px-2 py-1.5 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[10px] text-white/40 w-4 text-right">
                          {i + 1}.
                        </span>
                        <span className="font-sans text-[13px] text-white truncate max-w-[120px]">
                          {r.team}
                        </span>
                      </div>
                      <span className="font-mono text-[13px] font-bold text-white/80">
                        {r.away}
                      </span>

                      {/* Tooltip */}
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover:block">
                        {r.team}: {r.away} Away Goals (Total: {r.total})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ChartCard>
        </div>
      </section>

      {/* â”€â”€ SECTION 5: Cumulative Goals â”€â”€ */}
      <section>
        <ChartCard
          title="Goals over time"
          what="The number of goals scored in each gameweek."
          how="Hover a point to see the goals scored that gameweek and the total accrued."
        >
          <LineChart
            x={cumulativeData.map((r) => r.round)}
            series={[{ name: 'Goals', values: cumulativeData.map((r) => r.goals) }]}
            notes={cumulativeData.map((r) => `Week: ${r.goals} | Total: ${r.total}`)}
            unit="goals"
            name="Goals per Gameweek"
          />
        </ChartCard>
      </section>

      {/* â”€â”€ Specials â”€â”€ */}
      {specialsData.list.length > 0 && (
        <section>
          <ChartCard
            title="Walkovers & Abandoned Matches"
            what="Matches that did not finish normally."
            how="Includes the reason where given."
          >
            <ul className="space-y-2">
              {specialsData.list.map((s, i) => (
                <li
                  key={i}
                  className="type-mono text-white/60 border-b border-dotted border-white/10 pb-2"
                >
                  {s}
                </li>
              ))}
            </ul>
          </ChartCard>
        </section>
      )}
    </div>
  )
}

