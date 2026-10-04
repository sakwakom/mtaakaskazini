/**
 * article/[slug]/page.tsx
 * The public article page: breadcrumbs, byline, share buttons, hero image, ad slot,
 * live blog feed, attached data visuals, the body (with embed blocks), sources,
 * corrections, newsletter box, comments, and the livescore sidebar for sports categories.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Visual } from '@/payload-types'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { populatedVisuals } from '@/lib/visualData'
import { collectBlockVisualIds } from '@/lib/richtext'
import { ViewTracker } from '@/components/ViewTracker'
import { AdSlot } from '@/components/AdSlot'
import { ShareButtons } from '@/components/ShareButtons'
import { CommentSection } from '@/components/CommentSection'
import { NewsletterForm } from '@/components/NewsletterForm'
import { LiveFeed } from '@/components/LiveFeed'
import { Livescore } from '@/components/Livescore'
import { VisualBlock } from '@/components/VisualBlock'
import { RichBody } from '@/components/RichBody'

export const dynamic = 'force-dynamic'

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'articles',
    where: publishedWhere([{ slug: { equals: slug } }]),
    depth: 2,
    limit: 1,
  })
  const article = docs[0]
  if (!article) notFound()

  const cat = typeof article.category === 'object' ? article.category : null
  const parent = cat && typeof cat.parent === 'object' ? cat.parent : null
  const author = typeof article.author === 'object' ? article.author : null
  const img = typeof article.heroImage === 'object' && article.heroImage ? article.heroImage : null
  const withScores = !!(cat?.showLivescore || parent?.showLivescore)

  // visuals placed inside the text with the "Data visual" block: load them in one query
  const inlineIds = collectBlockVisualIds(article.content)
  const inlineVisuals = new Map<number, Visual>()
  if (inlineIds.length) {
    const res = await payload.find({
      collection: 'visuals',
      where: { id: { in: inlineIds } },
      limit: 50,
      depth: 1,
    })
    res.docs.forEach((v) => inlineVisuals.set(v.id, v))
  }

  // visuals attached to the article: data stories show them above the text, others after
  const visuals = populatedVisuals(article)
  const visualsFirst = article.type === 'data-story'
  const visualsEl =
    visuals.length > 0 ? (
      <section aria-label="Data and visuals">
        {visuals.map((v) => (
          <VisualBlock key={v.id} visual={v} />
        ))}
      </section>
    ) : null

  return (
    <div
      className={
        withScores ? 'mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_300px]' : ''
      }
    >
      <article className="mx-auto w-full max-w-3xl py-10">
        <ViewTracker id={article.id} />

        <nav className="kicker mb-4 text-neutral-500">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          {parent && (
            <>
              {' '}
              ›{' '}
              <Link href={`/category/${parent.slug}`} className="hover:underline">
                {parent.title}
              </Link>
            </>
          )}
          {cat && (
            <>
              {' '}
              ›{' '}
              <Link href={`/category/${cat.slug}`} className="hover:underline">
                {cat.title}
              </Link>
            </>
          )}
        </nav>

        {article.type === 'sponsored' && (
          <p className="kicker mb-2 bg-neutral-100 px-2 py-1">
            Sponsored{article.sponsor?.name ? ` by ${article.sponsor.name}` : ''}
          </p>
        )}
        {article.type === 'data-story' && (
          <p className="kicker mb-2 inline-block bg-accent px-2 py-1 text-white">Data story</p>
        )}
        {article.isLive && (
          <p className="kicker mb-2 inline-block bg-red-600 px-2 py-1 text-white">● Live</p>
        )}

        <h1 className="headline text-5xl md:text-7xl">{article.title}</h1>
        {article.subtitle && <p className="mt-4 text-xl text-neutral-700">{article.subtitle}</p>}

        <p className="kicker mt-4 border-y border-rule py-3">
          {author && (
            <>
              By{' '}
              <Link href={`/author/${author.id}`} className="underline">
                {author.name}
              </Link>{' '}
              ·{' '}
            </>
          )}
          {article.publishedAt &&
            new Date(article.publishedAt).toLocaleDateString('en-KE', { dateStyle: 'long' })}
        </p>

        <ShareButtons
          url={`${process.env.NEXT_PUBLIC_SITE_URL}/article/${article.slug}`}
          title={article.title}
        />

        {img?.url && (
          <figure className="my-6">
            <img src={img.url} alt={article.title} className="w-full" />
            {article.imageCredit && (
              <figcaption className="kicker mt-1 text-neutral-500">
                {article.imageCredit}
              </figcaption>
            )}
          </figure>
        )}

        <AdSlot slot="article-inline" />

        {article.isLive && <LiveFeed articleId={article.id} />}

        {visualsFirst && visualsEl}

        <div className="prose-article">
          <RichBody data={article.content} visuals={inlineVisuals} />
        </div>

        {!visualsFirst && visualsEl}

        {article.sources && article.sources.length > 0 && (
          <section className="mt-10 border-t border-rule pt-4">
            <h3 className="kicker mb-2">Sources</h3>
            <ul className="list-disc pl-5 text-sm">
              {article.sources.map((s) => (
                <li key={s.id}>
                  {s.url ? (
                    <a href={s.url} className="underline">
                      {s.label}
                    </a>
                  ) : (
                    s.label
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {article.corrections && article.corrections.length > 0 && (
          <section className="mt-6 border-l-4 border-accent bg-neutral-50 p-4">
            <h3 className="kicker mb-2">Corrections</h3>
            {article.corrections.map((c) => (
              <p key={c.id} className="text-sm">
                <strong>{new Date(c.date).toLocaleDateString('en-KE')}:</strong> {c.note}
              </p>
            ))}
          </section>
        )}

        <section className="mt-10 bg-neutral-50 p-6">
          <h3 className="headline mb-2 text-2xl">Enjoyed this? Get the digest.</h3>
          <NewsletterForm />
        </section>

        <CommentSection articleId={article.id} />
      </article>

      {withScores && (
        <aside className="pb-10 lg:sticky lg:top-4 lg:self-start lg:py-10">
          <Livescore scroll />
        </aside>
      )}
    </div>
  )
}
