/**
 * HomeBlocks.tsx
 * Building blocks for the Wired-style homepage.
 */
import Link from 'next/link'
import type { Article } from '@/payload-types'
import { imgOf, catOf, authorOf } from '@/lib/format'

// Rule #2 & #11: Cleaner label, using accent color instead of heavy black blocks
export const Label = ({ children }: { children: React.ReactNode }) => (
  <h3 className="kicker mb-4 inline-block border-b-2 border-accent pb-1 text-accent font-bold">
    {children}
  </h3>
)

export function ThumbRow({ a }: { a: Article }) {
  const img = imgOf(a)
  return (
    <article className="flex gap-4 border-b border-rule py-4 group">
      <div className="min-w-0 flex-1">
        <p className="kicker text-neutral-500">{catOf(a)}</p>
        <Link
          href={`/article/${a.slug}`}
          className="headline block text-lg leading-tight hover:underline text-balance mt-1"
        >
          {a.title}
        </Link>
        {authorOf(a) && <p className="kicker mt-2 text-neutral-400">By {authorOf(a)}</p>}
      </div>
      {img && (
        <Link
          href={`/article/${a.slug}`}
          className="shrink-0 overflow-hidden rounded-sm border border-rule"
        >
          <img
            src={img}
            alt=""
            className="h-20 w-20 object-cover transition-transform duration-500 group-hover:scale-110"
          />
        </Link>
      )}
    </article>
  )
}

export function TextRow({ a }: { a: Article }) {
  return (
    <article className="border-b border-rule py-3 first:pt-0 group">
      <Link
        href={`/article/${a.slug}`}
        className="headline block text-lg leading-tight hover:underline text-balance group-hover:text-accent transition-colors"
      >
        {a.title}
      </Link>
      {authorOf(a) && <p className="kicker mt-1 text-neutral-500">By {authorOf(a)}</p>}
    </article>
  )
}

export function MidCard({ a }: { a: Article }) {
  const img = imgOf(a)
  return (
    <article className="group">
      {img && (
        <Link
          href={`/article/${a.slug}`}
          className="block overflow-hidden rounded-sm border border-rule mb-3"
        >
          <img
            src={img}
            alt={a.title}
            className="aspect-[3/2] w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      )}
      <p className="kicker text-accent">{catOf(a)}</p>
      <Link href={`/article/${a.slug}`}>
        <h3 className="headline text-2xl leading-tight hover:underline text-balance mt-1">
          {a.title}
        </h3>
      </Link>
      {a.excerpt && (
        <p className="mt-2 text-[15px] leading-relaxed text-neutral-600 dark:text-neutral-400 text-wrap-pretty">
          {a.excerpt}
        </p>
      )}
    </article>
  )
}

export function QuickStrip({ label, articles }: { label: string; articles: Article[] }) {
  if (articles.length === 0) return null
  return (
    <section className="border-t border-rule py-8">
      <Label>{label}</Label>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {articles.map((a) => {
          const img = imgOf(a)
          return (
            <article key={a.id} className="flex flex-col gap-3 group">
              {img && (
                <Link
                  href={`/article/${a.slug}`}
                  className="overflow-hidden rounded-sm border border-rule"
                >
                  <img
                    src={img}
                    alt=""
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              )}
              <div>
                <p className="kicker text-neutral-500">{catOf(a)}</p>
                <Link
                  href={`/article/${a.slug}`}
                  className="headline block text-lg leading-tight hover:underline text-balance mt-1 group-hover:text-accent transition-colors"
                >
                  {a.title}
                </Link>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function FeatureBand({ a, label }: { a?: Article; label: string }) {
  if (!a) return null
  const img = imgOf(a)
  return (
    <section className="border-t border-rule py-10 md:py-14">
      <Label>{label}</Label>
      {/* Rule #7: Enlarge the main feature, Rule #8: Group with spacing */}
      <div className="grid items-center gap-8 md:grid-cols-[3fr_2fr] lg:gap-12">
        {img && (
          <Link
            href={`/article/${a.slug}`}
            className="block overflow-hidden rounded-sm border border-rule group"
          >
            <img
              src={img}
              alt={a.title}
              className="aspect-[16/10] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          </Link>
        )}
        <div className="min-w-0">
          <p className="kicker text-accent">{catOf(a)}</p>
          <Link href={`/article/${a.slug}`}>
            <h2 className="headline text-3xl leading-[0.95] sm:text-4xl md:text-6xl hover:underline text-balance mt-2">
              {a.title}
            </h2>
          </Link>
          {a.excerpt && (
            <p className="mt-4 text-lg leading-relaxed text-neutral-600 dark:text-neutral-400 text-wrap-pretty">
              {a.excerpt}
            </p>
          )}
          {authorOf(a) && <p className="kicker mt-5 text-neutral-500">By {authorOf(a)}</p>}
        </div>
      </div>
    </section>
  )
}

export function CategoryColumn({
  slug,
  title,
  articles,
}: {
  slug: string
  title: string
  articles: Article[]
}) {
  if (articles.length === 0) return null
  const [first, ...rest] = articles
  const img = imgOf(first)
  return (
    <div className="min-w-0">
      <Link
        href={`/category/${slug}`}
        className="kicker mb-4 inline-block border-b-2 border-ink pb-1 hover:text-accent hover:border-accent transition-colors font-bold text-text"
      >
        {title}
      </Link>
      {img && (
        <Link
          href={`/article/${first.slug}`}
          className="block overflow-hidden rounded-sm border border-rule mb-3 group"
        >
          <img
            src={img}
            alt={first.title}
            className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      )}
      <Link href={`/article/${first.slug}`}>
        <h3 className="headline text-2xl leading-tight hover:underline text-balance mb-4">
          {first.title}
        </h3>
      </Link>
      <div className="mt-2">
        {rest.map((a) => (
          <TextRow key={a.id} a={a} />
        ))}
      </div>
    </div>
  )
}
