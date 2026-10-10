/**
 * our-stories/page.tsx
 * /our-stories: people-centred stories from the communities (the Our Stories category tree,
 * which includes Juu ya Mawe), then a segment with the latest from The Tech Story, then a
 * segment with the latest from The Sports Feature. Segments with no stories are skipped.
 */
import Link from 'next/link'
import { ArticleCard } from '@/components/ArticleCard'
import { AdSlot } from '@/components/AdSlot'
import { Label, MidCard } from '@/components/HomeBlocks'
import { latestIn, scope, scopeBySlug } from '@/lib/sectionData'

export const dynamic = 'force-dynamic'

export default async function OurStoriesPage() {
  const [root, tech, sports] = await Promise.all([
    scope('our-stories'),
    scopeBySlug('the-tech-story'),
    scopeBySlug('the-sports-feature'),
  ])
  const [people, techStories, sportStories] = await Promise.all([
    root ? latestIn(root.ids, 9) : [],
    tech ? latestIn(tech.ids, 4) : [],
    sports ? latestIn(sports.ids, 4) : [],
  ])
  const [lead, ...rest] = people

  return (
    <div className="py-8">
      <h1 className="headline mb-4 border-b border-ink pb-4 text-5xl md:text-6xl">Our Stories</h1>
      <AdSlot slot="category-top" />

      {people.length === 0 ? (
        <p className="kicker">No stories here yet.</p>
      ) : (
        <section className="mb-10">
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <ArticleCard article={lead} variant="lead" />
            <div className="grid content-start gap-6">
              {rest.slice(0, 2).map((a: any) => (
                <MidCard key={a.id} a={a} />
              ))}
            </div>
          </div>
          {rest.length > 2 && (
            <div className="mt-6 grid gap-6 border-t border-rule pt-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.slice(2).map((a: any) => (
                <MidCard key={a.id} a={a} />
              ))}
            </div>
          )}
          <p className="kicker mt-4">
            <Link href="/our-stories/story-za-mtaa" className="underline">
              Voices from our community →
            </Link>
          </p>
        </section>
      )}

      {techStories.length > 0 && (
        <section className="mb-10 border-t-4 border-ink pt-4">
          <div className="mb-3 flex items-baseline justify-between">
            <Label>The Tech Story</Label>
            <Link href="/tech/the-tech-story" className="kicker hover:underline">
              More →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {techStories.map((a: any) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}

      {sportStories.length > 0 && (
        <section className="mb-10 border-t-4 border-ink pt-4">
          <div className="mb-3 flex items-baseline justify-between">
            <Label>The Sports Feature</Label>
            <Link href="/sports/the-sports-feature" className="kicker hover:underline">
              More →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {sportStories.map((a: any) => (
              <MidCard key={a.id} a={a} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
