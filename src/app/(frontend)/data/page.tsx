import { pageMeta } from '@/lib/seo'
/**
 * data/page.tsx
 * The Data storytelling page at /data. The data story of the week leads (with its
 * interactive visual), followed by every other published data story.
 */
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { DataStoryBlock } from '@/components/DataStoryBlock'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Data stories',
  description: 'Stories that use data to paint an accurate picture.',
  path: '/data',
})

export default async function DataPage() {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ type: { equals: 'data-story' } }]),
    sort: ['-isDataStoryOfWeek', '-publishedAt'],
    limit: 24,
    depth: 2,
  })
  const [lead, ...rest] = res.docs

  return (
    <div className="py-10">
      <p className="kicker">Mtaa Kaskaskazini Data lead storytelling</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">Data stories</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">Real Life Insights</p>
      <AdSlot slot="category-top" />

      {lead ? (
        <DataStoryBlock
          a={lead}
          label={lead.isDataStoryOfWeek ? 'Data story of the week' : 'Latest data story'}
        />
      ) : (
        <p className="kicker">No data stories yet.</p>
      )}

      {rest.length > 0 && (
        <section className="border-t border-rule pt-6">
          <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">
            More data stories
          </h2>
          <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

