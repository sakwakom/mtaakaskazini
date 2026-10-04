/**
 * tag/[slug]/page.tsx
 * The page for one tag: lists every published story carrying that tag.
 */
import { notFound } from 'next/navigation'
import { ArticleCard } from '@/components/ArticleCard'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()

  const { docs } = await payload.find({
    collection: 'tags',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
  })
  const tag = docs[0]
  if (!tag) notFound()

  const articles = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ tags: { in: [tag.id] } }]),
    sort: '-publishedAt',
    limit: 30,
    depth: 1,
  })

  return (
    <div className="py-10">
      <p className="kicker">Tag</p>
      <h1 className="headline mb-6 border-b border-ink pb-4 text-5xl md:text-6xl">{tag.title}</h1>
      <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
        {articles.docs.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      {articles.docs.length === 0 && <p className="kicker">No stories with this tag yet.</p>}
    </div>
  )
}
