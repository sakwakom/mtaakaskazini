/**
 * gate-tracker/page.tsx
 * The Gate collection tracker, one competition at a time (tabs for sport, season and competition).
 * TICKET PRICES: regular and VIP boxes (highest, lowest, most common, median, with the clubs), most
 * common prices as a donut, each team's Regular, VIP and VVIP ranges, and regular price for EVERY team
 * by date and home match by home match, with chips to hide or show teams. FREE ENTRY: teams from most
 * free matches to none. GATE COLLECTION: reported collections, the running total for every reporting
 * team, and an ESTIMATE for paid matches with no reported collection (lowest ticket price times
 * tickets sold). Home matches only. See lib/gateStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { Donut } from '@/components/Donut'
import { DotRows } from '@/components/DotRows'
import { KpiStrip } from '@/components/KpiStrip'
import { PageCharts } from '@/components/PageCharts'
import { SubTabs } from '@/components/SubTabs'
import { TeamLines } from '@/components/TeamLines'
import { TierRanges } from '@/components/TierRanges'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import {
  allLines,
  cumulative,
  estimateGaps,
  estimated,
  freeBoard,
  priceDonut,
  priceStats,
  reported,
  rowsOf,
  teamPrices,
  teamTiers,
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
  /^football/i.test(s) ? 0 : /rugby/i.test(s) ? 1 : /basket/i.test(s) ? 2 : 3
const sportOf = (c: any) => (c.sport && typeof c.sport === 'object' ? c.sport : null)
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
          limit: 5000,
          pagination: false,
          depth: 1,
        })
      ).docs as any[])
    : []
  const rows = rowsOf(raw)
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sport?.slug,
      season,
      comp: active ? String(active.id) : undefined,
      view,
      ...p,
    }).forEach(([a, b]) => b && u.set(a, b))
    return `/gate-tracker?${u}`
  }
  const ps = priceStats(rows),
    vs = priceStats(rows, 'vip')
  const tiers = teamTiers(rows)
  const board = freeBoard(rows)
  const freeN = rows.filter((r) => r.free).length
  const rep = reported(rows),
    est = estimated(rows),
    gaps = estimateGaps(rows)
  const repTotal = rep.reduce((a, r) => a + r.total, 0)
  const byDate = allLines(rows, 'date'),
    byMatch = allLines(rows, 'match'),
    cum = cumulative(rows)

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
            href={q({ sport: s.slug, season: undefined, comp: undefined })}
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
              href={q({ season: s, comp: undefined })}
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
            href={q({ comp: String(c.id) })}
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
      <PageCharts page="gate-tracker" slot="top" className="mb-6" />

      {!active ? (
        <p className="kicker">No competition is ticked to show on the analysis pages.</p>
      ) : rows.length === 0 ? (
        <p className="kicker">{active.name} has no home matches yet.</p>
      ) : view === 'prices' ? (
        <>
          <KpiStrip
            items={[
              {
                label: 'Highest regular ticket',
                value: ps ? k(ps.max) : '-',
                hint: ps?.maxTeams.join(', '),
              },
              {
                label: 'Lowest regular ticket',
                value: ps ? k(ps.min) : '-',
                hint: ps?.minTeams.join(', '),
              },
              {
                label: 'Most common price',
                value: ps ? k(ps.mode) : '-',
                hint: ps ? `${ps.modeN} matches` : undefined,
              },
              { label: 'Median price', value: ps ? k(ps.median) : '-' },
            ]}
          />
          <KpiStrip
            items={[
              {
                label: 'Highest VIP ticket',
                value: vs ? k(vs.max) : '-',
                hint: vs ? vs.maxTeams.join(', ') : 'No VIP tickets recorded',
              },
              {
                label: 'Lowest VIP ticket',
                value: vs ? k(vs.min) : '-',
                hint: vs ? vs.minTeams.join(', ') : undefined,
              },
              {
                label: 'Most common VIP price',
                value: vs ? k(vs.mode) : '-',
                hint: vs ? `${vs.modeN} matches` : undefined,
              },
              { label: 'Median VIP price', value: vs ? k(vs.median) : '-' },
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
                title="What each team charges: Regular, VIP and VVIP"
                what="Each team's lowest to highest price for each ticket tier this season, with a marker at the most common price. A note shows when a club has no tickets of a tier at all."
                how="A long bar means prices vary a lot; a short one means about the same each match. Teams are ordered by their highest regular price."
                quick={
                  tiers[0]?.regular
                    ? `${tiers[0].team} charged the most: up to ${k(tiers[0].regular.max)}.`
                    : undefined
                }
                kicker="Range"
              >
                <TierRanges rows={tiers} />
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
              <ChartGrid>
              <ChartCard
                id="lines-date"
                title="Regular ticket price across the season, all teams"
                what="Every team's regular ticket price at each of its home matches, by date. A free-entry match drops to 0."
                how="Use the chips to hide or show teams, or the buttons for the top 5 or bottom 3 by average price. Hover the chart to compare teams on one date."
                kicker="Trend"
              >
                <TeamLines name="Regular price by date" x={byDate.x} series={byDate.series} />
              </ChartCard>
              <ChartCard
                id="lines-match"
                title="Regular price, home match by home match, all teams"
                what="Each team's regular price at its 1st, 2nd, 3rd home match and so on, so teams with different fixture dates line up. A free match is 0."
                how="Hide or show teams with the chips, or use Top 5 or Bottom 3. A drop to 0 is a free-entry match."
                kicker="Trend"
              >
                <TeamLines
                  name="Regular price by home match"
                  x={byMatch.x}
                  series={byMatch.series}
                />
              </ChartCard>
              </ChartGrid>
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
            what="One square for each home match of each team. A filled square is a free-entry match. Teams run from the most free matches down to none."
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
          <ChartGrid>
          <ChartCard
            id="rep-share"
            title="Share of reported gate collection"
            what="Each team's share of the total gate collection reported in this competition."
            how="Hover or tap a slice: the centre shows the amount and share."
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
            how="A longer bar means more money per match. Check the match count in the note."
            rows={rep.map((r) => ({
              label: r.team,
              value: r.avg,
              note: `${r.n} matches · total ${k(r.total)} · best ${k(r.max)}`,
            }))}
            unit=" KES"
            empty="No team has reported a gate collection yet."
          />
          </ChartGrid>
          <ChartCard
            id="rep-run"
            title="Gate collection building up through the season, all reporting teams"
            what="The running total of reported collections for every reporting team, match by match."
            how="A steeper line means money coming in faster. Hide or show teams with the chips, or use Top 5 or Bottom 3 by total collected."
            kicker="Trend"
          >
            <TeamLines
              name="Running gate collection"
              x={cum.x}
              series={cum.series}
              scoreLabel="total collected"
            />
          </ChartCard>
          <ChartCard
            id="est"
            title="Estimated gate for paid matches with no reported collection"
            what="For paid matches where the club gave no collection: the LOWEST ticket price of the match times the tickets sold. It is a floor, because dearer tickets would add to it."
            how="Each team's estimate adds up its matches that qualify. The note under the chart says how many could not be estimated and why."
            quick={
              est[0]
                ? `${est[0].team}: at least ${k(est[0].total)} from ${est[0].tickets.toLocaleString('en-US')} tickets in ${est[0].n} matches.`
                : 'No paid match without a reported collection has a tickets-sold figure yet.'
            }
            rows={est.map((e) => ({
              label: e.team,
              value: e.total,
              note: `${e.n} matches · ${e.tickets.toLocaleString('en-US')} tickets · lowest price ${k(e.lowest)}`,
            }))}
            unit=" KES"
            empty="No paid match without a reported collection has a tickets-sold figure yet."
          >
            <p className="kicker mt-2 text-neutral-500">
              {gaps.paid} paid matches have no reported collection. {gaps.noTickets} of them have no
              tickets-sold figure and {gaps.noPrice} have no ticket price, so they cannot be
              estimated.
            </p>
          </ChartCard>
        </>
      )}
      <PageCharts page="gate-tracker" slot="middle" className="mt-8" />
      <PageCharts page="gate-tracker" slot="bottom" className="mt-8" />
    </div>
  )
}
