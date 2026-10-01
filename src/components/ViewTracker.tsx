
import { ArticleCard } from '@/components/ArticleCard'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const payload = await getPayloadClient()
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [latest, picks, mostRead] = await Promise.all([
    payload.find({ collection: 'articles', where: publishedWhere(), sort: '-publishedAt', limit: 7, depth: 1 }),
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ isEditorsPick: { equals: true } }]),
      sort: '-publishedAt',
      limit: 5,
      depth: 1,
    }),
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ publishedAt: { greater_than: weekAgo } }]),
      sort: '-views',
      limit: 5,
      depth: 1,
    }),
  ])

  const [lead, ...rest] = latest.docs

  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[250px_1fr_280px]">
      {/* Left: most read this week */}
      <aside className="order-2 lg:order-1">
        <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Most read this week</h3>
        {mostRead.docs.map((a, i) => (
          <div key={a.id} className="flex gap-3">
            <span className="headline pt-3 text-3xl text-neutral-300">{i + 1}</span>
            <div className="flex-1">
              <ArticleCard article={a} variant="compact" />
            </div>
          </div>
        ))}
      </aside>

      {/* Centre: latest news */}
      <section className="order-1 lg:order-2 lg:border-x lg:border-rule lg:px-8">
        {lead ? (
          <>
            <ArticleCard article={lead} variant="lead" />
            {rest.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </>
        ) : (
          <p className="kicker">No published articles yet.</p>
        )}
      </section>

      {/* Right: editor's picks */}
      <aside className="order-3">
        <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Top picks</h3>
        {picks.docs.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </aside>
    </div>
  )
}