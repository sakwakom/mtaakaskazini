import { pageMeta } from '@/lib/seo'
/**
 * features/page.tsx
 * /features: long-form stories from Our Stories, The Tech Story and The Sports Feature,
 * merged and newest first, in a Wired-style grid: one big lead with two stories beside it,
 * a four-across grid, then a Juu ya Mawe band (the interviews), then the rest of the grid.
 * Juu ya Mawe stories are kept out of the main grid so they are not shown twice.
 */
import Link from 'next/link'
import { AdSlot } from '@/components/AdSlot'
import { ArticleCard } from '@/components/ArticleCard'
import { Label, MidCard } from '@/components/HomeBlocks'
import { articlesIn, latestIn, scope, scopeBySlug } from '@/lib/sectionData'

export const dynamic = 'force-dynamic'
const PAGE = 15
export const metadata = pageMeta({
  title: 'Features',
  description: 'Long reads on sports, tech and the people behind them.',
  path: '/features',
})
export default async function FeaturesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)

  const [os, tt, sf, jm] = await Promise.all([
    scope('our-stories'),
    scopeBySlug('the-tech-story'),
    scopeBySlug('the-sports-feature'),
    scopeBySlug('juu-ya-mawe'),
  ])
  const jmIds = jm?.ids ?? []
  const mainIds = [
    ...(os?.ids ?? []).filter((id) => !jmIds.includes(id)),
    ...(tt?.ids ?? []),
    ...(sf?.ids ?? []),
  ]

  const [res, interviews] = await Promise.all([
    articlesIn(mainIds, page, PAGE),
    page === 1 && jm ? latestIn(jm.ids, 4) : Promise.resolve([]),
  ])
  const docs = res.docs as any[]
  const first = page === 1
  const lead = first ? docs[0] : null
  const side = first ? docs.slice(1, 3) : []
  const rest = first ? docs.slice(3) : docs
  const grid1 = first ? rest.slice(0, 8) : rest
  const grid2 = first ? rest.slice(8) : []

  return (
    <div className="py-8">
      <p className="kicker">Long reads</p>
      <h1 className="headline mb-4 border-b border-ink pb-4 text-5xl md:text-6xl">Features</h1>
      <AdSlot slot="category-top" />

      {docs.length === 0 && <p className="kicker">Nobody is Juu Ya Mawe yet.</p>}

      {lead && (
        <div className="mb-8 grid gap-8 lg:grid-cols-[2fr_1fr]">
          <ArticleCard article={lead} variant="lead" />
          <div className="grid content-start gap-6">
            {side.map((a) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </div>
      )}

      {grid1.length > 0 && (
        <section className="border-t-4 border-ink pt-4">
          <Label>Latest</Label>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {grid1.map((a) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}

      {interviews.length > 0 && (
        <section className="mt-10 border-t-4 border-ink pt-4">
          <div className="mb-3 flex items-baseline justify-between">
            <Label>Juu ya Mawe</Label>
            <Link href="/our-stories/juu-ya-mawe" className="kicker hover:underline">
              All interviews â†’
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {interviews.map((a: any) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}

      {grid2.length > 0 && (
        <section className="mt-10 border-t-4 border-ink pt-4">
          <Label>More features</Label>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {grid2.map((a) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-8 flex gap-2">
        {res.hasPrevPage && (
          <Link
            href={page === 2 ? '/features' : `/features?page=${page - 1}`}
            className="kicker border border-ink px-3 py-2"
          >
            Newer
          </Link>
        )}
        {res.hasNextPage && (
          <Link href={`/features?page=${page + 1}`} className="kicker border border-ink px-3 py-2">
            Older
          </Link>
        )}
      </div>
    </div>
  )
}

