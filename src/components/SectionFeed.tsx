/**
 * SectionFeed.tsx (server component)
 * The main column for a section page (Sports, Tech or Our Stories): heading, ad slot, a short
 * strip of the section's quizzes (Sports and Tech), the story feed newest first, and paging.
 * Pass a slug for one sub-category, or none for the whole section.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArticleCard } from './ArticleCard'
import { AdSlot } from './AdSlot'
import { SECTIONS, type SectionKey } from '@/lib/sections'
import { articlesIn, quizzesIn, scope } from '@/lib/sectionData'

export async function SectionFeed({
  section,
  slug,
  page,
}: {
  section: SectionKey
  slug?: string
  page: number
}) {
  const S = SECTIONS[section]
  const sc =
    (await scope(S.root, slug)) ??
    (slug
      ? null
      : { id: 0, title: S.title, slug: S.root, ids: [] as number[], titles: [] as string[] })
  if (!sc) notFound()

  const hasQuizzes = section !== 'our-stories'
  const [articles, quizzes] = await Promise.all([
    articlesIn(sc.ids, page),
    hasQuizzes && page === 1
      ? quizzesIn(sc.ids, [...sc.titles, ...S.aliases], 3)
      : Promise.resolve({ docs: [] as any[] }),
  ])
  const base = slug ? `${S.base}/${slug}` : S.base

  return (
    <div>
      <p className="kicker">{slug ? S.title : 'Section'}</p>
      <h1 className="headline mb-4 border-b border-ink pb-4 text-5xl md:text-6xl">
        {slug ? sc.title : S.title}
      </h1>
      <AdSlot slot="category-top" />

      {(quizzes.docs as any[]).length > 0 && (
        <section className="mb-6 border border-rule p-4">
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="kicker bg-ink px-2 py-1 text-white">{S.title} quizzes</h2>
            <Link href={`/quiz?category=${section}`} className="kicker hover:underline">
              All {S.title.toLowerCase()} quizzes →
            </Link>
          </div>
          <ul>
            {(quizzes.docs as any[]).map((q) => (
              <li key={q.id} className="border-b border-rule py-2 last:border-0">
                <Link href={`/quiz/${q.slug}`} className="headline text-xl hover:underline">
                  {q.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-x-8 md:grid-cols-2">
        {articles.docs.map((a: any) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      {articles.docs.length === 0 && <p className="kicker">No stories here yet.</p>}

      <div className="mt-6 flex gap-2">
        {articles.hasPrevPage && (
          <Link href={`${base}?page=${page - 1}`} className="kicker border border-ink px-3 py-2">
            Previous
          </Link>
        )}
        {articles.hasNextPage && (
          <Link href={`${base}?page=${page + 1}`} className="kicker border border-ink px-3 py-2">
            Next
          </Link>
        )}
      </div>
    </div>
  )
}
