/**
 * article/[slug]/page.tsx
 * The public article page: breadcrumbs, byline, share buttons, hero image, ad slot, live
 * blog feed, attached data visuals, the body (embeds, tables, visuals), sources,
 * corrections, TAGS, the AUTHOR BOX (bio and socials), RELATED STORIES with similar tags,
 * newsletter box, comments, and the livescore sidebar for sports categories.
 */
import Link from 'next/link'
import Image from 'next/image'
import { notFound, permanentRedirect } from 'next/navigation'
import type { Article, Tag, User, Visual } from '@/payload-types'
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
import { AuthorBox } from '@/components/AuthorBox'
import { ArticleCard } from '@/components/ArticleCard'
import { SectionSubNav } from '@/components/SectionSubNav'
import { SECTIONS, sectionOf } from '@/lib/sections'
import type { Metadata } from 'next'
import { JsonLd } from '@/components/JsonLd'
import { pageMeta } from '@/lib/seo'
import { SITE_NAME, SITE_URL, absUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayloadClient()
  const a: any = (
    await payload.find({
      collection: 'articles',
      where: publishedWhere([{ slug: { equals: slug } }]),
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  if (!a) return {} // an old link: the page redirects, or shows the 404
  const hero = typeof a.heroImage === 'object' && a.heroImage ? a.heroImage.url : null
  const author = typeof a.author === 'object' && a.author ? a.author.name : null
  return pageMeta({
    title: a.title,
    description: a.excerpt || a.subtitle,
    path: `/article/${a.slug}`,
    image: hero,
    type: 'article',
    publishedTime: a.publishedAt,
    modifiedTime: a.updatedAt,
    authors: author ? [author] : undefined,
  })
}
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
  if (!article) {
    // an old link? send the reader to the article's current address
    const moved = await payload.find({
      collection: 'articles',
      where: publishedWhere([{ 'slugHistory.slug': { equals: slug } }]),
      limit: 1,
      depth: 0,
    })
    if (moved.docs[0]) permanentRedirect(`/article/${moved.docs[0].slug}`)
    notFound()
  }

  const cat = typeof article.category === 'object' ? article.category : null
  const parent = cat && typeof cat.parent === 'object' ? cat.parent : null
  const author = typeof article.author === 'object' ? (article.author as User) : null
  const img = typeof article.heroImage === 'object' && article.heroImage ? article.heroImage : null
  const withScores = !!(cat?.showLivescore || parent?.showLivescore)
  const secKey = sectionOf([cat?.slug, parent?.slug])
  const activeSub = secKey && cat && cat.slug !== SECTIONS[secKey].root ? cat.slug : undefined
  const tags = (article.tags ?? []).filter((t): t is Tag => typeof t === 'object' && t !== null)
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.excerpt || article.subtitle || undefined,
    image: img?.url ? [absUrl(img.url)] : undefined,
    datePublished: article.publishedAt ?? undefined,
    dateModified: article.updatedAt,
    author: author
      ? { '@type': 'Person', name: author.name, url: absUrl(`/author/${author.id}`) }
      : undefined,
    publisher: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    mainEntityOfPage: absUrl(`/article/${article.slug}`),
  }

  // visuals placed inside the text with the "Data visual" block: load them in one query
  const inlineIds = collectBlockVisualIds(article.content)

  const inlineVisualsPromise = (async () => {
    const visualMap = new Map<number, Visual>()
    if (!inlineIds.length) return visualMap

    const res = await payload.find({
      collection: 'visuals',
      where: { id: { in: inlineIds } },
      limit: 50,
      depth: 1,
    })
    res.docs.forEach((v) => visualMap.set(v.id, v))
    return visualMap
  })()

  // related stories: published articles that share tags, most shared tags first
  const relatedArticlesPromise = (async () => {
    if (!tags.length) return []
    const tagIds = new Set(tags.map((t) => t.id))

    const r = await payload.find({
      collection: 'articles',
      where: publishedWhere([
        { tags: { in: Array.from(tagIds) } },
        { id: { not_equals: article.id } },
      ]),
      sort: '-publishedAt',
      limit: 20,
      depth: 1,
    })

    const countOverlap = (a: Article) =>
      (a.tags ?? []).reduce<number>((acc, t) => {
        const id = typeof t === 'object' && t ? t.id : (t as number)
        return tagIds.has(id) ? acc + 1 : acc
      }, 0)

    return r.docs
      .map((a, i) => ({ a, i, n: countOverlap(a) }))
      .sort((x, y) => y.n - x.n || x.i - y.i)
      .slice(0, 4)
      .map((x) => x.a)
  })()

  const [inlineVisuals, related] = await Promise.all([inlineVisualsPromise, relatedArticlesPromise])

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
    <>
      {secKey && <SectionSubNav forceSection={secKey} activeSlug={activeSub} />}
      <div
        className={
          withScores ? 'mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_300px]' : ''
        }
      >
        <article className="mx-auto w-full max-w-3xl py-10">
          <ViewTracker id={article.id} />
          <JsonLd data={ld} />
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
            <figure className="relative my-6 aspect-video w-full overflow-hidden">
              <Image src={img.url} alt={article.title} fill priority className="object-cover" />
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

          {(article.sources ?? []).length > 0 && (
            <section className="mt-10 border-t border-rule pt-4">
              <h3 className="kicker mb-2">Sources</h3>
              <ul className="list-disc pl-5 text-sm">
                {article.sources!.map((s) => (
                  <li key={s.id}>
                    {s.url ? (
                      <a
                        href={s.url}
                        className="underline"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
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

          {(article.corrections ?? []).length > 0 && (
            <section className="mt-6 border-l-4 border-accent bg-neutral-50 p-4">
              <h3 className="kicker mb-2">Corrections</h3>
              {article.corrections!.map((c) => (
                <p key={c.id} className="text-sm">
                  <strong>{new Date(c.date).toLocaleDateString('en-KE')}:</strong> {c.note}
                </p>
              ))}
            </section>
          )}

          {/* tags, then the author box */}
          {tags.length > 0 && (
            <section className="mt-10" aria-label="Tags">
              <h3 className="kicker mb-2 text-neutral-500">Tags</h3>
              <ul className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/tag/${t.slug}`}
                      className="kicker block border border-ink px-3 py-2 hover:bg-ink hover:text-white"
                    >
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {author && <AuthorBox author={author} />}

          {/* similar stories */}
          {related.length > 0 && (
            <section className="mt-10 border-t-4 border-ink pt-4" aria-label="Related stories">
              <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">
                You might also like
              </h3>
              <div className="grid gap-x-8 sm:grid-cols-2">
                {related.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}

          <section className="mt-10 bg-neutral-50 p-6">
            <h3 className="headline mb-2 text-2xl">
              Enjoyed this? <strong>Subscribe to Our Newsletter</strong>.
            </h3>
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
    </>
  )
}
