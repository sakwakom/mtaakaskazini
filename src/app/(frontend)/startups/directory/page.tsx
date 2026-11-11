/**
 * startups/directory/page.tsx
 * The startup directory: every live profile in one query table (search; swatch filters for sector, stage,
 * country, team size and Seeking funding; funding and founded ranges). Investors can filter to startups
 * looking for funding. Total funding is summed from the startup-raises with the same name.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { FacetTable, type FRow } from '@/components/FacetTable'
import { KpiStrip } from '@/components/KpiStrip'
import { STARTUP_TABS, SubTabs } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { ROUNDS, usdShort } from '@/lib/raises'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Startup directory',
  description:
    'Find startups by sector, stage, country and size, and see which are looking for funding.',
  path: '/startups/directory',
})
const label = (v?: string | null) => ROUNDS.find((r) => r.value === v)?.label ?? v ?? '-'

export default async function Page() {
  const payload = await getPayloadClient()
  const [res, raises] = await Promise.all([
    payload.find({
      collection: 'startups',
      where: { status: { equals: 'live' } },
      sort: 'name',
      limit: 3000,
      pagination: false,
      depth: 1,
    }),
    payload.find({
      collection: 'startup-raises',
      where: { hidden: { not_equals: true } },
      limit: 5000,
      pagination: false,
      depth: 0,
    }),
  ])
  const sum = new Map<string, { total: number; latest: number; stage: string }>()
  for (const r of raises.docs as any[]) {
    const k = String(r.startup).trim().toLowerCase(),
      t = Date.parse(r.date)
    const e = sum.get(k) ?? { total: 0, latest: 0, stage: '' }
    e.total += Number(r.amount) || 0
    if (t > e.latest) {
      e.latest = t
      e.stage = String(r.round)
    }
    sum.set(k, e)
  }
  const docs = res.docs as any[]
  const rows: FRow[] = docs.map((s) => {
    const f = sum.get(String(s.name).trim().toLowerCase())
    const stage = f ? label(f.stage) : s.bootstrapped ? 'Bootstrapped' : label(s.stage)
    const niche = s.niche && typeof s.niche === 'object' ? String(s.niche.title) : ''
    return {
      id: s.id,
      href: `/startups/${s.slug}`,
      cells: {
        name: s.name,
        sector: niche || '-',
        stage,
        country: s.country || '-',
        funding: f?.total ? usdShort(f.total) : '-',
        founded: s.foundedYear ?? '-',
        seeking: s.seeking ? 'Yes' : '',
      },
      facets: {
        sector: niche,
        stage,
        ...(s.country ? { country: s.country } : {}),
        ...(s.teamSize ? { size: s.teamSize } : {}),
        ...(s.seeking ? { seeking: 'Seeking funding' } : {}),
      },
      text: `${s.name} ${s.tagline ?? ''} ${niche} ${s.country ?? ''} ${(s.founders ?? []).map((x: any) => x.name).join(' ')}`.toLowerCase(),
      num: { funding: f?.total ?? 0, founded: s.foundedYear ?? null },
    }
  })
  return (
    <div className="py-8">
      <p className="kicker">Data on Investors</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Startup directory
      </h1>
      <SubTabs tabs={STARTUP_TABS} current="directory" label="Startup pages" />
      <p className="mb-4 flex flex-wrap gap-4 text-sm">
        <Link
          href="/startups/list-yours"
          className="kicker bg-ink px-4 py-2 text-white hover:bg-accent"
        >
          List your startup
        </Link>
        <span className="self-center text-neutral-600">
          Investors: tick <strong>Seeking funding</strong> to see startups open to investment.
        </span>
      </p>
      {rows.length === 0 ? (
        <p className="kicker">No startup profiles yet.</p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Startups', value: rows.length },
              { label: 'Seeking funding', value: docs.filter((s) => s.seeking).length },
              { label: 'Bootstrapped', value: docs.filter((s) => s.bootstrapped).length },
              {
                label: 'Countries',
                value: new Set(docs.map((s) => s.country).filter(Boolean)).size,
              },
            ]}
          />
          <ChartCard
            title="Find a startup"
            what="Every live profile. Click a name to open its profile."
            how="Use the swatches and the search box. Funding is the total of the rounds we have on record."
          >
            <FacetTable
              rows={rows}
              searchHint="Search name, sector, country or founder"
              columns={[
                { key: 'name', label: 'Startup' },
                { key: 'sector', label: 'Sector' },
                { key: 'stage', label: 'Stage' },
                { key: 'country', label: 'Country' },
                { key: 'funding', label: 'Funding', right: true },
                { key: 'founded', label: 'Founded' },
                { key: 'seeking', label: 'Seeking' },
              ]}
              facets={[
                { key: 'seeking', label: 'Investment' },
                { key: 'sector', label: 'Sector' },
                { key: 'stage', label: 'Stage' },
                { key: 'country', label: 'Country' },
                { key: 'size', label: 'Team size' },
              ]}
              ranges={[
                { key: 'funding', label: 'Funding (USD)' },
                { key: 'founded', label: 'Founded' },
              ]}
            />
          </ChartCard>
        </>
      )}
    </div>
  )
}
