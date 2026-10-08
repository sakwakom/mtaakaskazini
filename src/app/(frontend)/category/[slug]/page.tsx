import { notFound } from 'next/navigation'
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { Livescore } from '@/components/Livescore'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { permanentRedirect } from 'next/navigation'
import { sectionHrefFor, sectionOf } from '@/lib/sections'

export const dynamic = 'force-dynamic'

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()

  const { docs: cats } = await payload.find({
    collection: 'categories',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 1,
  })
  const category = cats[0]
  if (!category) notFound()
  const catParent = typeof category.parent === 'object' ? category.parent : null
  const rootKey = sectionOf([category.slug, catParent?.slug])
  if (rootKey) permanentRedirect(sectionHrefFor(rootKey, category.slug))
  const children = await payload.find({
    collection: 'categories',
    where: { parent: { equals: category.id } },
    limit: 50,
  })
  const ids = [category.id, ...children.docs.map((c) => c.id)]

  const articles = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ or: [{ category: { in: ids } }, { extraCategories: { in: ids } }] }]),
    sort: '-publishedAt',
    limit: 20,
    depth: 1,
  })

  const parent = typeof category.parent === 'object' ? category.parent : null
  const withScores = !!(category.showLivescore || parent?.showLivescore)

  return (
    <div className="py-10">
      <p className="kicker">Category</p>
      <h1 className="headline mb-6 border-b border-ink pb-4 text-6xl">{category.title}</h1>
      <AdSlot slot="category-top" />

      <div className={withScores ? 'grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]' : ''}>
        <div>
          <div className={`grid gap-x-8 md:grid-cols-2 ${withScores ? '' : 'lg:grid-cols-3'}`}>
            {articles.docs.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
          {articles.docs.length === 0 && <p className="kicker">No stories here yet.</p>}
        </div>
        {withScores && (
          <div className="lg:sticky lg:top-4 lg:self-start lg:border-l lg:border-rule lg:pl-6">
            <Livescore scroll />
          </div>
        )}
      </div>
    </div>
  )
}
