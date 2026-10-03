import Link from 'next/link'
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { Livescore } from '@/components/Livescore'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const payload = await getPayloadClient()
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [latest, picks, mostRead, people, sponsored] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ type: { not_in: ['sponsored', 'press-release', 'our-people'] } }]),
      sort: '-publishedAt',
      limit: 7,
      depth: 1,
    }),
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
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ type: { equals: 'our-people' } }]),
      sort: '-publishedAt',
      limit: 1,
      depth: 1,
    }),
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ type: { equals: 'sponsored' } }]),
      sort: '-publishedAt',
      limit: 3,
      depth: 1,
    }),
  ])

  const [lead, ...rest] = latest.docs
  const person = people.docs[0]
  const personImg =
    person && typeof person.heroImage === 'object' && person.heroImage ? person.heroImage.url : null

  return (
    <div>
      <AdSlot slot="home-top" />

      <div className="grid gap-8 py-8 lg:grid-cols-[250px_1fr_280px]">
        {/* Left: most read this week */}
        <aside className="order-2 lg:order-1">
          <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">
            Most read this week
          </h3>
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

        {/* Right: editor's picks + ad */}
        <aside className="order-3">
          <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Top picks</h3>
          {picks.docs.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
          <div className="mt-8">
            <Livescore scroll />
          </div>
          <AdSlot slot="sidebar" />
        </aside>
      </div>

      {/* Our People */}
      {person && (
        <section className="border-t-4 border-ink py-8">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="kicker bg-ink px-2 py-1 text-white">Our People</h3>
            <Link href="/section/our-people" className="kicker hover:underline">
              All people stories →
            </Link>
          </div>
          <div className="grid items-center gap-6 md:grid-cols-2">
            {personImg && (
              <Link href={`/article/${person.slug}`}>
                <img
                  src={personImg}
                  alt={person.title}
                  className="aspect-[16/10] w-full object-cover"
                />
              </Link>
            )}
            <div>
              <Link href={`/article/${person.slug}`}>
                <h2 className="headline text-4xl hover:underline md:text-5xl">{person.title}</h2>
              </Link>
              {person.excerpt && <p className="mt-3 text-lg text-neutral-700">{person.excerpt}</p>}
            </div>
          </div>
        </section>
      )}

      <AdSlot slot="home-middle" />

      {/* Sponsored */}
      {sponsored.docs.length > 0 && (
        <section className="border-t border-rule py-8">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="kicker bg-neutral-200 px-2 py-1">Sponsored stories</h3>
            <Link href="/section/sponsored" className="kicker hover:underline">
              More →
            </Link>
          </div>
          <div className="grid gap-x-8 md:grid-cols-3">
            {sponsored.docs.map((a) => (
              <div key={a.id}>
                <p className="kicker pt-3 text-neutral-500">
                  Sponsored{a.sponsor?.name ? ` by ${a.sponsor.name}` : ''}
                </p>
                <ArticleCard article={a} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
