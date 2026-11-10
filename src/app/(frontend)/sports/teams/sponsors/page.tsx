/**
 * sports/teams/sponsors/page.tsx
 * Club sponsorship deals from public information, with a source on every deal. CURRENT DEALS: each
 * club's active deals (sponsor, type, category, dates, announced value if public, source). ENDING SOON:
 * active deals ending within 120 days. SPONSORS: sponsors with deals at several clubs (donut) and deal
 * lengths (bars). Status is Active, Upcoming or Expired from the dates; an empty end date is ongoing.
 * Filter by category.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { Donut } from '@/components/Donut'
import { KpiStrip } from '@/components/KpiStrip'
import { getPayloadClient } from '@/lib/articles'
import { daysBetween, nairobiToday } from '@/lib/coachStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Club sponsorship deals',
  description:
    'Who sponsors which club, for how long, and which deals end soon, from information clubs have made public.',
  path: '/sports/teams/sponsors',
})

const CAT: Record<string, string> = {
  betting: 'Betting',
  telecom: 'Telecom',
  banking: 'Bank or finance',
  security: 'Security forces',
  beverage: 'Beverage or brewery',
  media: 'Media',
  government: 'Government or county',
  education: 'Education',
  'kit-maker': 'Kit maker',
  other: 'Other',
}
const TYPE: Record<string, string> = {
  'shirt-front': 'Shirt front',
  'shirt-back': 'Shirt back',
  sleeve: 'Sleeve',
  'kit-supplier': 'Kit supplier',
  'stadium-naming': 'Stadium naming',
  'competition-naming': 'Competition naming',
  'club-partner': 'Club partner',
}
const d10 = (v: unknown) => String(v ?? '').slice(0, 10)
const th = 'py-2 pr-3 text-left'
const pill = (on: boolean) =>
  `kicker whitespace-nowrap border border-ink px-3 py-1 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

export default async function Page({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const all = (
    await payload.find({
      collection: 'sponsorship-deals',
      limit: 3000,
      pagination: false,
      depth: 1,
      sort: 'startDate',
    })
  ).docs as any[]
  const today = nairobiToday()
  const cat = sp.cat && CAT[sp.cat] ? sp.cat : undefined
  const deals = all
    .filter((d) => !cat || d.category === cat)
    .map((d) => {
      const s = d10(d.startDate),
        e = d.endDate ? d10(d.endDate) : null
      const status = s > today ? 'Upcoming' : e && e < today ? 'Expired' : 'Active'
      return {
        d,
        s,
        e,
        status,
        team:
          d.team && typeof d.team === 'object' ? String(d.team.displayName || d.team.name) : '-',
      }
    })
  const active = deals
    .filter((x) => x.status === 'Active')
    .sort((a, b) => a.team.localeCompare(b.team) || a.d.dealType.localeCompare(b.d.dealType))
  const soon = active
    .filter((x) => x.e && daysBetween(today, x.e) <= 120)
    .sort((a, b) => (a.e as string).localeCompare(b.e as string))
  const clubsBy = new Map<string, { label: string; clubs: Set<string> }>()
  for (const x of deals.filter((x) => x.status !== 'Expired')) {
    const k = String(x.d.sponsor).toLowerCase()
    const e = clubsBy.get(k) ?? { label: String(x.d.sponsor), clubs: new Set() }
    e.clubs.add(x.team)
    clubsBy.set(k, e)
  }
  const multi = [...clubsBy.values()]
    .map((v) => ({ label: v.label, value: v.clubs.size }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
  const lengths = deals
    .filter((x) => x.e)
    .map((x) => ({
      label: `${x.team}: ${x.d.sponsor}`,
      value: Math.round(daysBetween(x.s, x.e as string) / 30.4),
      note: `${x.s} to ${x.e} · ${TYPE[x.d.dealType] ?? x.d.dealType}`,
    }))
    .sort((a, b) => b.value - a.value)
  const cats = new Map<string, number>()
  for (const x of active)
    cats.set(
      CAT[x.d.category] ?? x.d.category,
      (cats.get(CAT[x.d.category] ?? x.d.category) ?? 0) + 1,
    )

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Club sponsorship deals
      </h1>
      <p className="mb-4 max-w-2xl text-sm text-neutral-600">
        Built only from deals clubs and sponsors have made public, with the source on every row. A
        deal missing here may simply not be public.
      </p>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/sports/teams/sponsors" className={pill(!cat)}>
          All categories
        </Link>
        {Object.entries(CAT).map(([k, l]) => (
          <Link key={k} href={`/sports/teams/sponsors?cat=${k}`} className={pill(cat === k)}>
            {l}
          </Link>
        ))}
      </div>
      {deals.length === 0 ? (
        <p className="kicker">
          No sponsorship deals recorded yet. Add them in the admin under Scores, Sponsorship deals.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Active deals', value: active.length },
              { label: 'Clubs with a deal', value: new Set(active.map((x) => x.team)).size },
              { label: 'Ending within 120 days', value: soon.length },
              { label: 'Sponsors', value: clubsBy.size },
            ]}
          />
          <ChartCard
            id="current"
            title="Current deals"
            what="Every active deal, by club: sponsor, type, category, dates and the source."
            how="An empty end means the deal is ongoing. Announced values appear only where the club made them public. Click Source to check a deal."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink">
                    <th className={th}>Club</th>
                    <th className={th}>Sponsor</th>
                    <th className={th}>Type</th>
                    <th className={th}>Category</th>
                    <th className={th}>From</th>
                    <th className={th}>Until</th>
                    <th className={th}>Value (KES)</th>
                    <th className={th}>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {active.map((x) => (
                    <tr key={x.d.id} className="border-b border-rule align-top">
                      <td className="py-2 pr-3 font-bold">{x.team}</td>
                      <td className="py-2 pr-3">{x.d.sponsor}</td>
                      <td className="py-2 pr-3">{TYPE[x.d.dealType] ?? x.d.dealType}</td>
                      <td className="py-2 pr-3">{CAT[x.d.category] ?? x.d.category}</td>
                      <td className="whitespace-nowrap py-2 pr-3">{x.s}</td>
                      <td className="whitespace-nowrap py-2 pr-3">{x.e ?? 'Ongoing'}</td>
                      <td className="py-2 pr-3">
                        {x.d.valueKes ? Number(x.d.valueKes).toLocaleString('en-US') : '-'}
                      </td>
                      <td className="py-2 pr-3">
                        <a
                          href={x.d.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline"
                        >
                          {x.d.sourceLabel}
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
          <ChartGrid>
            <ChartCard
              id="soon"
              title="Deals ending within 120 days"
              what="Active deals with an end date in the next 120 days, soonest first."
              how="A club may be about to announce a new sponsor. The note gives the days left."
              rows={soon.map((x) => ({
                label: `${x.team}: ${x.d.sponsor}`,
                value: daysBetween(today, x.e as string),
                note: `ends ${x.e}`,
              }))}
              max={10}
              empty="No active deal ends within 120 days."
            />
            <ChartCard
              id="multi"
              title="Sponsors with several clubs"
              what="How many clubs each sponsor has a current or upcoming deal with."
              how="Hover or tap a slice or a name: the centre shows the count and share."
              kicker="Donut"
            >
              <Donut name="Clubs per sponsor" unit="clubs" segments={multi.slice(0, 8)} />
            </ChartCard>
            <ChartCard
              id="lengths"
              title="How long deals last"
              what="Length in months of deals with an end date."
              how="A longer bar means a longer commitment. Ongoing deals are left out."
              rows={lengths}
              max={10}
              unit=" mo"
              empty="No deal has an end date yet."
            />
            <ChartCard
              id="cats"
              title="Active deals by category"
              what="What kind of sponsor backs clubs."
              how="Hover or tap a slice for its count and share."
              kicker="Donut"
            >
              <Donut
                name="Deals by category"
                unit="deals"
                segments={[...cats.entries()].map(([label, value]) => ({ label, value }))}
              />
            </ChartCard>
          </ChartGrid>
        </>
      )}
    </div>
  )
}
