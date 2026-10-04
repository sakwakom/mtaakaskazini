/**
 * HomeBlocks.tsx
 * Building blocks for the Wired-style homepage: label tab, thumbnail row, text row,
 * medium card, quick strip, full-width feature band and category column.
 */
import Link from 'next/link'
import type { Article } from '@/payload-types'
import { imgOf, catOf, authorOf } from '@/lib/format'

export const Label = ({ children }: { children: React.ReactNode }) => (
  <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">{children}</h3>
)

export function ThumbRow({ a }: { a: Article }) {
  const img = imgOf(a)
  return (
    <article className="flex gap-3 border-b border-rule py-4 first:pt-0">
      <div className="flex-1">
        <p className="kicker text-neutral-500">{catOf(a)}</p>
        <Link href={`/article/${a.slug}`} className="headline block text-xl hover:underline">
          {a.title}
        </Link>
        {authorOf(a) && <p className="kicker mt-1 text-neutral-500">By {authorOf(a)}</p>}
      </div>
      {img && <img src={img} alt="" className="h-20 w-20 shrink-0 object-cover" />}
    </article>
  )
}

export function TextRow({ a }: { a: Article }) {
  return (
    <article className="border-b border-rule py-3 first:pt-0">
      <Link href={`/article/${a.slug}`} className="headline block text-xl hover:underline">
        {a.title}
      </Link>
      {authorOf(a) && <p className="kicker mt-1 text-neutral-500">By {authorOf(a)}</p>}
    </article>
  )
}

export function MidCard({ a }: { a: Article }) {
  const img = imgOf(a)
  return (
    <article>
      {img && (
        <Link href={`/article/${a.slug}`}>
          <img src={img} alt={a.title} className="mb-2 aspect-[3/2] w-full object-cover" />
        </Link>
      )}
      <p className="kicker text-neutral-500">{catOf(a)}</p>
      <Link href={`/article/${a.slug}`}>
        <h3 className="headline text-2xl hover:underline">{a.title}</h3>
      </Link>
      {a.excerpt && <p className="mt-1 text-sm text-neutral-700">{a.excerpt}</p>}
    </article>
  )
}

export function QuickStrip({ label, articles }: { label: string; articles: Article[] }) {
  if (articles.length === 0) return null
  return (
    <section className="border-t border-ink py-5">
      <Label>{label}</Label>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {articles.map((a) => {
          const img = imgOf(a)
          return (
            <article key={a.id} className="flex gap-3">
              {img && <img src={img} alt="" className="h-16 w-16 shrink-0 object-cover" />}
              <div>
                <p className="kicker text-neutral-500">{catOf(a)}</p>
                <Link
                  href={`/article/${a.slug}`}
                  className="headline block text-lg leading-tight hover:underline"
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
    <section className="border-t-4 border-ink py-6">
      <Label>{label}</Label>
      <div className="grid items-center gap-8 md:grid-cols-[3fr_2fr]">
        {img && (
          <Link href={`/article/${a.slug}`}>
            <img src={img} alt={a.title} className="aspect-[16/10] w-full object-cover" />
          </Link>
        )}
        <div>
          <p className="kicker text-neutral-500">{catOf(a)}</p>
          <Link href={`/article/${a.slug}`}>
            <h2 className="headline text-4xl hover:underline md:text-5xl">{a.title}</h2>
          </Link>
          {a.excerpt && <p className="mt-3 text-lg text-neutral-700">{a.excerpt}</p>}
          {authorOf(a) && <p className="kicker mt-3 text-neutral-500">By {authorOf(a)}</p>}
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
    <div>
      <Link
        href={`/category/${slug}`}
        className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white hover:bg-accent"
      >
        {title}
      </Link>
      {img && (
        <Link href={`/article/${first.slug}`}>
          <img src={img} alt={first.title} className="mb-2 aspect-[4/3] w-full object-cover" />
        </Link>
      )}
      <Link href={`/article/${first.slug}`}>
        <h3 className="headline text-2xl hover:underline">{first.title}</h3>
      </Link>
      <div className="mt-3">
        {rest.map((a) => (
          <TextRow key={a.id} a={a} />
        ))}
      </div>
    </div>
  )
}
