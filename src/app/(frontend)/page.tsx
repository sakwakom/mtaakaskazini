/**
 * page.tsx (homepage)
 * The Wired-style homepage.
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
import { getSiteControls } from '@/lib/siteControlsServer'
import { isSectionEnabled } from '@/lib/siteControls'
import { PageCharts } from '@/components/PageCharts'

export const dynamic = 'force-dynamic'

const NEWS_ONLY = {
  type: { not_in: ['sponsored', 'press-release', 'our-people', 'feature', 'data-story'] },
}

export default async function Home() {
  const [payload, controls] = await Promise.all([getPayloadClient(), getSiteControls()])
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
    <div className="pb-12">
      {isSectionEnabled(controls, 'adHomeTop') && <AdSlot slot="home-top" />}
      <PageCharts page="home" slot="top" className="mt-4" />

      {/* Band 1: three columns */}
      <div className="grid gap-8 py-10 lg:grid-cols-[240px_1fr_280px] lg:gap-10">
        {/* Left Sidebar: Most Read */}
        {isSectionEnabled(controls, 'homeMostRead') && (
          <aside className="order-2 min-w-0 lg:order-1">
            <Label>Most read this week</Label>
            <div className="flex flex-col gap-2">
              {mostRead.docs.map((a) => (
                <ThumbRow key={a.id} a={a} />
              ))}
            </div>
          </aside>
        )}

        {/* Center: Hero & Main Feed */}
        <section className="order-1 min-w-0 lg:order-2 lg:border-x lg:border-rule lg:px-10">
          {lead ? (
            <>
              <ArticleCard article={lead} variant="lead" />
              {twoUp.length > 0 && (
                <div className="grid gap-8 border-t border-rule pt-8 sm:grid-cols-2">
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

        {/* Right Sidebar: Picks & Livescores */}
        <aside className="order-3 min-w-0 flex flex-col gap-8">
          {isSectionEnabled(controls, 'homeTopPicks') && (
            <div>
              <Label>Top picks</Label>
              {picks.docs.map((a) => (
                <TextRow key={a.id} a={a} />
              ))}
            </div>
          )}
          {isSectionEnabled(controls, 'homeLivescore') && (
            <div className="pt-4 border-t border-rule">
              <Livescore scroll />
            </div>
          )}
          <PageCharts page="home" slot="sidebar" />
          {isSectionEnabled(controls, 'adSidebar') && <AdSlot slot="sidebar" />}
        </aside>
      </div>

      {/* Band 2: quick strip */}
      {isSectionEnabled(controls, 'homeLatestStrip') && (
        <QuickStrip label="Latest" articles={strip} />
      )}

      {/* Band 3: full-width feature */}
      {isSectionEnabled(controls, 'homeFeatureBand') && (
        <FeatureBand a={feature.docs[0]} label="Feature of the week" />
      )}

      {/* Band 4: data story of the week, with an interactive visual */}
      {isSectionEnabled(controls, 'homeDataStory') && (
        <DataStoryBlock a={dataStory.docs[0]} />
      )}

      <PageCharts page="home" slot="middle" />

      {/* Band 5: Our People */}
      {isSectionEnabled(controls, 'homeOurPeople') && (
        <FeatureBand a={people.docs[0]} label="Our People" />
      )}

      {isSectionEnabled(controls, 'adHomeMiddle') && <AdSlot slot="home-middle" />}

      {/* Band 6: category columns */}
      {isSectionEnabled(controls, 'homeCategories') && (
        <section className="border-t border-rule py-10 md:py-14">
          <div className="grid gap-10 md:grid-cols-3 lg:gap-12">
            {columns.map(({ cat, articles }) => (
              <CategoryColumn key={cat.id} slug={cat.slug} title={cat.title} articles={articles} />
            ))}
          </div>
        </section>
      )}

      <PageCharts page="home" slot="bottom" />

      {/* Sponsored */}
      {isSectionEnabled(controls, 'homeSponsored') && sponsored.docs.length > 0 && (
        <section className="border-t border-rule py-8 md:py-12 bg-neutral-50 dark:bg-neutral-900/30 rounded-sm px-4 md:px-8">
          <div className="mx-auto max-w-[1400px]">
            <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="kicker font-bold text-neutral-500 uppercase tracking-widest">
                Sponsored stories
              </h3>
              <Link href="/section/sponsored" className="kicker text-accent hover:underline">
                View all &rarr;
              </Link>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {sponsored.docs.map((a) => (
                <div key={a.id} className="rounded-sm border border-rule bg-paper p-4 shadow-sm">
                  <p className="kicker mb-2 text-[10px] text-neutral-400">
                    Sponsored{a.sponsor?.name ? ` by ${a.sponsor.name}` : ''}
                  </p>
                  <ArticleCard article={a} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
