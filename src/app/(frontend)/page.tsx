/**
 * page.tsx (homepage)
 * The Wired-style homepage: ad banner; three columns (most read, latest news, top picks
 * plus scrolling livescore); quick strip; feature of the week; DATA STORY OF THE WEEK;
 * Our People; category columns; sponsored stories.
 */
import Link from 'next/link'
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { Livescore } from '@/components/Livescore'
import { DataStoryBlock } from '@/components/DataStoryBlock'
import {
  Label,
  ThumbRow,
  TextRow,
  MidCard,
  QuickStrip,
  FeatureBand,
  CategoryColumn,
} from '@/components/HomeBlocks'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'

const NEWS_ONLY = {
  type: { not_in: ['sponsored', 'press-release', 'our-people', 'feature', 'data-story'] },
}

export default async function Home() {
  const payload = await getPayloadClient()
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const [latest, picks, mostRead, feature, dataStory, people, sponsored, cats] = await Promise.all([
    payload.find({
      collection: 'articles',
      where: publishedWhere([NEWS_ONLY]),
      sort: '-publishedAt',
      limit: 9,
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
      where: publishedWhere([{ type: { equals: 'feature' } }]),
      sort: '-publishedAt',
      limit: 1,
      depth: 1,
    }),
    payload.find({
      collection: 'articles',
      where: publishedWhere([{ type: { equals: 'data-story' } }]),
      sort: ['-isDataStoryOfWeek', '-publishedAt'],
      limit: 1,
      depth: 2,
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
    payload.find({
      collection: 'categories',
      where: { and: [{ showInMenu: { equals: true } }, { parent: { exists: false } }] },
      sort: 'menuOrder',
      limit: 3,
    }),
  ])

  // one query per category column (includes sub-categories like Football under Sports)
  const columns = await Promise.all(
    cats.docs.map(async (c) => {
      const kids = await payload.find({
        collection: 'categories',
        where: { parent: { equals: c.id } },
        limit: 50,
      })
      const ids = [c.id, ...kids.docs.map((k) => k.id)]
      const res = await payload.find({
        collection: 'articles',
        where: publishedWhere([{ category: { in: ids } }]),
        sort: '-publishedAt',
        limit: 4,
        depth: 1,
      })
      return { cat: c, articles: res.docs }
    }),
  )

  const [lead, ...others] = latest.docs
  const twoUp = others.slice(0, 2)
  const strip = others.slice(2, 6)

  return (
    <div>
      <AdSlot slot="home-top" />

      {/* Band 1: three columns */}
      <div className="grid gap-8 py-8 lg:grid-cols-[260px_1fr_280px]">
        <aside className="order-2 lg:order-1">
          <Label>Most read this week</Label>
          {mostRead.docs.map((a) => (
            <ThumbRow key={a.id} a={a} />
          ))}
        </aside>

        <section className="order-1 lg:order-2 lg:border-x lg:border-rule lg:px-8">
          {lead ? (
            <>
              <ArticleCard article={lead} variant="lead" />
              {twoUp.length > 0 && (
                <div className="grid gap-6 border-t border-rule pt-5 sm:grid-cols-2">
                  {twoUp.map((a) => (
                    <MidCard key={a.id} a={a} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="kicker">No published articles yet.</p>
          )}
        </section>

        <aside className="order-3">
          <Label>Top picks</Label>
          {picks.docs.map((a) => (
            <TextRow key={a.id} a={a} />
          ))}
          <div className="mt-8">
            <Livescore scroll />
          </div>
          <AdSlot slot="sidebar" />
        </aside>
      </div>

      {/* Band 2: quick strip */}
      <QuickStrip label="Latest" articles={strip} />

      {/* Band 3: full-width feature */}
      <FeatureBand a={feature.docs[0]} label="Feature of the week" />

      {/* Band 4: data story of the week, with an interactive visual */}
      <DataStoryBlock a={dataStory.docs[0]} />

      {/* Band 5: Our People */}
      <FeatureBand a={people.docs[0]} label="Our People" />

      <AdSlot slot="home-middle" />

      {/* Band 6: category columns */}
      <section className="border-t-4 border-ink py-8">
        <div className="grid gap-8 md:grid-cols-3">
          {columns.map(({ cat, articles }) => (
            <CategoryColumn key={cat.id} slug={cat.slug} title={cat.title} articles={articles} />
          ))}
        </div>
      </section>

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
