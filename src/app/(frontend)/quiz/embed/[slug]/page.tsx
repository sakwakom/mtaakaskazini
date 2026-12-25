/**
 * quiz/embed/[slug]/page.tsx
 * Minimal embeddable quiz player for Kaskazini Intel articles and partner iframes.
 * Supports instant anonymous/guest play on public non-prize quizzes with answers kept server-side.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { requirePlayer } from '@/lib/quizAccess'
import { QuizPlayer } from '@/components/QuizPlayer'

export const dynamic = 'force-dynamic'

export default async function EmbedQuizPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const quiz: any = (
    await payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { slug: { equals: slug } },
          { status: { equals: 'live' } },
          { visibility: { equals: 'public' } },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!quiz) notFound()

  const hasPrizes = Array.isArray(quiz.prizes) && quiz.prizes.length > 0
  const r = await requirePlayer()
  const guest = !r.ok && !hasPrizes

  return (
    <div className="mx-auto max-w-2xl bg-white p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-ink pb-2">
        <div>
          <p className="kicker text-neutral-500">Kaskazini Intel Quiz</p>
          <h1 className="headline text-2xl">{quiz.title}</h1>
        </div>
        <Link
          href={`/quiz/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="kicker underline"
        >
          Full leaderboard ↗
        </Link>
      </div>

      {!r.ok && hasPrizes ? (
        <div>
          <p className="mb-3 text-sm">This prize quiz requires a registered quiz profile.</p>
          <Link
            href={`/quiz/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="kicker inline-block bg-ink px-4 py-2 text-white hover:bg-accent"
          >
            Open quiz on Kaskazini Intel
          </Link>
        </div>
      ) : (
        <QuizPlayer
          quizId={quiz.id}
          quizTitle={quiz.title}
          quizSlug={slug}
          guest={guest}
          backHref={`/quiz/${slug}`}
        />
      )}
    </div>
  )
}
