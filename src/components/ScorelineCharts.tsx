/**
 * ScorelineCharts.tsx
 * The Scorelines tab of a competition: the most common scorelines (winner score first), the quarter
 * of the match with the most goals, and a team by quarter heatmap showing when each team scores
 * (hover or tap a cell for the exact count). Only finished matches count; goals with no minute are
 * left out of the quarter charts and counted in a note. Server component.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChartCard } from '@/components/ChartCard'
import { Heatmap } from '@/components/Heatmap'
import { quarterByTeam } from '@/lib/compCharts'
import { QUARTERS, quarters, scorelines } from '@/lib/teamStats'

export function ScorelineCharts({ matches }: { matches: any[] }) {
  const sc = scorelines(matches)
  const q = quarters(matches)
  const qt = quarterByTeam(matches)
  const totalGoals = q.rows.reduce((n, r) => n + r.n, 0)
  const best = [...q.rows].sort((a, b) => b.n - a.n)[0]
  return (
    <div>
      <ChartCard
        id="scorelines"
        title="Most common scorelines"
        what="How often each final score has happened, with the winner's score first. A 1-2 and a 2-1 both count as 2-1."
        how="A longer bar means a more common result. 1-1 is a draw."
        quick={
          sc[0]
            ? `${sc[0].label} is the most common result: ${sc[0].n} ${sc[0].n === 1 ? 'match' : 'matches'}.`
            : undefined
        }
        rows={sc.map((s) => ({ label: s.label, value: s.n }))}
        empty="No finished matches yet."
      />
      <ChartCard
        id="quarters"
        title="Goals by quarter of the match"
        what="When goals are scored: minutes 1 to 22, 23 to 45, 46 to 67 and 68 onwards. Own goals and penalties count."
        how="A longer bar means more goals in that part of the match."
        quick={
          totalGoals > 0 && best
            ? `${best.label} has the most goals: ${best.n} of ${totalGoals} (${Math.round((best.n / totalGoals) * 100)}%).`
            : undefined
        }
        rows={q.rows.map((r) => ({ label: r.label, value: r.n }))}
        empty="No goals with a minute yet."
      >
        {q.noMinute > 0 && (
          <p className="kicker text-neutral-500">
            {q.noMinute} goals have no minute entered and are left out.
          </p>
        )}
      </ChartCard>
      <ChartCard
        id="team-quarters"
        title="When each team scores"
        what="For each team, how many of its goals came in each quarter of the match. Own goals count for the side that benefited."
        how="Each row is a team and each column a quarter. A darker cell means more goals there. Hover or tap a cell for the exact number and its share of all goals shown."
        quick={
          qt.favourites[0]
            ? `${qt.favourites[0].team} scores most in ${qt.favourites[0].quarter}: ${qt.favourites[0].n} of its ${qt.favourites[0].total} goals.`
            : undefined
        }
        kicker="Heatmap"
        empty="No goals with a minute yet."
      >
        {qt.rows.length > 0 && (
          <>
            <Heatmap
              rows={qt.rows}
              cols={QUARTERS}
              values={qt.values}
              name="Goals by team and quarter"
              unit="goals"
            />
            <ul className="mt-4 grid gap-1 text-sm sm:grid-cols-2">
              {qt.favourites.map((f) => (
                <li key={f.team}>
                  <strong>{f.team}</strong>: mostly {f.quarter} ({f.n} of {f.total} goals)
                </li>
              ))}
            </ul>
            <p className="kicker mt-2 text-neutral-500">
              Top {qt.rows.length} teams by goals. A team needs 3 timed goals to be listed by
              favourite quarter.
            </p>
          </>
        )}
      </ChartCard>
    </div>
  )
}
