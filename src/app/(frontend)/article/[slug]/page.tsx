import Link from 'next/link'
import Image from 'next/image'
import { notFound, permanentRedirect } from 'next/navigation'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import { sectionOf, SECTIONS } from '@/lib/sections'
import type { Article, Tag, User, Visual } from '@/payload-types'
import { pageMeta } from '@/lib/seo'
import { JsonLd } from '@/components/JsonLd'
import { AdSlot } from '@/components/AdSlot'
import { ShareButtons } from '@/components/ShareButtons'
import { ViewTracker } from '@/components/ViewTracker'
import { LiveFeed } from '@/components/LiveFeed'
import { VisualBlock } from '@/components/VisualBlock'
import { RichBody } from '@/components/RichBody'
import { AuthorBox } from '@/components/AuthorBox'
import { ArticleCard } from '@/components/ArticleCard'
import { NewsletterForm } from '@/components/NewsletterForm'
import { CommentSection } from '@/components/CommentSection'
import { Livescore } from '@/components/Livescore'
import { SectionSubNav } from '@/components/SectionSubNav'

// --- ISR CACHING ---
// Cache the article page for 1 hour. It will rebuild in the background if someone visits after an hour.
export const revalidate = 3600

// Local helper functions
const absUrl = (path: string) => {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://kaskazini.co.ke'
  return `${base.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}

function collectBlockVisualIds(content: any): number[] {
  const ids: number[] = []
  const traverse = (nodes: any[]) => {
    for (const n of nodes) {
      if (n.type === 'block' && n.fields?.blockType === 'visual') {
        const id = Number(
          typeof n.fields.visual === 'object' ? n.fields.visual?.id : n.fields.visual,
        )
        if (id) ids.push(id)
      }
      if (n.children) traverse(n.children)
    }
  }
  if (content?.root?.children) traverse(content.root.children)
  return ids
}

function populatedVisuals(article: Article): Visual[] {
  const visuals: Visual[] = []
  if (article.visuals && Array.isArray(article.visuals)) {
    for (const v of article.visuals) {
      if (typeof v === 'object' && v !== null) visuals.push(v as Visual)
    }
  }
  return visuals
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()

  // OPTIMIZATION: Only select the fields needed for metadata
  const a = (
    await payload.find({
      collection: 'articles',
      where: publishedWhere([{ slug: { equals: slug } }]),
      limit: 1,
      depth: 1,
      select: {
        title: true,
        excerpt: true,
        subtitle: true,
        slug: true,
        publishedAt: true,
        updatedAt: true,
        heroImage: true,
        author: true,
      },
    })
  ).docs[0]

  if (!a) return {}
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
    depth: 2, // We need depth 2 here for related content, authors, etc.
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
  const visuals = populatedVisuals(article)
  const visualsFirst = article.type === 'data-story'

  const visualsEl =
    visuals.length > 0 ? (
      <section aria-label="Data and visuals" className="my-10">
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
        <article className="mx-auto w-full max-w-3xl py-10 px-4 sm:px-0">
          <ViewTracker id={article.id} />
          <JsonLd data={ld} />

          <nav className="kicker mb-6 flex items-center gap-2 text-neutral-500">
            <Link href="/" className="hover:text-accent transition-colors">
              Home
            </Link>
            {parent && (
              <>
                <span className="text-neutral-300 dark:text-neutral-700">/</span>
                <Link
                  href={`/category/${parent.slug}`}
                  className="hover:text-accent transition-colors"
                >
                  {parent.title}
                </Link>
              </>
            )}
            {cat && (
              <>
                <span className="text-neutral-300 dark:text-neutral-700">/</span>
                <Link
                  href={`/category/${cat.slug}`}
                  className="hover:text-accent transition-colors"
                >
                  {cat.title}
                </Link>
              </>
            )}
          </nav>

          <div className="mb-4 flex flex-wrap gap-2">
            {article.type === 'sponsored' && (
              <p className="kicker rounded-sm bg-neutral-100 px-2 py-1 dark:bg-neutral-800">
                Sponsored{article.sponsor?.name ? ` by ${article.sponsor.name}` : ''}
              </p>
            )}
            {article.type === 'data-story' && (
              <p className="kicker rounded-sm bg-accent px-2 py-1 text-white shadow-sm">
                Data story
              </p>
            )}
            {article.isLive && (
              <p className="kicker rounded-sm bg-red-600 px-2 py-1 text-white shadow-sm">● Live</p>
            )}
          </div>

          <h1 className="headline text-5xl md:text-7xl leading-[0.95] text-balance">
            {article.title}
          </h1>

          {article.subtitle && (
            <p className="mt-4 text-xl md:text-2xl leading-snug text-neutral-600 dark:text-neutral-300 text-balance">
              {article.subtitle}
            </p>
          )}

          <div className="kicker mt-6 flex flex-wrap items-center gap-2 border-y border-rule py-4 text-neutral-500">
            {author && (
              <>
                <span>
                  By{' '}
                  <Link
                    href={`/author/${author.id}`}
                    className="text-text hover:text-accent underline decoration-rule underline-offset-4"
                  >
                    {author.name}
                  </Link>
                </span>
                <span>·</span>
              </>
            )}
            {article.publishedAt && (
              <span>
                {new Date(article.publishedAt).toLocaleDateString('en-KE', { dateStyle: 'long' })}
              </span>
            )}
          </div>

          <div className="my-6">
            <ShareButtons
              url={`${process.env.NEXT_PUBLIC_SITE_URL}/article/${article.slug}`}
              title={article.title}
            />
          </div>

          {img?.url && (
            <figure className="relative my-8 aspect-video w-full overflow-hidden rounded-sm border border-rule bg-neutral-100 dark:bg-neutral-900">
              <Image src={img.url} alt={article.title} fill priority className="object-cover" />
              {article.imageCredit && (
                <figcaption className="kicker absolute bottom-2 right-2 rounded-sm bg-black/70 px-2 py-1 text-white backdrop-blur-sm">
                  {article.imageCredit}
                </figcaption>
              )}
            </figure>
          )}

          <AdSlot slot="article-inline" />

          {article.isLive && <LiveFeed articleId={article.id} />}
          {visualsFirst && visualsEl}

          <div className="prose-article mt-8">
            <RichBody data={article.content} visuals={inlineVisuals} />
          </div>

          {!visualsFirst && visualsEl}

          {(article.sources ?? []).length > 0 && (
            <section className="mt-12 rounded-sm border border-rule bg-neutral-50 p-6 dark:bg-neutral-900/50">
              <h3 className="kicker mb-3 font-bold text-text">Sources</h3>
              <ul className="list-disc pl-5 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                {article.sources!.map((s) => (
                  <li key={s.id}>
                    {s.url ? (
                      <a
                        href={s.url}
                        className="text-accent hover:underline"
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
            <section className="mt-6 rounded-sm border-l-4 border-accent bg-blue-50 p-4 dark:bg-blue-900/20">
              <h3 className="kicker mb-2 font-bold text-blue-900 dark:text-blue-100">
                Corrections
              </h3>
              {article.corrections!.map((c) => (
                <p key={c.id} className="text-[15px] text-blue-800 dark:text-blue-200">
                  <strong>{new Date(c.date).toLocaleDateString('en-KE')}:</strong> {c.note}
                </p>
              ))}
            </section>
          )}

          {tags.length > 0 && (
            <section className="mt-12" aria-label="Tags">
              <h3 className="kicker mb-3 text-neutral-500">Tags</h3>
              <ul className="flex flex-wrap gap-2">
                {tags.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/tag/${t.slug}`}
                      className="kicker block rounded-sm border border-rule px-3 py-1.5 text-neutral-600 transition-colors hover:border-ink hover:text-text dark:text-neutral-300 dark:hover:border-emerald-600 dark:hover:text-white"
                    >
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {author && <AuthorBox author={author} />}

          {related.length > 0 && (
            <section className="mt-12 border-t border-rule pt-8" aria-label="Related stories">
              <h3 className="kicker mb-6 border-b border-rule pb-2 font-bold text-text">
                You might also like
              </h3>
              <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                {related.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}

          <section className="mt-12 rounded-sm bg-neutral-50 p-6 dark:bg-neutral-900 md:p-8">
            <h3 className="headline mb-4 text-3xl">
              Enjoyed this? <br className="hidden sm:block" />
              <span className="text-accent">Subscribe to our newsletter.</span>
            </h3>
            <NewsletterForm />
          </section>

          <CommentSection articleId={article.id} />
        </article>

        {withScores && (
          <aside className="pb-10 lg:sticky lg:top-24 lg:self-start lg:py-10">
            <Livescore scroll />
          </aside>
        )}
      </div>
    </>
  )
}
