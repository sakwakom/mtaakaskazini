/**
 * startups/analysis/page.tsx
 * Startup raises analysis in four tabs. FUNDING TREND: candlestick with deal volume by month. STAGES AND
 * SECTORS: a funnel of startups reaching each stage, a donut of capital by sector with a live centre
 * total, and sparkline cards for the top sectors. INVESTORS: ranked by disclosed capital with a
 * quarterly sparkline. EXPLORER: a query builder opening matching raises in a popup. Amounts
 * are US dollars; hidden raises are left out. See lib/raiseStats.ts.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Candles } from '@/components/Candles'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { FacetTable, type FRow } from '@/components/FacetTable'
import { Funnel } from '@/components/Funnel'
import { KpiStrip } from '@/components/KpiStrip'
import { RankedSpark } from '@/components/RankedSpark'
import { SparkCards } from '@/components/SparkCards'
import { STARTUP_TABS, SubTabs } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { ROUNDS, usdShort } from '@/lib/raises'
import { candles, funnel, investors, monthsBack, sectors, toRaises } from '@/lib/raiseStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Startup raises analysis',
  description:
    'Funding by month, stage and sector, the most active investors, and an explorer to query every raise.',
  path: '/startups/analysis',
})

const roundName = (v: string) => ROUNDS.find((r) => r.value === v)?.label ?? v
const isUndisclosed = (r: any) => Boolean(r.hidden || r.hideAmount)

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const sp = await searchParams
  const view = ['stages', 'investors', 'explorer'].includes(sp.view ?? '')
    ? (sp.view as string)
    : 'funding'
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'startup-raises',
    where: { hidden: { not_equals: true } },
    sort: 'date',
    limit: 5000,
    pagination: false,
    depth: 1,
  })
  const rows = toRaises(res.docs as any[])
  const total = rows.reduce((n, r) => n + (isUndisclosed(r) ? 0 : r.amount), 0)
  const names = new Set(rows.map((r) => r.startup.toLowerCase()))
  const biggest = [...rows].filter((r) => !isUndisclosed(r)).sort((a, b) => b.amount - a.amount)[0]

  const cs = candles(rows)
  const fn = funnel(rows).filter((s) => s.n > 0)
  const sec = sectors(rows)
  const months = monthsBack(rows, 12)
  const topSec = sec.slice(0, 8)
  const inv = investors(rows)

  const table: FRow[] = rows
    .slice()
    .reverse()
    .map((r) => {
      const undisclosed = isUndisclosed(r)
      return {
        id: r.id,
        cells: {
          startup: r.startup,
          sector: r.niche,
          round: roundName(r.round),
          amount: undisclosed ? 'Amount undisclosed' : usdShort(r.amount),
          date: new Date(r.t).toISOString().slice(0, 10),
          country: r.country || '-',
          investors:
            r.investors
              .filter((i) => i.lead)
              .map((i) => i.name)
              .join(', ') ||
            r.investors
              .slice(0, 2)
              .map((i) => i.name)
              .join(', ') ||
            '-',
        },
        facets: {
          sector: r.niche,
          round: roundName(r.round),
          ...(r.country ? { country: r.country } : {}),
        },
        text: `${r.startup} ${r.niche} ${r.country} ${r.investors.map((i) => i.name).join(' ')}`.toLowerCase(),
        num: { amount: undisclosed ? 0 : r.amount },
      }
    })

  return (
    <div className="py-8">
      <p className="kicker">Data on Investors</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Startup raises analysis
      </h1>
      <SubTabs tabs={STARTUP_TABS} current={view} label="Startup pages" />
      {rows.length === 0 ? (
        <p className="kicker">No raises have been added yet.</p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Raised in total', value: usdShort(total) },
              { label: 'Raises', value: rows.length },
              { label: 'Startups', value: names.size },
              { label: 'Largest raise', value: biggest ? usdShort(biggest.amount) : '-' },
            ]}
          />
          {view === 'funding' && (
            <ChartCard
              id="candles"
              title="Funding by month: sizes and deal volume"
              what="One candle per month with raises. The body runs from the first raise of the month to the last; the thin line from the smallest to the largest. The bars below are the number of deals."
              how="Green means the month's last raise was larger than its first, red smaller. A tall wick means very different raise sizes in that month. Tap a candle or bar to open its figures in a popup."
              quick={
                cs.length
                  ? `${cs.reduce((a, b) => (b.total > a.total ? b : a)).month} was the biggest month: ${usdShort(cs.reduce((a, b) => (b.total > a.total ? b : a)).total)}.`
                  : undefined
              }
              kicker="Candlestick"
            >
              <Candles candles={cs} />
              <p className="kicker mt-2 text-neutral-500">
                Months with no raise are left out. Amounts are US dollars.
              </p>
            </ChartCard>
          )}
          {view === 'stages' && (
            <>
              <ChartCard
                id="funnel"
                title="How many startups reach each stage"
                what="The number of different startups that raised at each stage, from pre-seed to series D and later."
                how="Each step shows the drop-off from the one above. A startup counts at every stage it raised in, so a big drop means few startups get that far in this data."
                kicker="Funnel"
              >
                {fn.length ? (
                  <Funnel stages={fn.map((s) => ({ label: roundName(s.stage), value: s.n }))} />
                ) : (
                  <p className="text-sm">No raises with a stage yet.</p>
                )}
              </ChartCard>
              <ChartCard
                id="sector-donut"
                title="Capital by sector"
                what="How the money raised splits between sectors, in millions of US dollars."
                how="Hover or tap a slice or a name: the centre shows its amount and share."
                quick={
                  sec[0] ? `${sec[0].label} raised the most: ${usdShort(sec[0].value)}.` : undefined
                }
                kicker="Donut"
              >
                <Donut
                  name="Capital by sector"
                  unit="$M"
                  segments={sec.map((s) => ({
                    label: s.label,
                    value: Math.round(s.value / 1e5) / 10,
                  }))}
                />
              </ChartCard>
              <ChartCard
                id="sector-spark"
                title="Deals per month in the top sectors"
                what="A small line for each of the eight biggest sectors showing deals over the last 12 months with data."
                how="Click a card to open its detail: every month as a bar, the busiest month and the change from last month."
                kicker="Sparklines"
              >
                <SparkCards
                  name="Sectors"
                  months={months}
                  items={topSec.map((s) => ({
                    label: s.label,
                    values: months.map(
                      (m) =>
                        rows.filter(
                          (r) =>
                            r.niche === s.label && new Date(r.t).toISOString().slice(0, 7) === m,
                        ).length,
                    ),
                    note: `${usdShort(s.value)} raised in ${s.deals} deals.`,
                  }))}
                />
              </ChartCard>
            </>
          )}
          {view === 'investors' && (
            <ChartCard
              id="investors"
              title="Most active investors"
              what="Investors ranked by the disclosed amount they put in. The line shows their deals per quarter over the last 8 quarters."
              how="The bar is their total against the leader. Many investors do not disclose amounts, so the ranking is a floor: the detail line gives deals and how many they led."
              quick={
                inv.rows[0]
                  ? `${inv.rows[0].name} leads with ${usdShort(inv.rows[0].total)} across ${inv.rows[0].deals} deals.`
                  : undefined
              }
              kicker="Ranked list"
            >
              <RankedSpark
                periods={inv.quarters}
                rows={inv.rows.map((r) => ({
                  label: r.name,
                  total: r.total,
                  totalText: r.total ? usdShort(r.total) : 'n/d',
                  detail: `${r.deals} deals · ${r.leads} led`,
                  values: r.q,
                }))}
              />
            </ChartCard>
          )}
          {view === 'explorer' && (
            <ChartCard
              id="explorer"
              title="Query every raise"
              what="Build a query with the swatches, the search box and the amount range, then view matching raises in a popup."
              how="Choose Match all to require every chosen filter, or Match any to widen it. Click a column header inside the popup to sort."
            >
              <FacetTable
                rows={table}
                searchHint="Search startup, sector, investor or country"
                columns={[
                  { key: 'startup', label: 'Startup' },
                  { key: 'sector', label: 'Sector' },
                  { key: 'round', label: 'Round' },
                  { key: 'amount', label: 'Amount', right: true },
                  { key: 'date', label: 'Date' },
                  { key: 'country', label: 'Country' },
                  { key: 'investors', label: 'Investors' },
                ]}
                facets={[
                  { key: 'sector', label: 'Sector' },
                  { key: 'round', label: 'Round' },
                  { key: 'country', label: 'Country' },
                ]}
                ranges={[{ key: 'amount', label: 'Amount (USD)' }]}
                openInPopup
              />
            </ChartCard>
          )}
        </>
      )}
    </div>
  )
}
