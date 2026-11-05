/**
 * gate-tracker/page.tsx
 * The Gate collection tracker, one competition at a time (tabs for sport, season and competition, so
 * nothing mixes). Three views. TICKET PRICES: highest, lowest, most common and median regular price,
 * the most common prices as a donut, each team's price range, and regular price across the season for
 * one team and for the top 5 (a free match is 0). FREE ENTRY: teams from most free-entry matches to
 * none, one square per home match. GATE COLLECTION: collections teams reported (share, average, and
 * running total) and an ESTIMATE for teams that recorded only tickets: the lowest ticket price times
 * the tickets recorded. Home matches only; neutral and postponed matches are left out. Reads matches
 * directly. See lib/gateStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { DotRows } from '@/components/DotRows'
import { KpiStrip } from '@/components/KpiStrip'
import { LineChart } from '@/components/LineChart'
import { RangeChart } from '@/components/RangeChart'
import { SubTabs } from '@/components/SubTabs'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import {
  cumulative,
  estimated,
  freeBoard,
  priceDonut,
  priceStats,
  reported,
  rowsOf,
  teamLine,
  teamPrices,
  topLines,
} from '@/lib/gateStats'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Gate collection tracker',
  description:
    'What teams charge for tickets, free-entry matches and the gate collections reported, by competition.',
  path: '/gate-tracker',
})

const VIEWS: [string, string][] = [
  ['prices', 'Ticket prices'],
  ['free', 'Free entry'],
  ['money', 'Gate collection'],
]
const rank = (s: string) =>
  /^football$/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)
const sel = 'border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const k = (n: number | null) => (n === null ? '-' : kesText(n))
const tab = (on: boolean) =>
  `kicker whitespace-nowrap border-b-4 px-3 py-3 ${on ? 'ki-tab-on border-accent font-bold' : 'border-transparent hover:border-rule'}`

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({
      collection: 'competitions',
      where: { and: [{ active: { not_equals: false } }, { showInCharts: { not_equals: false } }] },
      sort: 'name',
      limit: 500,
      depth: 1,
      pagination: false,
    })
  ).docs as any[]

  const sports = [
    ...new Map(comps.filter(sportOf).map((c) => [sportOf(c).slug, sportOf(c)])).values(),
  ].sort((a: any, b: any) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name))
  const sport: any = sports.find((s: any) => s.slug === sp.sport) ?? sports[0]
  const inSport = comps.filter((c) => sportOf(c)?.slug === sport?.slug)
  const seasons = [...new Set(inSport.map((c) => String(c.season ?? '').trim()).filter(Boolean))]
    .sort()
    .reverse()
  const season = seasons.includes(sp.season ?? '') ? sp.season : seasons[0]
  const list = inSport
    .filter((c) => !season || String(c.season ?? '').trim() === season)
    .sort(
      (a, b) => (a.displayOrder ?? 9999) - (b.displayOrder ?? 9999) || a.name.localeCompare(b.name),
    )
  const active = list.find((c) => String(c.id) === sp.comp) ?? list[0]
  const view = VIEWS.some(([v]) => v === sp.view) ? (sp.view as string) : 'prices'

  const raw = active
    ? ((
        await payload.find({
          collection: 'matches',
          where: {
            and: [{ competition: { equals: active.id } }, { hidden: { not_equals: true } }],
          },
          select: {
            kickoff: true,
            homeTeam: true,
            awayTeam: true,
            home: true,
            away: true,
            round: true,
            status: true,
            isNeutral: true,
            freeEntry: true,
            regular: true,
            vip: true,
            vvip: true,
            totalAttendance: true,
            gateCollection: true,
          } as any,
          limit: 5000,
          pagination: false,
          depth: 1,
        })
      ).docs as any[])
    : []
  const rows = rowsOf(raw)
  const teams = [...new Map(rows.map((r) => [r.teamKey, r.team])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  )
  const teamKey = teams.find(([key]) => key === sp.team)?.[0] ?? teams[0]?.[0]

  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      season,
      comp: active ? String(active.id) : undefined,
      view,
      team: sp.team,
      ...p,
    }).forEach(([a, b]) => b && u.set(a, b))
    return `/gate-tracker?${u}`
  }
  const ps = priceStats(rows)
  const ranges = teamPrices(rows)
    .filter((t) => t.min !== null)
    .map((t) => ({
      team: t.team,
      min: t.min as number,
      max: t.max as number,
      mode: t.mode as number,
      n: t.n,
    }))
  const board = freeBoard(rows)
  const freeN = rows.filter((r) => r.free).length
  const rep = reported(rows)
  const est = estimated(rows)
  const repTotal = rep.reduce((a, r) => a + r.total, 0)
  const line = teamKey ? teamLine(rows, teamKey) : null
  const lines = topLines(rows)
  const cum = cumulative(rows)

  return (
    <div className="py-8">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Gate collection tracker
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        What teams charge at the gate, how often entry is free, and the gate collections clubs
        report. Reporting is voluntary, so figures are incomplete and unaudited. Each competition is
        shown on its own.
      </p>

      <nav className="mb-2 flex gap-1 overflow-x-auto" aria-label="Sport">
        {sports.map((s: any) => (
          <Link
            key={s.slug}
            href={q({ sport: s.slug, season: undefined, comp: undefined, team: undefined })}
            className={tab(s.slug === sport?.slug)}
          >
            {s.name}
          </Link>
        ))}
      </nav>
      {seasons.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {seasons.map((s) => (
            <Link
              key={s}
              href={q({ season: s, comp: undefined, team: undefined })}
              className={`kicker border border-ink px-3 py-1 ${s === season ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`}
            >
              {s}
            </Link>
          ))}
        </div>
      )}
      <nav className="mb-4 flex flex-wrap gap-1" aria-label="Competition">
        {list.map((c) => (
          <Link
            key={c.id}
            href={q({ comp: String(c.id), team: undefined })}
            title={c.name}
            className={tab(c.id === active?.id)}
          >
            {shortComp(c.name, c.shortName)}
          </Link>
        ))}
      </nav>
      <SubTabs
        tabs={VIEWS.map(([v, l]) => [v, l, q({ view: v })] as [string, string, string])}
        current={view}
        label="Gate views"
      />

      {!active ? (
        <p className="kicker">No competition is ticked to show on the analysis pages.</p>
      ) : rows.length === 0 ? (
        <p className="kicker">{active.name} has no home matches yet.</p>
      ) : view === 'prices' ? (
        <>
          <KpiStrip
            items={[
              { label: 'Highest regular ticket', value: ps ? k(ps.max) : '-' },
              { label: 'Lowest regular ticket', value: ps ? k(ps.min) : '-' },
              { label: 'Most common price', value: ps ? k(ps.mode) : '-' },
              { label: 'Median price', value: ps ? k(ps.median) : '-' },
            ]}
          />
          {!ps ? (
            <p className="kicker">
              No match here has a regular ticket price yet. Enter prices on the match (Gate and
              tickets tab).
            </p>
          ) : (
            <>
              <ChartCard
                id="common"
                title="Most common regular prices"
                what="How often each regular ticket price was charged in this competition, free matches left out."
                how="Hover or tap a slice or a name: the centre shows its count and share."
                quick={`${k(ps.mode)} is the most common price (${ps.modeN} of ${ps.n} paid matches).`}
                kicker="Donut"
              >
                <Donut
                  segments={priceDonut(rows)}
                  name="Most common regular prices"
                  unit="matches"
                />
              </ChartCard>
              <ChartCard
                id="ranges"
                title="What each team charges"
                what="Each team's lowest to highest regular price this season, with a marker at its most common price."
                how="A long bar means the team's prices vary a lot. A short one means it charges about the same each match. Teams are ordered by their highest price."
                quick={
                  ranges[0]
                    ? `${ranges[0].team} charged the most: up to ${k(ranges[0].max)}.`
                    : undefined
                }
                kicker="Range"
              >
                <RangeChart rows={ranges} />
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Team</th>
                        <th className={th}>Home matches</th>
                        <th className={th}>Free</th>
                        <th className={th}>Lowest</th>
                        <th className={th}>Highest</th>
                        <th className={th}>Most common</th>
                        <th className={th}>Average</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamPrices(rows).map((t) => (
                        <tr key={t.team} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">{t.team}</td>
                          <td className={th}>{t.n}</td>
                          <td className={th}>{t.free}</td>
                          <td className={th}>{k(t.min)}</td>
                          <td className={th}>{k(t.max)}</td>
                          <td className={th}>{k(t.mode)}</td>
                          <td className={th}>{k(t.avg)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ChartCard>
              <ChartCard
                id="team-line"
                title="One team's regular price across the season"
                what="The regular ticket price of each home match, oldest first. A free-entry match drops to 0."
                how="Pick a team below. Hover the line to read each match, its opponent and whether it was free."
                kicker="Trend"
              >
                <form action="/gate-tracker" className="mb-3 flex gap-2">
                  {(['sport', 'season', 'comp', 'view'] as const).map((n) => (
                    <input
                      key={n}
                      type="hidden"
                      name={n}
                      value={
                        ({ sport: sport?.slug, season, comp: active.id, view } as any)[n] ?? ''
                      }
                    />
                  ))}
                  <select
                    name="team"
                    defaultValue={teamKey ?? ''}
                    className={sel}
                    aria-label="Team"
                  >
                    {teams.map(([key, name]) => (
                      <option key={key} value={key}>
                        {name}
                      </option>
                    ))}
                  </select>
                  <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
                    Show
                  </button>
                </form>
                {line && (
                  <LineChart
                    name="Regular ticket price by match"
                    x={line.x}
                    series={[{ name: 'Regular price (KES)', values: line.values }]}
                    notes={line.notes}
                  />
                )}
              </ChartCard>
              <ChartCard
                id="top-lines"
                title="How the top 5 teams' prices move, match by match"
                what="The five teams with the most home matches: their regular price at their 1st, 2nd, 3rd home match and so on. A free match is 0."
                how="Click a team in the legend to hide or show its line. A drop to 0 is a free-entry match."
                kicker="Trend"
              >
                <LineChart
                  name="Regular price, home match by home match"
                  x={lines.x}
                  series={lines.series}
                />
              </ChartCard>
            </>
          )}
        </>
      ) : view === 'free' ? (
        <>
          <KpiStrip
            items={[
              { label: 'Free-entry matches', value: freeN },
              { label: 'Home matches', value: rows.length },
              { label: 'Teams with a free match', value: board.filter((b) => b.free > 0).length },
              { label: 'Teams with none', value: board.filter((b) => b.free === 0).length },
            ]}
          />
          <ChartCard
            id="free-share"
            title="Free entry against paid"
            what="How many home matches in this competition had free entry, and how many charged."
            how="Hover or tap a slice. The centre shows the count and share."
            quick={`${freeN} of ${rows.length} home matches were free entry.`}
            kicker="Donut"
          >
            <Donut
              segments={[
                { label: 'Free entry', value: freeN },
                { label: 'Paid', value: rows.length - freeN },
              ]}
              name="Free entry against paid"
              unit="matches"
            />
          </ChartCard>
          <ChartCard
            id="free-board"
            title="Who lets fans in free: most to none"
            what="One square for each home match of each team. A filled square is a free-entry match. Teams are listed from the most free matches down to those with none."
            how="Hover, tap or press Tab on a square to see which match it is."
            quick={
              board[0] && board[0].free > 0
                ? `${board[0].team} had the most free-entry matches: ${board[0].free} of ${board[0].dots.length}.`
                : 'No team has had a free-entry match.'
            }
            kicker="Match squares"
          >
            <DotRows rows={board} />
          </ChartCard>
        </>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Reported collection', value: repTotal ? k(repTotal) : '-' },
              { label: 'Teams reporting', value: rep.length },
              { label: 'Matches reported', value: rep.reduce((a, r) => a + r.n, 0) },
              {
                label: 'Teams with an estimate only',
                value: est.filter((e) => !rep.some((r) => r.team === e.team)).length,
              },
            ]}
          />
          <ChartCard
            id="rep-share"
            title="Share of reported gate collection"
            what="Each team's share of the total gate collection reported in this competition."
            how="Hover or tap a slice: the centre shows the amount and share. Only matches where the club gave the total count."
            quick={
              rep[0]
                ? `${rep[0].team} reported the most: ${k(rep[0].total)}.`
                : 'No team has reported a gate collection yet.'
            }
            kicker="Donut"
          >
            <Donut
              segments={[
                ...rep.slice(0, 8).map((r) => ({ label: r.team, value: r.total })),
                ...(rep.length > 8
                  ? [{ label: 'Other teams', value: rep.slice(8).reduce((a, r) => a + r.total, 0) }]
                  : []),
              ]}
              name="Share of reported collection"
              unit="KES"
            />
          </ChartCard>
          <ChartCard
            id="rep-avg"
            title="Average gate collection per match"
            what="Each reporting team's average collection per reported home match."
            how="A longer bar means more money per match. Check the match count in the note: a few matches can mislead."
            rows={rep.map((r) => ({
              label: r.team,
              value: r.avg,
              note: `${r.n} matches · total ${k(r.total)} · best ${k(r.max)}`,
            }))}
            unit=" KES"
            empty="No team has reported a gate collection yet."
          />
          <ChartCard
            id="rep-run"
            title="Gate collection building up through the season"
            what="The running total of reported collections for the top 5 reporting teams, match by match."
            how="A steeper line means money coming in faster. Hover to compare teams at the same match number."
            kicker="Trend"
          >
            <LineChart name="Running gate collection" x={cum.x} series={cum.series} unit="" />
          </ChartCard>
          <ChartCard
            id="est"
            title="Estimated gate for teams that record tickets only"
            what="For finished, paid matches with no reported collection: the LOWEST ticket price times the tickets recorded (total attendance, or the tier attended figures)."
            how="This is a floor: if dearer tickets were sold, the real collection is higher. Each team's estimate adds up its matches without a reported total."
            quick={
              est[0]
                ? `${est[0].team}: at least ${k(est[0].total)} from ${est[0].tickets.toLocaleString('en-US')} tickets in ${est[0].n} matches.`
                : 'No match has tickets recorded without a reported collection.'
            }
            rows={est.map((e) => ({
              label: e.team,
              value: e.total,
              note: `${e.n} matches · ${e.tickets.toLocaleString('en-US')} tickets · lowest price ${k(e.lowest)}`,
            }))}
            unit=" KES"
            empty="No match has tickets recorded without a reported collection."
          />
        </>
      )}
    </div>
  )
}
