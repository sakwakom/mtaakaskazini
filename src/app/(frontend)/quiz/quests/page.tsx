/**
 * quiz/quests/page.tsx
 * Quests / Playlists catalog: curated multi-quiz packs linking quizzes to Kaskazini Intel stories
 * with KI Points and optional persistent badge rewards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf } from '@/lib/quizAccess'
import { computeQuestProgress } from '@/lib/quizGeoElo'
import { pageMeta } from '@/lib/seo'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Quiz Quests & Playlists',
  description:
    'Complete curated multi-quiz quests on Kaskazini Intel to earn KI Points and unlock badges.',
  path: '/quiz/quests',
})

export default async function QuestsIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [questsRes, user] = await Promise.all([
    payload.find({
      collection: 'quiz-quests',
      where: { status: { equals: 'live' } },
      sort: '-featured,-createdAt',
      limit: 50,
      depth: 1,
      overrideAccess: true,
    }),
    getCurrentUser().catch(() => null),
  ])
  const player: any = user ? await getPlayerFor(user.id).catch(() => null) : null

  const finishedQuizIds = new Set<string>()
  if (player) {
    const attRes = await payload.find({
      collection: 'quiz-attempts',
      where: { and: [{ player: { equals: player.id } }, { status: { equals: 'finished' } }] },
      limit: 500,
      pagination: false,
      depth: 0,
      select: { quiz: true } as any,
      overrideAccess: true,
    })
    for (const a of attRes.docs as any[]) {
      const qid = idOf(a.quiz)
      if (qid != null) finishedQuizIds.add(String(qid))
    }
  }

  const quests = (questsRes.docs ?? []) as any[]

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">Phase 4 · Curated Packs</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        Quests &amp; Playlists
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      <p className="mb-6 text-sm text-neutral-700">
        Work through themed playlists linking our quizzes with Kaskazini Intel reporting. Finish
        every quiz in a quest to claim bonus <strong>KI Points</strong> and earn permanent badges.
      </p>

      {quests.length === 0 ? (
        <div className="border border-rule bg-neutral-50 p-6">
          <p className="font-medium">No live quests published yet.</p>
          <p className="mt-1 text-sm text-neutral-600">
            Editors can create live quests in the CMS under <strong>Quiz → Quiz quests</strong>.
            Meanwhile, browse the{' '}
            <Link href="/quiz" className="underline">
              quiz bank
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quests.map((q) => {
            const quizIds = (q.quizzes ?? []).map(idOf).filter(Boolean)
            const prog = computeQuestProgress(quizIds, finishedQuizIds)
            const categoryLabel =
              q.category && typeof q.category === 'object' ? q.category.title : null
            return (
              <article key={q.id} className="flex flex-col justify-between border border-ink p-4">
                <div>
                  <div className="mb-1 flex flex-wrap items-center gap-2">
                    {q.featured && (
                      <span className="kicker bg-accent px-1.5 py-0.5 text-[10px] text-white">
                        Featured
                      </span>
                    )}
                    {categoryLabel && (
                      <span className="kicker text-[11px] text-neutral-500">{categoryLabel}</span>
                    )}
                  </div>
                  <h2 className="headline mb-1 text-2xl">
                    <Link href={`/quiz/quests/${q.slug}`} className="hover:underline">
                      {q.title}
                    </Link>
                  </h2>
                  {q.description && (
                    <p className="mb-3 text-sm text-neutral-700">{q.description}</p>
                  )}
                </div>

                <div className="mt-3 border-t border-rule pt-3">
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="kicker text-neutral-600">
                      {prog.completed}/{prog.total} quizzes completed
                    </span>
                    <span className="kicker font-bold text-accent">
                      +{Number(q.rewardPoints ?? 0)} KI pts
                    </span>
                  </div>
                  <div className="h-2 w-full bg-neutral-200">
                    <div
                      className="h-2 bg-ink"
                      style={{ width: `${Math.min(100, Math.max(0, prog.pct))}%` }}
                    />
                  </div>
                  <Link
                    href={`/quiz/quests/${q.slug}`}
                    className="kicker mt-3 inline-block border border-ink px-3 py-1.5 hover:bg-ink hover:text-white"
                  >
                    {prog.done ? 'View / Claim reward →' : 'Open quest →'}
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
