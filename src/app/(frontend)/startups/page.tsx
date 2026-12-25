import { pageMeta } from '@/lib/seo'
/**
 * startups/page.tsx
 * The public Startup raises page at /startups. A year filter, then one line chart per niche
 * (each startup its own line; click a bubble for investors and source) with a "total raised
 * by startup" sidebar, and finally the explorer that puts every startup in one chart with
 * filters and sorting. Niches with no raises are skipped. Editors also see import links.
 */
import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { toRaiseRow, usdShort, type RaiseRow } from '@/lib/raises'
import { NicheRaiseChart } from '@/components/RaiseChart'
import { RaiseExplorer } from '@/components/RaiseExplorer'
import { AdSlot } from '@/components/AdSlot'
import { PageCharts } from '@/components/PageCharts'
import { STARTUP_TABS, SubTabs } from '@/components/SubTabs'

// Cache the page for 1 hour
export const revalidate = 3600

export const metadata = pageMeta({
  title: 'Startup raises',
  description: 'Funding rounds by niche, with investors and sources.',
  path: '/startups',
})

// THE CACHE MAGIC: Fetch all data and compute the base mapped array ONCE per hour
const getCachedStartupData = unstable_cache(
  async () => {
    const payload = await getPayloadClient()

    const [nichesRes, raisesRes, profilesRes] = await Promise.all([
      payload.find({
        collection: 'startup-niches',
        where: { active: { not_equals: false } },
        sort: 'order',
        limit: 100,
        depth: 0,
      }),
      payload.find({
        collection: 'startup-raises',
        where: { hidden: { not_equals: true } },
        sort: 'date',
        limit: 5000,
        pagination: false,
        depth: 1,
      }),
      payload.find({
        collection: 'startups',
        where: { status: { equals: 'live' } },
        limit: 3000,
        pagination: false,
        depth: 0,
        select: { name: true, slug: true },
      }),
    ])

    const slugOf = new Map<string, string>()
    for (const s of profilesRes.docs as any[]) {
      if (s.slug) slugOf.set(String(s.name).trim().toLowerCase(), String(s.slug))
    }

    const activeSlugs = new Set(nichesRes.docs.map((n) => n.slug || String(n.id)))
    const all = raisesRes.docs
      .map(toRaiseRow)
      .filter((r): r is RaiseRow => !!r && activeSlugs.has(r.nicheSlug))
      .map((r) => ({ ...r, slug: slugOf.get(r.startup.trim().toLowerCase()) }))

    const years = [...new Set(all.map((r) => new Date(r.t).getUTCFullYear()))].sort((a, b) => b - a)

    return { niches: nichesRes.docs, all, years }
  },
  ['startup-raises-overview'],
  { revalidate: 3600, tags: ['startup-raises'] },
)

export default async function StartupsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>
}) {
  const sp = await searchParams
  const user = await getCurrentUser()

  // Fetch from cache (takes ~2ms if hit)
  const { niches, all, years } = await getCachedStartupData()

  // All the filtering below is done in memory and is virtually instant
  const year = years.includes(Number(sp.year)) ? Number(sp.year) : null
  const rows = year ? all.filter((r) => new Date(r.t).getUTCFullYear() === year) : all

  const sections = niches
    .map((n) => ({
      n,
      slug: n.slug || String(n.id),
      rows: rows.filter((r) => r.nicheSlug === (n.slug || String(n.id))),
    }))
    .filter((s) => s.rows.length > 0)

  const total = rows.reduce((a, r) => a + r.amount, 0)
  const startups = new Set(rows.map((r) => r.startup.trim().toLowerCase())).size

  const pill = (active: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${active ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-10">
      <p className="kicker">Data on Investors</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">
        Startup raises
      </h1>
      <p className="mb-2 max-w-2xl text-neutral-700">
        Funding rounds by niche. Click a bubble on any chart to see who invested and where the
        figure comes from.
      </p>
      <p className="kicker mb-4 text-neutral-500">
        Amounts are in US dollars. This feed is continiously updated.
      </p>

      {isEditorOrAdmin(user) && (
        <p className="kicker mb-4">
          Staff:{' '}
          <Link href="/import-raises" className="underline">
            Import CSV
          </Link>{' '}
          ·{' '}
          <Link href="/Kaskazini/collections/startup-raises" className="underline">
            Manage raises
          </Link>
        </p>
      )}

      <SubTabs tabs={STARTUP_TABS} current="overview" label="Startup pages" />
      <AdSlot slot="category-top" />
      <PageCharts page="startups" slot="top" className="mb-8" />

      {years.length > 1 && (
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          <Link href="/startups" className={pill(!year)}>
            All time
          </Link>
          {years.map((y) => (
            <Link key={y} href={`/startups?year=${y}`} className={pill(y === year)}>
              {y}
            </Link>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <p className="kicker mt-6">No raises have been added yet.</p>
      ) : (
        <>
          <p className="headline mb-4 text-4xl">
            {usdShort(total)}{' '}
            <span className="kicker text-neutral-500">
              across {rows.length} raises by {startups} startups
            </span>
          </p>

          <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
            {sections.map((s) => (
              <a key={s.slug} href={`#${s.slug}`} className={pill(false)}>
                {s.n.title}
              </a>
            ))}
            <a href="#all-startups" className={pill(false)}>
              All startups
            </a>
          </div>

          {sections.map((s) => (
            <section
              key={s.slug}
              id={s.slug}
              className="mb-12 scroll-mt-4 border-t-4 border-ink pt-4"
            >
              <h2 className="headline mb-3 text-3xl md:text-4xl">{s.n.title}</h2>
              <NicheRaiseChart rows={s.rows} />
            </section>
          ))}

          <section id="all-startups" className="scroll-mt-4 border-t-4 border-ink pt-4">
            <h2 className="headline mb-1 text-3xl md:text-4xl">All startups</h2>
            <p className="mb-4 text-neutral-700">
              Every startup in one chart. Each bar is split by funding round. Filter by niche, round
              or investor, and click a bar for the details.
            </p>
            <RaiseExplorer
              rows={rows}
              niches={sections.map((s) => ({ slug: s.slug, title: s.n.title }))}
            />
          </section>
        </>
      )}
      <PageCharts page="startups" slot="middle" className="mt-10" />
      <PageCharts page="startups" slot="bottom" className="mt-10" />
    </div>
  )
}
