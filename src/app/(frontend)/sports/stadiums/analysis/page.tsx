/**
 * sports/stadiums/analysis/page.tsx
 * Stadium analysis in three views. USAGE PATTERNS: matches per month with a 3-month trend line, a
 * weekday by month heatmap and sparkline cards for the 12 busiest grounds. FILL AND CAPACITY: each
 * ground's average fill against a target (set with ?target=, default 50), and two quadrant scatter
 * plots. OWNERSHIP MIX: donut charts of managing authority, public against private, and home
 * against neutral use. Filter by season. Fill figures use finished HOME matches with attendance
 * and appear from 3 such matches per ground (neutral matches excluded), as on the Stadiums page.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { Donut } from '@/components/Donut'
import { Heatmap } from '@/components/Heatmap'
import { KpiStrip } from '@/components/KpiStrip'
import { Scatter } from '@/components/Scatter'
import { SparkCards } from '@/components/SparkCards'
import { StadiumTabs } from '@/components/StadiumTabs'
import { getPayloadClient } from '@/lib/articles'
import { T } from '@/lib/chartTheme'
import { pageMeta } from '@/lib/seo'
import { AUTHORITY_TYPES, OWNERSHIP, labelOf } from '@/lib/stadiumLists'
import {
  MIN_ATTENDANCE_MATCHES,
  SHOW_ATTENDANCE_PUBLICLY,
  stadiumTotals,
  usageRows,
} from '@/lib/stadiumUsage'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Stadium analysis',
  description:
    'When stadiums are used, how full they are against a target, and who owns and manages them.',
  path: '/sports/stadiums/analysis',
})

const sel = 'border border-ink p-2 text-sm'
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const plural = (n: number, a: string, b: string) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? a : b}`
const addMonth = (m: string, by: number) => {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 + by, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const view = sp.view === 'fill' || sp.view === 'ownership' ? sp.view : 'usage'
  const target = Math.min(100, Math.max(1, Number(sp.target) || 50))
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { in: ['finished', 'live', 'halftime'] } },
        { stadium: { exists: true } },
        { hidden: { not_equals: true } },
      ],
    },
    select: {
      stadium: true,
      homeTeam: true,
      awayTeam: true,
      home: true,
      away: true,
      kickoff: true,
      competition: true,
      isNeutral: true,
      status: true,
      homeScore: true,
      awayScore: true,
      totalAttendance: true,
    },
    limit: 20000,
    pagination: false,
    depth: 1,
  })
  const all = usageRows(res.docs as any[], [])
  const seasons = [...new Set(all.map((r) => r.season))].sort().reverse()
  const season = seasons.includes(sp.season ?? '') ? sp.season : undefined
  const rows = all.filter((r) => !season || r.season === season)
  const totals = stadiumTotals(rows)

  // months: matches per month and a 3-month trend
  const perMonth = new Map<string, number>()
  for (const r of rows)
    perMonth.set(r.date.slice(0, 7), (perMonth.get(r.date.slice(0, 7)) ?? 0) + 1)
  const keys = [...perMonth.keys()].sort()
  const span: string[] = []
  if (keys.length)
    for (let m = keys[0]; m <= keys[keys.length - 1] && span.length < 60; m = addMonth(m, 1))
      span.push(m)
  const counts = span.map((m) => perMonth.get(m) ?? 0)
  const trend = counts.map((_, i) => {
    const w = counts.slice(Math.max(0, i - 2), i + 1)
    return Math.round((w.reduce((a, b) => a + b, 0) / w.length) * 10) / 10
  })
  const last12 = span.slice(-12)

  // weekday by month-of-year
  const grid = DOW.map(() => MON.map(() => 0))
  for (const r of rows)
    grid[(new Date(`${r.date}T12:00:00Z`).getUTCDay() + 6) % 7][Number(r.date.slice(5, 7)) - 1]++
  const dowTotals = grid.map((g) => g.reduce((a, b) => a + b, 0))
  const busyDow = dowTotals.indexOf(Math.max(...dowTotals))

  const spark = totals.slice(0, 12).map((s) => ({
    label: s.name,
    values: last12.map(
      (m) => rows.filter((r) => r.stadiumId === s.id && r.date.startsWith(m)).length,
    ),
    note: `${plural(s.matches, 'match', 'matches')} in all.`,
  }))

  const withFill = SHOW_ATTENDANCE_PUBLICLY ? totals.filter((s) => s.avgPct !== null) : []
  const beating = withFill.filter((s) => (s.avgPct as number) >= target).length
  const withCap = SHOW_ATTENDANCE_PUBLICLY
    ? totals.filter((s) => s.capacity && s.avgAttendance !== null)
    : []

  const seg = (key: (r: (typeof rows)[number]) => string) => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1)
    return [...m.entries()]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
  }
  const byAuthority = seg((r) =>
    r.authorityType
      ? labelOf(AUTHORITY_TYPES, r.authorityType)
      : r.ownership
        ? `${labelOf(OWNERSHIP, r.ownership)} (authority not set)`
        : 'Ownership not set',
  )
  const byOwner = seg((r) =>
    r.ownership ? `${labelOf(OWNERSHIP, r.ownership)} grounds` : 'Ownership not set',
  )
  const byRole = seg((r) => (r.neutral ? 'Neutral venue' : 'Home ground'))

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Stadium analysis
      </h1>
      <StadiumTabs current={view} />
      <form action="/sports/stadiums/analysis" className="mb-6 flex flex-wrap gap-3">
        <input type="hidden" name="view" value={view} />
        <select name="season" defaultValue={season ?? ''} className={sel} aria-label="Season">
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        {view === 'fill' && (
          <label className="flex items-center gap-2 text-sm">
            Target fill %
            <input
              name="target"
              type="number"
              min={1}
              max={100}
              defaultValue={target}
              className={`${sel} w-20`}
            />
          </label>
        )}
        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Apply</button>
        {(season || sp.target) && (
          <Link
            href={`/sports/stadiums/analysis?view=${view}`}
            className="kicker self-center underline"
          >
            Clear
          </Link>
        )}
      </form>

      {rows.length === 0 ? (
        <p className="kicker">No played matches with a stadium match these filters.</p>
      ) : view === 'usage' ? (
        <>
          <KpiStrip
            items={[
              { label: 'Matches', value: rows.length.toLocaleString('en-US') },
              { label: 'Grounds used', value: totals.length },
              { label: 'Busiest day', value: DOW[busyDow] },
              { label: 'Months covered', value: span.length },
            ]}
          />
          <ChartCard
            id="monthly"
            title="Matches per month, with a trend line"
            what="How many matches were played at stadiums each month, with a 3-month average drawn over it."
            how="The first line is the month. The second is the average of that month and the two before it, so it smooths busy and quiet months. Hover to read both."
            quick={
              counts.length > 1
                ? `${span[counts.indexOf(Math.max(...counts))]} was the busiest month, with ${Math.max(...counts)} matches.`
                : undefined
            }
            kicker="Trend"
          >
            <LineMulti x={span} a={counts} b={trend} />
          </ChartCard>
          <ChartCard
            id="heatmap"
            title="When grounds are used: weekday by month"
            what="Matches by day of the week and month of the year, across all seasons in view."
            how="Darker cells mean more matches. Hover or tap a cell to read the exact count."
            quick={`${DOW[busyDow]} is the busiest weekday, with ${dowTotals[busyDow]} matches.`}
            kicker="Heatmap"
          >
            <Heatmap rows={DOW} cols={MON} values={grid} name="Matches by weekday and month" />
          </ChartCard>
          <ChartCard
            id="sparks"
            title="The 12 busiest grounds, month by month"
            what="A small line for each of the busiest grounds showing its matches over the last 12 months with data."
            how="Click a card to open its detail: every month as a bar, the busiest month and the change from last month."
            kicker="Sparklines"
          >
            <SparkCards items={spark} months={last12} name="Busiest grounds" />
          </ChartCard>
        </>
      ) : view === 'fill' ? (
        <>
          <KpiStrip
            items={[
              { label: 'Grounds with a fill figure', value: withFill.length },
              { label: 'Target fill', value: `${target}%` },
              { label: 'At or above target', value: beating },
              { label: 'Below target', value: withFill.length - beating },
            ]}
          />
          {!SHOW_ATTENDANCE_PUBLICLY || withFill.length === 0 ? (
            <p className="kicker">
              A ground needs {MIN_ATTENDANCE_MATCHES} finished home matches with attendance entered
              before its fill shows. None qualifies yet.
            </p>
          ) : (
            <>
              <ChartCard
                id="bullet"
                title="Average fill against the target"
                what={`Each ground's average crowd as a share of its capacity, with a marker at your ${target}% target.`}
                how="The coloured bar is the ground's fill. The vertical line is the target. Change the target in the box above. Fill uses home matches only."
                quick={`${beating} of ${withFill.length} grounds reach ${target}% of capacity.`}
                kicker="Bullet"
              >
                <ul className="space-y-3">
                  {[...withFill]
                    .sort((a, b) => (b.avgPct as number) - (a.avgPct as number))
                    .map((s) => (
                      <li key={s.id}>
                        <div className="mb-1 flex justify-between text-sm">
                          <strong>{s.name}</strong>
                          <span style={{ fontFamily: T.mono }}>{s.avgPct}%</span>
                        </div>
                        <div
                          className="relative h-4 rounded-sm"
                          style={{ background: T.track }}
                          role="img"
                          aria-label={`${s.name}: ${s.avgPct}% against a ${target}% target`}
                        >
                          <div
                            className="h-4 rounded-sm"
                            style={{
                              width: `${s.avgPct}%`,
                              background: (s.avgPct as number) >= target ? T.hot : T.a,
                            }}
                          />
                          <div
                            className="absolute -top-1 h-6 w-0.5"
                            style={{ left: `${target}%`, background: T.text }}
                          />
                        </div>
                      </li>
                    ))}
                </ul>
              </ChartCard>
              <ChartGrid>
              <ChartCard
                id="scatter-use"
                title="Busy and full: usage against fill"
                what="Each dot is a ground: matches played (across) against average fill (up)."
                how="The dashed lines are the medians. Top right is busy and full, top left is quiet but full, bottom right is busy but empty, bottom left is quiet and empty."
                kicker="Quadrants"
              >
                <Scatter
                  name="Usage against fill"
                  xLabel="Matches"
                  yLabel="Average fill"
                  yUnit="%"
                  quads={['Quiet, full', 'Busy, full', 'Quiet, empty', 'Busy, empty']}
                  points={withFill.map((s) => ({
                    label: s.name,
                    x: s.matches,
                    y: s.avgPct as number,
                    note: `${s.attMatches} home matches with attendance`,
                  }))}
                />
              </ChartCard>
              {withCap.length > 0 && (
                <ChartCard
                  id="scatter-cap"
                  title="Big and full: capacity against crowd"
                  what="Each dot is a ground: its capacity (across) against its average crowd (up)."
                  how="Dots far below the pack for their capacity are large grounds with small crowds. Dashed lines are the medians."
                  kicker="Quadrants"
                >
                  <Scatter
                    name="Capacity against average attendance"
                    xLabel="Capacity"
                    yLabel="Average attendance"
                    quads={[
                      'Small, big crowds',
                      'Big, big crowds',
                      'Small, small crowds',
                      'Big, small crowds',
                    ]}
                    points={withCap.map((s) => ({
                      label: s.name,
                      x: s.capacity as number,
                      y: s.avgAttendance as number,
                    }))}
                  />
                </ChartCard>
              )}
              </ChartGrid>
            </>
          )}
        </>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Matches', value: rows.length.toLocaleString('en-US') },
              { label: 'Grounds', value: totals.length },
              {
                label: 'Public matches',
                value: byOwner.find((s) => s.label === 'Public grounds')?.value ?? 0,
              },
              {
                label: 'Private matches',
                value: byOwner.find((s) => s.label === 'Private grounds')?.value ?? 0,
              },
            ]}
          />
          <ChartGrid cols={3}>
          <ChartCard
            id="d-authority"
            title="Matches by managing authority"
            what="Share of matches on grounds managed by each kind of authority."
            how="Hover or tap a slice, or a name in the list: the centre shows its count and share."
            kicker="Donut"
          >
            <Donut segments={byAuthority} name="Matches by managing authority" />
          </ChartCard>
          <ChartCard
            id="d-owner"
            title="Public against private grounds"
            what="Share of matches on public grounds, private grounds, and grounds with no ownership set."
            how="Hover a slice for its count. Set ownership on every stadium to shrink the unset slice."
            kicker="Donut"
          >
            <Donut segments={byOwner} name="Public against private grounds" />
          </ChartCard>
          <ChartCard
            id="d-role"
            title="Home grounds against neutral venues"
            what="How many matches were played at a team's own ground against a neutral venue."
            how="Neutral-venue matches count as use of the stadium but never make a team its home ground."
            kicker="Donut"
          >
            <Donut segments={byRole} name="Home against neutral" />
          </ChartCard>
          </ChartGrid>
        </>
      )}
    </div>
  )
}

/** Two lines (matches and the 3-month average) on the shared line chart. */
import { LineChart } from '@/components/LineChart'
function LineMulti({ x, a, b }: { x: string[]; a: number[]; b: number[] }) {
  return (
    <LineChart
      name="Matches per month"
      x={x}
      series={[
        { name: 'Matches', values: a },
        { name: '3-month average', values: b },
      ]}
    />
  )
}
