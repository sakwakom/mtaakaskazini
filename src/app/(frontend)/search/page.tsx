/**
 * search/page.tsx
 * /search?q=...: finds published stories whose title, standfirst or summary contains every word
 * typed, newest first, 12 per page. (Article bodies are not searched.) The page is kept out of
 * search engines by robots.txt.
 */
import Link from 'next/link'
import type { Metadata } from 'next'
import { ArticleCard } from '@/components/ArticleCard'
import { getPayloadClient, publishedWhere } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Search' }
const PAGE = 12

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>
}) {
  const sp = await searchParams
  const q = (sp.q ?? '')
    .replace(/[%_\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  const page = Math.max(1, Number(sp.page) || 1)

  const res =
    q.length >= 2
      ? await (
          await getPayloadClient()
        ).find({
          collection: 'articles',
          where: publishedWhere([
            { or: [{ title: { like: q } }, { subtitle: { like: q } }, { excerpt: { like: q } }] },
          ]),
          sort: '-publishedAt',
          limit: PAGE,
          page,
          depth: 1,
        })
      : null

  const href = (p: number) => `/search?q=${encodeURIComponent(q)}&page=${p}`

  return (
    <div className="py-10">
      <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl md:text-6xl">Search</h1>
      <form action="/search" role="search" className="mb-6 flex gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search stories"
          aria-label="Search stories"
          autoFocus
          className="min-w-0 flex-1 border border-ink p-3"
        />
        <button className="kicker bg-ink px-6 text-white hover:bg-accent">Search</button>
      </form>

      {!res ? (
        <p className="kicker text-neutral-500">Type at least two letters.</p>
      ) : (
        <>
          <p className="kicker mb-4 text-neutral-500">
            {res.totalDocs} result{res.totalDocs === 1 ? '' : 's'} for &ldquo;{q}&rdquo;
          </p>
          <div className="grid gap-x-8 md:grid-cols-2 lg:grid-cols-3">
            {res.docs.map((a) => (
              <ArticleCard key={a.id} article={a} />
            ))}
          </div>
          <div className="mt-6 flex gap-2">
            {res.hasPrevPage && (
              <Link href={href(page - 1)} className="kicker border border-ink px-3 py-2">
                Previous
              </Link>
            )}
            {res.hasNextPage && (
              <Link href={href(page + 1)} className="kicker border border-ink px-3 py-2">
                Next
              </Link>
            )}
          </div>
        </>
      )}
    </div>
  )
}
