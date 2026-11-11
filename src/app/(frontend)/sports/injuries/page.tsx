/**
 * sports/injuries/page.tsx
 * Injuries (under The Analyst), by sport (football first). CURRENTLY OUT: players with an open injury,
 * injured players per team and the list with days out so far. DURATION OUT: the longest absences,
 * average days out per injury type (returned injuries, from 2 cases) and how long injuries took as a
 * donut. INJURY TYPES: incidences per type as a donut and bars, and reports per month. Injury data is
 * only what clubs report, so it is not complete. See lib/injuryStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { ChartGrid } from '@/components/ChartGrid'
import { Donut } from '@/components/Donut'
import { KpiStrip } from '@/components/KpiStrip'
import { SubTabs } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { nairobiToday } from '@/lib/coachStats'
import { avgDays, bins, perMonth, rowsOf, tally } from '@/lib/injuryStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Injuries',
  description:
    'Players currently injured, how long injuries keep players out, and the most reported types of injury.',
  path: '/sports/injuries',
})

const VIEWS: [string, string, string][] = [
  ['current', 'Currently out', '/sports/injuries?view=current'],
  ['duration', 'Duration out', '/sports/injuries?view=duration'],
  ['types', 'Injury types', '/sports/injuries?view=types'],
]
const rank = (s: string) =>
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const th = 'py-2 pr-3 text-right'
const tab = (on: boolean) =>
  `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; sport?: string }>
}) {
  const sp = await searchParams
  const view = sp.view === 'duration' || sp.view === 'types' ? sp.view : 'current'
  const payload = await getPayloadClient()
  const players = (
    await payload.find({
      collection: 'squad-players',
      limit: 5000,
      pagination: false,
      depth: 2,
    })
  ).docs as any[]
  const all = rowsOf(players, nairobiToday())
  const sports = [
    ...new Map(all.filter((r) => r.sportSlug).map((r) => [r.sportSlug, r.sport])).entries(),
  ].sort((a, b) => rank(a[0]) - rank(b[0]) || a[1].localeCompare(b[1]))
  const sport = sports.find(([s]) => s === sp.sport)?.[0] ?? sports[0]?.[0]
  const rows = sport ? all.filter((r) => r.sportSlug === sport) : all
  const out = rows.filter((r) => r.open).sort((a, b) => b.days - a.days)
  const back = rows.filter((r) => !r.open)
  const avgOut = back.length ? Math.round(back.reduce((a, r) => a + r.days, 0) / back.length) : 0
  const types = tally(rows, (r) => r.type)
  const longest = [...rows].sort((a, b) => b.days - a.days).slice(0, 15)
  const byType = avgDays(rows)
  const months = perMonth(rows)

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Injuries</h1>
      <p className="mb-4 max-w-2xl text-sm text-neutral-600">
        Injury data is only what clubs report, so it is not complete. A player counts as out until a
        return date is entered.
      </p>
      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map(([s, n]) => (
          <Link
            key={s}
            href={`/sports/injuries?view=${view}&sport=${s}`}
            className={tab(s === sport)}
          >
            {n}
          </Link>
        ))}
      </nav>
      <SubTabs
        tabs={VIEWS.map(
          ([k, l, h]) =>
            [k, l, `${h}${sport ? `&sport=${sport}` : ''}`] as [string, string, string],
        )}
        current={view}
        label="Injury views"
      />
      {rows.length === 0 ? (
        <p className="kicker">
          No injuries reported yet. Add them on a player in the admin (Squad players, Injuries).
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Out now', value: out.length },
              { label: 'Injuries reported', value: rows.length },
              {
                label: 'Players ever injured',
                value: new Set(rows.map((r) => r.player + r.team)).size,
              },
              { label: 'Average days out (returned)', value: back.length ? avgOut : '-' },
            ]}
          />
          {view === 'current' && (
            <>
              <ChartCard
                id="by-team"
                title="Players out, by team"
                what="How many players each team has with an open injury (no return date entered)."
                how="A longer bar means more players out. Hover a bar for the share."
                quick={
                  out.length
                    ? `${tally(out, (r) => r.team)[0].label} has the most players out: ${tally(out, (r) => r.team)[0].n}.`
                    : 'No player is out at the moment.'
                }
                rows={tally(out, (r) => r.team).map((t) => ({ label: t.label, value: t.n }))}
                empty="No player is out at the moment."
              />
              <ChartCard
                id="table"
                title="Who is out"
                what="Every player with an open injury, longest absence first."
                how="Days out counts from the date reported to today."
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Player</th>
                        <th className="py-2 pr-3">Team</th>
                        <th className="py-2 pr-3">Injury</th>
                        <th className="py-2 pr-3">Reported</th>
                        <th className={th}>Days out</th>
                      </tr>
                    </thead>
                    <tbody>
                      {out.slice(0, 100).map((r) => (
                        <tr key={r.id} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">{r.player}</td>
                          <td className="py-2 pr-3">{r.team}</td>
                          <td className="py-2 pr-3">{r.type}</td>
                          <td className="py-2 pr-3">{r.reported}</td>
                          <td className={`${th} font-bold`}>{r.days}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ChartCard>
            </>
          )}
          {view === 'duration' && (
              <ChartGrid>
            <>
              <ChartGrid>
              <ChartCard
                id="longest"
                title="Longest absences"
                what="The players who have been out longest, counting to today for those still out."
                how="A longer bar means more days. The note gives the injury and whether the player is back."
                rows={longest.map((r) => ({
                  label: `${r.player} (${r.team})`,
                  value: r.days,
                  note: `${r.type} · ${r.open ? 'still out' : `back ${r.returned}`}`,
                  hot: r.open,
                }))}
                max={15}
              />
              <ChartCard
                id="avg-type"
                title="Average days out, by injury type"
                what="How long each type of injury has kept players out, from injuries with a return date. A type needs 2 returned cases."
                how="A longer bar means a longer recovery on average. Small samples move a lot, so read the case count in the note."
                rows={byType.map((t) => ({ label: t.label, value: t.avg, note: `${t.n} cases` }))}
              </ChartGrid>
                empty="No injury type has 2 returned cases yet."
              />
              </ChartGrid>
              <ChartCard
                id="bins"
                title="How long injuries took"
                what="Returned injuries grouped by how many days the player was out."
                how="Hover or tap a slice or a name: the centre shows the count and share."
                kicker="Donut"
              >
                <Donut name="Days out" unit="injuries" segments={bins(rows)} />
              </ChartCard>
            </>
              <ChartGrid>
          )}
          {view === 'types' && (
            <>
              <ChartGrid>
              <ChartCard
                id="types-donut"
                title="Which injuries are reported"
                what="The share of reported injuries by type."
                how="Hover or tap a slice or a name: the centre shows the count and share."
                quick={
                  types[0]
                    ? `${types[0].label} is the most reported: ${types[0].n} of ${rows.length}.`
                    : undefined
                }
                kicker="Donut"
              >
                <Donut
                  name="Injuries by type"
                  unit="injuries"
                  segments={[
                    ...types.slice(0, 8).map((t) => ({ label: t.label, value: t.n })),
                    ...(types.length > 8
                      ? [
                          {
                            label: 'Other types',
                            value: types.slice(8).reduce((a, t) => a + t.n, 0),
                          },
                        ]
                      : []),
                  ]}
                />
              </ChartCard>
              <ChartCard
                id="types-bars"
                title="Number of incidences, by type"
                what="How many times each type of injury was reported."
              </ChartGrid>
                how="A longer bar means more incidences. Use the sort buttons to reorder."
                rows={types.map((t) => ({ label: t.label, value: t.n }))}
                max={12}
              />
              </ChartGrid>
              <ChartCard
                id="monthly"
                title="Injuries reported each month"
                what="How many injuries were reported in each month."
                how="Hover the line for the month's count. A busy month can follow a busy fixture run."
                asLine
                rows={months.map((m) => ({ label: m.label, value: m.n }))}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}
