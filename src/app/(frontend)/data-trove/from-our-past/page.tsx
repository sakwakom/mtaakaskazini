/**
 * data-trove/from-our-past/page.tsx
 * "From Our Past": historical Kenya data charts. Category chips (?cat=slug) filter the grid;
 * each chart opens enlarged and interactive when clicked. Shows charts whose Visual has a
 * "From Our Past category" (active categories only).
 */
import Link from 'next/link'
import { AdSlot } from '@/components/AdSlot'
import { PastGrid } from '@/components/PastGrid'
import { VisualBlock } from '@/components/VisualBlock'
import { VisualThumb } from '@/components/VisualThumb'
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function FromOurPast({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>
}) {
  const { cat } = await searchParams
  const payload = await getPayloadClient()
  const cats = (
    await payload.find({
      collection: 'past-categories',
      where: { active: { not_equals: false } },
      sort: 'order',
      limit: 100,
      depth: 0,
    })
  ).docs
  const current = cats.find((c) => c.slug === cat)
  const ids = current ? [current.id] : cats.map((c) => c.id)
  const docs = ids.length
    ? (
        await payload.find({
          collection: 'visuals',
          where: { pastCategory: { in: ids } },
          sort: '-createdAt',
          limit: 60,
          depth: 1,
        })
      ).docs
    : []

  const items = docs.map((v) => ({
    id: v.id,
    title: v.title,
    category: typeof v.pastCategory === 'object' && v.pastCategory ? v.pastCategory.title : '',
    source: v.source ?? null,
    thumb: <VisualThumb visual={v} />,
    full: <VisualBlock visual={v} />,
  }))

  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">From Our Past</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Historical Kenya data in charts. Click a chart to enlarge it and explore the numbers.
      </p>
      <AdSlot slot="category-top" />

      <div className="mb-6 flex flex-wrap gap-2">
        <Link href="/data-trove/from-our-past" className={chip(!current)}>
          All
        </Link>
        {cats.map((c) => (
          <Link
            key={c.id}
            href={`/data-trove/from-our-past?cat=${c.slug}`}
            className={chip(current?.id === c.id)}
          >
            {c.title}
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="kicker">No charts here yet.</p>
      ) : (
        <PastGrid items={items} />
      )}
    </div>
  )
}
