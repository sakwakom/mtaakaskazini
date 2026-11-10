/**
 * ScorelineCharts.tsx
 * The Scorelines tab of a competition, charts in pairs on desktop. SCORELINES: most common scores with a
 * hover bubble of fixtures, top 3 win and draw scores, goals by quarter, when each team scores
 * (heatmap), goal minute dot plot, cumulative goals by round. TEAMS: goals scored against conceded
 * (scatter with quadrants), first goal to final outcome (stacked bars), BTTS % by team, points dropped
 * from winning positions. SPECIAL RESULTS: walkovers and abandoned matches with the teams involved.
 * Only finished matches count; walkovers are left out of scoreline figures. See lib/scoreStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChartCard } from '@/components/ChartCard'
import { ScoringHeatmap } from '@/components/ScoringHeatmap'
import { DotPlot } from '@/components/DotPlot'
import { Heatmap } from '@/components/Heatmap'
import { Scatter } from '@/components/Scatter'
import { ScoreBubbles } from '@/components/ScoreBubbles'
import { StackedBars } from '@/components/StackedBars'
import { quarterByTeam } from '@/lib/compCharts'
import {
  btts,
  cumulative,
  dropped,
  firstGoal,
  goalMinutes,
  scorelineList,
  specials,
  teamGoals,
  toTeamGoals,
  topByKind,
} from '@/lib/scoreStats'
import { QUARTERS, quarters } from '@/lib/teamStats'

export function ScorelineCharts({ matches }: { matches: any[] }) {
  const sl = scorelineList(matches)
  const wins = topByKind(sl, 'W'),
    draws = topByKind(sl, 'D')
  const q = quarters(matches),
    qt = quarterByTeam(matches)
  const totalGoals = q.rows.reduce((n, r) => n + r.n, 0)
  const best = [...q.rows].sort((a, b) => b.n - a.n)[0]
  const minutes = goalMinutes(matches)
  const cum = cumulative(matches)
  const tg = teamGoals(matches)
  const fg = firstGoal(matches)
  const bt = btts(matches)
  const dr = dropped(matches)
  const sp = specials(matches)
  const fx = (l: { label: string; n: number; fixtures: string[] }[]) =>
    l.map((s) => ({ label: s.label, value: s.n, note: s.fixtures.slice(0, 3).join(' · ') }))

  const goalsForHeatmap = matches.flatMap((m: any) =>
    (m.status === 'finished' && m.resultType !== 'walkover' ? (m.events ?? []) : [])
      .filter(
        (e: any) =>
          ['goal', 'penalty', 'own-goal'].includes(e.type) &&
          typeof e.minute === 'number' &&
          (e.team === 'home' || e.team === 'away'),
      )
      .map((e: any) => {
        const side = e.type === 'own-goal' ? (e.team === 'home' ? 'away' : 'home') : e.team
        const teamName = side === 'home' ? m.home || 'Unknown' : m.away || 'Unknown'
        return { team: String(teamName).trim(), minute: e.minute as number }
      }),
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          id="scorelines"
          title="Most common scorelines"
          what="How often each final score has happened, winner's score first. A 1-2 and a 2-1 both count as 2-1."
          how="Hover a row for a bubble listing every fixture with that score."
          quick={sl[0] ? `${sl[0].label} is the most common: ${sl[0].n} matches.` : undefined}
        >
          <ScoreBubbles rows={sl} />
        </ChartCard>
        <div className="grid gap-4">
          <ChartCard
            id="top-wins"
            title="Top 3 winning scorelines"
            what="The three most common scores in matches that had a winner."
            how="The note shows the first fixtures behind each score."
            rows={fx(wins)}
            empty="No wins yet."
          />
          <ChartCard
            id="top-draws"
            title="Top 3 drawing scorelines"
            what="The three most common scores in drawn matches."
            how="The note shows the first fixtures behind each score."
            rows={fx(draws)}
            empty="No draws yet."
          />
        </div>

        <ChartCard
          id="quarters"
          title="Goals by quarter of the match"
          what="Minutes 1 to 22, 23 to 45, 46 to 67 and 68 onwards. Own goals and penalties count."
          how="A longer bar means more goals in that part of the match."
          quick={
            totalGoals > 0 && best
              ? `${best.label} has the most: ${best.n} of ${totalGoals} (${Math.round((best.n / totalGoals) * 100)}%).`
              : undefined
          }
          rows={q.rows.map((r) => ({ label: r.label, value: r.n }))}
          empty="No goals with a minute yet."
        >
          {q.noMinute > 0 && (
            <p className="kicker text-neutral-500">
              {q.noMinute} goals have no minute and are left out.
            </p>
          )}
        </ChartCard>
        <ChartCard
          id="minute-dots"
          title="Goal minute density"
          what={`Every timed goal as a dot on its minute (${minutes.length} goals). Dots at the same minute sit side by side.`}
          how="Look for clusters, such as a heavy one at 45 from first-half stoppage time or at 90. Hover a dot for its minute."
          kicker="Dot plot"
        >
          <DotPlot minutes={minutes} />
        </ChartCard>

        <div className="lg:col-span-2">
          <ScoringHeatmap teams={toTeamGoals(goalsForHeatmap)} />
        </div>

        <ChartCard
          id="cumulative"
          title="Goals scored per gameweek"
          what="Goals scored in each gameweek, in date order."
          how="A higher point means a higher-scoring gameweek. Hover a point for that gameweek's goals and the cumulative total at that point."
          asLine
          rows={cum.map((c) => ({
            label: c.round.replace('Gameweek ', 'GW '),
            value: c.goals,
            note: `Goals this round: ${c.goals} · Cumulative: ${c.total}`,
          }))}
          empty="No finished matches yet."
        />

        <ChartCard
          id="scatter"
          title="Goals scored against goals conceded"
          what="Each dot is a team (3 or more matches): goals scored across, goals conceded up."
          how="The dashed lines are the medians. Bottom right scores a lot and concedes little (title contenders); top right scores and concedes a lot (attack-heavy, leaky); bottom left is tight but low-scoring; top left is struggling."
          kicker="Quadrants"
        >
          <Scatter
            name="Goals scored against conceded"
            xLabel="Goals scored"
            yLabel="Goals conceded"
            quads={[
              'Low-scoring, leaky',
              'Attack-heavy, leaky',
              'Low-scoring, tight',
              'Title contenders',
            ]}
            points={tg.map((t) => ({
              label: t.team,
              x: t.gf,
              y: t.ga,
              note: `${t.n} matches · goal difference ${t.gf - t.ga >= 0 ? '+' : ''}${t.gf - t.ga}`,
            }))}
          />
        </ChartCard>
        <ChartCard
          id="first-goal"
          title="Scoring first: what happens next"
          what="When a team scores first, how often it goes on to win, draw or lose. Teams need 3 matches with a timed first goal."
          how="A longer green bar means the team holds on to a lead. Hover a segment for the count."
          quick={
            fg.rows[0]
              ? `${fg.rows[0].team} win ${Math.round((fg.rows[0].w / fg.rows[0].n) * 100)}% of matches when they score first.`
              : undefined
          }
          kicker="Stacked bars"
          empty="Needs goals with minutes entered."
        >
          {fg.rows.length > 0 && <StackedBars rows={fg.rows} />}
          {fg.untimed > 0 && (
            <p className="kicker mt-2 text-neutral-500">
              {fg.untimed} matches with goals have no goal minutes and are left out.
            </p>
          )}
        </ChartCard>

        <ChartCard
          id="btts"
          title="Both teams to score"
          what="The share of each team's matches where both sides scored. Teams need 3 matches."
          how="A longer bar means more end-to-end matches. The note gives the count."
          rows={bt.map((t) => ({
            label: t.team,
            value: t.pct,
            note: `${t.both} of ${t.n} matches`,
          }))}
          unit="%"
          max={12}
          empty="No team has 3 matches yet."
        />
        <ChartCard
          id="dropped"
          title="Points dropped from winning positions"
          what="Points lost after leading at any moment: 2 for a draw, 3 for a defeat. Needs goal minutes."
          how="A longer bar means more thrown-away leads. The note counts the matches."
          rows={dr.map((t) => ({
            label: t.team,
            value: t.points,
            note: `${t.times} matches after leading`,
          }))}
          max={12}
          empty="No team has dropped points from a lead yet."
        />

        <ChartCard
          id="special"
          title="Walkovers and abandoned matches"
          what="Matches decided by walkover (a team did not show up) or abandoned before full time. The awarded scoreline is entered on the match."
          how="Counts and the teams involved in each are below."
          quick={`${sp.walkovers} walkovers · ${sp.abandoned} abandoned.`}
          rows={[
            { label: 'Walkovers', value: sp.walkovers },
            { label: 'Abandoned', value: sp.abandoned },
          ]}
        >
          {sp.list.length > 0 && (
            <ul className="mt-2 text-xs">
              {sp.list.slice(0, 8).map((l, i) => (
                <li key={i} className="border-t border-rule py-1">
                  {l}
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
        <div className="grid gap-4">
          <ChartCard
            id="walkover-teams"
            title="Teams in walkovers"
            what="How many walkovers each team was part of, either side."
            how="A longer bar means more."
            rows={sp.walkoverTeams}
            max={8}
            empty="No walkovers recorded."
          />
          <ChartCard
            id="abandoned-teams"
            title="Teams in abandoned matches"
            what="How many abandoned matches each team was part of."
            how="A longer bar means more."
            rows={sp.abandonedTeams}
            max={8}
            empty="No abandoned matches recorded."
          />
        </div>
      </div>
    </div>
  )
}
