/**
 * quiz/quests/[slug]/page.tsx
 * Single Quest / Playlist page with checklist of quizzes, linked Kaskazini Intel stories,
 * completion progress bar, and idempotent reward claim form.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf } from '@/lib/quizAccess'
import { computeQuestProgress } from '@/lib/quizGeoElo'
import { pageMeta } from '@/lib/seo'
import { claimQuestReward } from '../../actions-phase4'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  return pageMeta({
    title: `Quest — ${slug}`,
    description: 'Complete this Kaskazini Intel quiz quest to earn KI Points and badges.',
    path: `/quiz/quests/${encodeURIComponent(slug)}`,
  })
}

export default async function QuestDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()

  const found = await payload.find({
    collection: 'quiz-quests',
    where: { slug: { equals: decodeURIComponent(slug) } },
    limit: 1,
    depth: 1,
    overrideAccess: true,
  })
  const quest: any = found.docs[0]
  if (!quest || quest.status !== 'live') notFound()

  const quizzes: any[] = (quest.quizzes ?? []).filter((q: any) => q && typeof q === 'object')
  const articles: any[] = (quest.relatedArticles ?? []).filter((a: any) => a && typeof a === 'object')
  const user = await getCurrentUser().catch(() => null)
  const player: any = user ? await getPlayerFor(user.id).catch(() => null) : null

  const finishedQuizIds = new Set<string>()
  let alreadyClaimed = false

  if (player && quizzes.length) {
    const qIds = quizzes.map((q) => q.id)
    const [attRes, claimRes] = await Promise.all([
      payload.find({
        collection: 'quiz-attempts',
        where: {
          and: [
            { player: { equals: player.id } },
            { status: { equals: 'finished' } },
            { quiz: { in: qIds } },
          ],
        },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      }),
      payload.count({
        collection: 'quiz-points-ledger',
        where: { idempotencyKey: { equals: `quest-reward:${player.id}:${quest.id}` } },
        overrideAccess: true,
      }),
    ])
    for (const a of attRes.docs as any[]) {
      const qid = idOf(a.quiz)
      if (qid != null) finishedQuizIds.add(String(qid))
    }
    alreadyClaimed = (claimRes.totalDocs ?? 0) > 0
  }

  const prog = computeQuestProgress(
    quizzes.map((q) => q.id),
    finishedQuizIds,
  )

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Quest / Playlist</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        {quest.title}
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      {quest.description && <p className="mb-4 text-neutral-700">{quest.description}</p>}

      <div className="mb-6 border border-ink bg-neutral-50 p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="kicker font-bold">
            Progress: {prog.completed}/{prog.total} quizzes ({prog.pct}%)
          </span>
          <span className="kicker text-accent">
            Reward: +{Number(quest.rewardPoints ?? 0)} KI Points
            {quest.rewardBadgeCode ? ' + Badge' : ''}
          </span>
        </div>
        <div className="h-2.5 w-full bg-neutral-200">
          <div className="h-2.5 bg-ink" style={{ width: `${Math.min(100, Math.max(0, prog.pct))}%` }} />
        </div>

        {alreadyClaimed ? (
          <p className="kicker mt-3 text-emerald-700">Reward claimed!</p>
        ) : prog.done && player ? (
          <form action={claimQuestReward} className="mt-3">
            <input type="hidden" name="questId" value={quest.id} />
            <input type="hidden" name="slug" value={quest.slug} />
            <button className="kicker bg-accent px-4 py-2 text-white hover:bg-ink">
              Claim +{Number(quest.rewardPoints ?? 0)} KI Points
            </button>
          </form>
        ) : !player ? (
          <p className="kicker mt-3 text-neutral-600">
            <Link href="/quiz/profile" className="underline">
              Create or log in to your quiz profile
            </Link>{' '}
            to track progress and claim rewards.
          </p>
        ) : null}
      </div>

      <h2 className="kicker mb-2 border-b border-ink pb-1">Quizzes in this quest</h2>
      <ol className="mb-8 space-y-2">
        {quizzes.map((q, idx) => {
          const done = finishedQuizIds.has(String(q.id))
          return (
            <li
              key={q.id}
              className="flex flex-wrap items-center justify-between gap-2 border border-rule p-3"
            >
              <div>
                <span className="kicker mr-2 text-neutral-500">#{idx + 1}</span>
                <Link href={`/quiz/${q.slug}`} className="font-bold underline">
                  {q.title}
                </Link>
                {done && (
                  <span className="kicker ml-2 border border-emerald-700 px-1.5 py-0.5 text-[10px] text-emerald-700">
                    Done
                  </span>
                )}
              </div>
              <Link
                href={`/quiz/${q.slug}/play`}
                className="kicker border border-ink px-3 py-1 hover:bg-ink hover:text-white"
              >
                {done ? 'Replay' : 'Play →'}
              </Link>
            </li>
          )
        })}
      </ol>

      {articles.length > 0 && (
        <section className="mb-8">
          <h2 className="kicker mb-2 border-b border-ink pb-1">Related reading</h2>
          <ul className="space-y-2">
            {articles.map((a) => (
              <li key={a.id} className="border-b border-rule py-2 text-sm">
                <Link href={`/article/${a.slug}`} className="font-medium underline">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ShareBar
        path={`/quiz/quests/${encodeURIComponent(quest.slug)}`}
        title={`Try the "${quest.title}" quest on Kaskazini Intel`}
      />
    </div>
  )
}
