/**
 * sports/coaches/analysis/page.tsx
 * Coach tenure and retention, for permanent head coaches. FUNNELS: the share still in post after 3,
 * 6, 12 and 24 months, and appointed to left the post to dismissed. COHORT MATRIX: appointment
 * season against the same milestones. BULLET: each team's average head coach tenure against a
 * target (?target=, days, default 365). A stint counts at a milestone only once it is old enough to
 * measure. See lib/coachStats.ts for how days served and seasons are worked out.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { CohortGrid, type Cell } from '@/components/CohortGrid'
import { Funnel } from '@/components/Funnel'
import { KpiStrip } from '@/components/KpiStrip'
import { SubTabs, COACH_TABS } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { T } from '@/lib/chartTheme'
import { addMonths, daysBetween, nairobiToday, seasonOfDay, toStints } from '@/lib/coachStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Coach tenure and retention',
  description:
    'How long head coaches last: the share still in post after 3, 6, 12 and 24 months, by season of appointment.',
  path: '/sports/coaches/analysis',
})

const MILESTONES = [3, 6, 12, 24]

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>
}) {
  const sp = await searchParams
  const target = Math.min(3650, Math.max(30, Number(sp.target) || 365))
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'coach-stints',
    limit: 20000,
    pagination: false,
    depth: 2,
  })
  const { stints } = toStints(res.docs as any[])
  const today = nairobiToday()
  const heads = stints.filter((s) => s.role === 'head-coach')

  const kept = (list: typeof heads, n: number) => {
    const eligible = list.filter((s) => addMonths(s.start, n) <= today)
    const k = eligible.filter((s) => !s.end || s.end >= addMonths(s.start, n))
    return {
      eligible: eligible.length,
      kept: k.length,
      pct: eligible.length ? Math.round((k.length / eligible.length) * 100) : null,
    }
  }
  const stages = MILESTONES.map((n) => ({ n, ...kept(heads, n) }))
  const left = heads.filter((s) => s.end).length
  const fired = heads.filter((s) => s.reason === 'dismissed').length

  const seasons = [...new Set(heads.map((s) => seasonOfDay(s.start)))].sort()
  const cells: Cell[][] = seasons.map((se) =>
    MILESTONES.map((n) => {
      const k = kept(
        heads.filter((s) => seasonOfDay(s.start) === se),
        n,
      )
      return { pct: k.pct, kept: k.kept, of: k.eligible }
    }),
  )

  const byTeam = new Map<number, { team: string; days: number[] }>()
  for (const s of heads) {
    const e = byTeam.get(s.teamId) ?? { team: s.team, days: [] }
    e.days.push(daysBetween(s.start, s.end ?? today))
    byTeam.set(s.teamId, e)
  }
  const teams = [...byTeam.values()]
    .filter((t) => t.days.length >= 2)
    .map((t) => ({
      team: t.team,
      avg: Math.round(t.days.reduce((a, b) => a + b, 0) / t.days.length),
      n: t.days.length,
    }))
    .sort((a, b) => b.avg - a.avg)
  const scale = Math.max(target * 1.6, ...teams.map((t) => t.avg), 1)
  const over = teams.filter((t) => t.avg >= target).length

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Coach tenure and retention
      </h1>
      <SubTabs tabs={COACH_TABS} current="analysis" label="Coach pages" />
      <form action="/sports/coaches/analysis" className="mb-6 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          Target tenure (days)
          <input
            name="target"
            type="number"
            min={30}
            max={3650}
            defaultValue={target}
            className="w-24 border border-ink p-2 text-sm"
          />
        </label>
        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Apply</button>
        {sp.target && (
          <Link href="/sports/coaches/analysis" className="kicker underline">
            Clear
          </Link>
        )}
      </form>

      {heads.length === 0 ? (
        <p className="kicker">
          No head coach stints recorded yet. Add them in the admin under Scores, Coach stints.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Head coach appointments', value: heads.length },
              { label: 'Left the post', value: left },
              { label: 'Dismissed', value: fired },
              { label: 'Still in post', value: heads.length - left },
            ]}
          />
          <ChartCard
            id="retention"
            title="How long head coaches last"
            what="Of the head coaches old enough to measure, the share still in post after 3, 6, 12 and 24 months."
            how="Each step is a milestone. The drop-off is the fall from the step above. A coach only counts at a milestone once they have been in the job that long, so newer appointments don't pull it down."
            quick={
              stages[2].pct !== null
                ? `${stages[2].pct}% of head coaches reach 12 months (${stages[2].kept} of ${stages[2].eligible}).`
                : 'No head coach is old enough yet to measure 12 months.'
            }
            kicker="Funnel"
          >
            <Funnel
              unit="%"
              stages={[
                { label: 'Appointed', value: 100, note: `${heads.length} head coach appointments` },
                ...stages
                  .filter((s) => s.pct !== null)
                  .map((s) => ({
                    label: `Still in post after ${s.n} months`,
                    value: s.pct as number,
                    note: `${s.kept} of ${s.eligible} measurable`,
                  })),
              ]}
            />
          </ChartCard>
          <ChartCard
            id="exit"
            title="From appointment to dismissal"
            what="How many head coaches were appointed, how many have left the post, and how many of those were dismissed."
            how="Each step counts coaches. The drop-off shows the share that did not move on to the next step."
            kicker="Funnel"
          >
            <Funnel
              stages={[
                { label: 'Appointed', value: heads.length },
                { label: 'Left the post', value: left },
                { label: 'Dismissed', value: fired },
              ]}
            />
          </ChartCard>
          <ChartCard
            id="cohort"
            title="Retention by season of appointment"
            what="For head coaches appointed in each season, the share still in post at each milestone."
            how="Read across a row to see how one season's appointments fared, and down a column to compare seasons. A dash means nobody in that row is old enough yet. Hover a cell for the counts."
            kicker="Cohort matrix"
          >
            <CohortGrid
              rows={seasons}
              cols={MILESTONES.map((n) => `${n} months`)}
              cells={cells}
              corner="Appointed in"
            />
          </ChartCard>
          <ChartCard
            id="bullet"
            title="Average head coach tenure against the target"
            what={`Each team's average days served by its head coaches (the coach in post counts to today), with a marker at ${target} days.`}
            how="The coloured bar is the team's average. The line is the target. Teams need at least 2 head coaches. Change the target in the box above."
            quick={
              teams.length
                ? `${over} of ${teams.length} teams average at least ${target} days per head coach.`
                : undefined
            }
            kicker="Bullet"
            empty="A team needs at least 2 head coaches to appear."
          >
            {teams.length > 0 && (
              <ul className="space-y-3">
                {teams.slice(0, 25).map((t) => (
                  <li key={t.team}>
                    <div className="mb-1 flex justify-between text-sm">
                      <strong>{t.team}</strong>
                      <span style={{ fontFamily: T.mono }}>
                        {t.avg} days · {t.n} coaches
                      </span>
                    </div>
                    <div
                      className="relative h-4 rounded-sm"
                      style={{ background: T.track }}
                      role="img"
                      aria-label={`${t.team}: ${t.avg} days against a ${target} day target`}
                    >
                      <div
                        className="h-4 rounded-sm"
                        style={{
                          width: `${(t.avg / scale) * 100}%`,
                          background: t.avg >= target ? T.hot : T.a,
                        }}
                      />
                      <div
                        className="absolute -top-1 h-6 w-0.5"
                        style={{ left: `${(target / scale) * 100}%`, background: T.text }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </ChartCard>
        </>
      )}
    </div>
  )
}

