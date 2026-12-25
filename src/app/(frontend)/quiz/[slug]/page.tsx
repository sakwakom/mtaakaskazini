/**
 * quiz/[slug]/page.tsx
 * One quiz: description, number of questions, timer, play limit, organisation, series and
 * prizes, a Play button, and the rankings (daily, weekly, monthly, overall with prizes won).
 * Private and unapproved quizzes are visible only to the people who manage them.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { canManageDoc, getPlayerFor, idOf, sameId } from '@/lib/quizAccess'
import { prizeLines, resolveView } from '@/lib/quizCore'
import { QUIZ_FORMAT_LABEL, type QuizFormatMode } from '@/lib/quizEconomy'
import { rankings } from '@/lib/quizRank'
import { LeaderTable, RankTabs } from '@/components/LeaderTable'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import { EmbedSnippetButton, KudosButton } from '@/components/QuizSocialButtons'
import { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
const LIMIT: Record<string, string> = {
  once: 'once',
  daily: 'once a day',
  weekly: 'once a week',
  monthly: 'once a month',
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const q: any = (
    await (
      await getPayloadClient()
    ).find({
      collection: 'quizzes',
      where: {
        and: [
          { slug: { equals: slug } },
          { status: { in: ['live', 'closed'] } },
          { visibility: { equals: 'public' } },
        ],
      },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!q) return {}
  return pageMeta({
    title: q.title,
    description: q.description || 'Play this quiz and see the rankings.',
    path: `/quiz/${q.slug}`,
    image: typeof q.heroImage === 'object' && q.heroImage ? q.heroImage.url : null,
  })
}

export default async function QuizPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ r?: string; msg?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()
  const quiz: any = (
    await payload.find({
      collection: 'quizzes',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!quiz) notFound()
  const user = await getCurrentUser()
  const manager = await canManageDoc(user, { owner: quiz.owner, organisation: quiz.organisation })
  const visible = ['live', 'closed'].includes(quiz.status) && quiz.visibility === 'public'
  if (!visible && !manager) notFound()

  const v = resolveView(sp.r)
  const rows = visible
    ? await rankings({ kind: 'quiz', id: quiz.id }, v.period, v.key, v.period === 'overall')
    : []
  const org = typeof quiz.organisation === 'object' ? quiz.organisation : null
  const series = typeof quiz.series === 'object' ? quiz.series : null
  const prizes = prizeLines(quiz.prizes)
  const viewerPlayer: any = user ? await getPlayerFor(user.id).catch(() => null) : null
  const kudosIds: any[] = Array.isArray(quiz.kudosPlayers) ? quiz.kudosPlayers.map(idOf) : []
  const liked = viewerPlayer ? kudosIds.some((id) => sameId(id, viewerPlayer.id)) : false
  const fmtMode = (quiz.formatMode || 'classic') as QuizFormatMode

  return (
    <div className="mx-auto max-w-3xl py-10">
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      <p className="kicker text-neutral-500">
        {quiz.topic}
        {org ? ` · ${org.name}` : ''}
        {series ? ` · ` : ''}
        {series && (
          <Link href={`/quiz/series/${series.slug}`} className="underline">
            {series.title}
          </Link>
        )}
      </p>
      {typeof quiz.heroImage === 'object' && quiz.heroImage?.url && (
        <img src={quiz.heroImage.url} alt="" className="mb-5 w-full" />
      )}

      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h1 className="headline text-5xl md:text-6xl">{quiz.title}</h1>
        {quiz.editorsPick && (
          <span className="border border-accent px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            Editor&apos;s Pick
          </span>
        )}
      </div>
      {quiz.description && <p className="mb-3 text-lg text-neutral-700">{quiz.description}</p>}
      <p className="kicker mb-4 text-neutral-500">
        {(quiz.questions ?? []).length} questions · {QUIZ_FORMAT_LABEL[fmtMode] || 'Classic'} ·{' '}
        {quiz.timerEnabled && fmtMode !== 'practice'
          ? `${quiz.secondsPerQuestion} seconds per question`
          : 'no timer'}{' '}
        · play {LIMIT[quiz.playLimit ?? 'once']} · {Number(quiz.playCount ?? 0)} plays ·{' '}
        {quiz.status}
        {quiz.visibility === 'private' ? ' · private' : ''}
      </p>
      {prizes.length > 0 && (
        <div className="mb-4 border-l-4 border-accent bg-neutral-50 p-3">
          <p className="kicker mb-1">Prizes</p>
          {prizes.map((p) => (
            <p key={p} className="text-sm">
              {p}
            </p>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {quiz.status === 'live' && quiz.visibility === 'public' && (
          <Link
            href={`/quiz/${slug}/play`}
            className="kicker inline-block bg-ink px-5 py-3 text-white hover:bg-accent"
          >
            Play now
          </Link>
        )}
        {quiz.status === 'live' && (
          <Link
            href="/quiz/groups"
            className="kicker inline-block border border-ink px-5 py-3 hover:bg-neutral-100"
          >
            Play with friends
          </Link>
        )}
        {visible && (
          <KudosButton
            quizId={quiz.id}
            initialCount={Number(quiz.kudosCount ?? kudosIds.length)}
            initialLiked={liked}
          />
        )}
        {visible && <EmbedSnippetButton slug={slug} title={quiz.title} />}
      </div>
      {visible && (
        <ShareBar
          path={`/quiz/${slug}`}
          title={`Play "${quiz.title}" on Kaskazini Intel`}
        />
      )}
      {quiz.attribution && <p className="kicker mt-4 text-neutral-500">{quiz.attribution}</p>}
      {manager && (
        <p className="kicker mt-4">
          <Link href={`/quiz/manage/quiz/${quiz.id}`} className="underline">
            Manage this quiz and prizes
          </Link>{' '}
          ·{' '}
          <Link href={`/quiz/${slug}/add`} className="underline">
            Add questions
          </Link>
        </p>
      )}

      {visible && (
        <section className="mt-10">
          <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Rankings</h2>
          <RankTabs base={`/quiz/${slug}`} current={v.id} />
          <LeaderTable rows={rows} showWon={v.period === 'overall'} />
        </section>
      )}
    </div>
  )
}
