/**
 * quiz/[slug]/play/page.tsx
 * The playing page. Public non-prize quizzes support instant guest play (no signup friction);
 * prize quizzes, challenges, and tournament rounds require login, verified email, and a quiz profile.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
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
  searchParams: Promise<{ challenge?: string; tournament?: string; autostart?: string }>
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
  const tournamentId = !challengeId ? Number(sp.tournament) || undefined : undefined
  const hasPrizes = Array.isArray(quiz.prizes) && quiz.prizes.length > 0
  const allowGuest = quiz.visibility === 'public' && !challengeId && !tournamentId && !hasPrizes
  const r = await requirePlayer()

  const backHref = challengeId
    ? `/quiz/challenge/${challengeId}`
    : tournamentId
      ? `/quiz/tournaments/${tournamentId}`
      : `/quiz/${slug}`

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="kicker text-neutral-500">Quiz</p>
      <h1 className="headline mb-5 text-4xl">{quiz.title}</h1>
      {!r.ok && !allowGuest ? (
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
          quizTitle={quiz.title}
          quizSlug={slug}
          challengeId={challengeId}
          tournamentId={tournamentId}
          guest={!r.ok && allowGuest}
          autoStart={sp.autostart === '1'}
          backHref={backHref}
        />
      )}
    </div>
  )
}
