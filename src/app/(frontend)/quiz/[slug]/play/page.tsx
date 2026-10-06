/**
 * quiz/[slug]/play/page.tsx
 * The playing page. Requires login, a verified email and a quiz profile; then shows the
 * QuizPlayer. ?challenge=ID plays the quiz as part of a group challenge.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { requirePlayer } from '@/lib/quizAccess'
import { QuizPlayer } from '@/components/QuizPlayer'

export const dynamic = 'force-dynamic'

export default async function PlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ challenge?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()
  const quiz: any = (
    await payload.find({
      collection: 'quizzes',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!quiz || quiz.status !== 'live') notFound()
  const challengeId = Number(sp.challenge) || undefined
  const r = await requirePlayer()

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="kicker text-neutral-500">Quiz</p>
      <h1 className="headline mb-5 text-4xl">{quiz.title}</h1>
      {!r.ok ? (
        <div>
          <p className="mb-3">{r.message}</p>
          <Link
            href={r.message.startsWith('Please log') ? '/login' : '/quiz/profile'}
            className="kicker inline-block bg-ink px-4 py-3 text-white hover:bg-accent"
          >
            Continue
          </Link>
        </div>
      ) : (
        <QuizPlayer
          quizId={quiz.id}
          challengeId={challengeId}
          backHref={challengeId ? `/quiz/challenge/${challengeId}` : `/quiz/${slug}`}
        />
      )}
    </div>
  )
}
