/**
 * quiz/series/[slug]/page.tsx
 * A continuous quiz (series): its rounds, prizes and rankings combined across all rounds.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { canManageDoc } from '@/lib/quizAccess'
import { prizeLines, resolveView } from '@/lib/quizCore'
import { rankings } from '@/lib/quizRank'
import { LeaderTable, RankTabs } from '@/components/LeaderTable'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const payload = await getPayloadClient()
  const s: any = (
    await payload.find({
      collection: 'quiz-series',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]
  if (!s) return {}
  return pageMeta({
    title: s.title,
    description: s.description || 'Play this continuous quiz series on Kaskazini Intel.',
    path: `/quiz/series/${s.slug}`,
  })
}

export default async function SeriesPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ r?: string; msg?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()
  const s: any = (
    await payload.find({
      collection: 'quiz-series',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  if (!s) notFound()
  const rounds = (
    await payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { series: { equals: s.id } },
          { status: { in: ['live', 'closed'] } },
          { visibility: { equals: 'public' } },
        ],
      },
      sort: '-createdAt',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const v = resolveView(sp.r)
  const rows = await rankings({ kind: 'series', id: s.id }, v.period, v.key, v.period === 'overall')
  const manager = await canManageDoc(await getCurrentUser(), s)
  const prizes = prizeLines(s.prizes)

  return (
    <div className="mx-auto max-w-3xl py-10">
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      <p className="kicker text-neutral-500">
        Continuous quiz
        {typeof s.organisation === 'object' && s.organisation ? ` · ${s.organisation.name}` : ''}
        {s.ended ? ' · ended' : ''}
      </p>
      <h1 className="headline mb-3 text-5xl md:text-6xl">{s.title}</h1>
      {s.description && <p className="mb-3 text-lg text-neutral-700">{s.description}</p>}
      <ShareBar
        path={`/quiz/series/${slug}`}
        title={`Play "${s.title}" quiz series on Kaskazini Intel`}
      />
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
      {manager && (
        <p className="kicker mb-4">
          <Link href={`/quiz/manage/series/${s.id}`} className="underline">
            Manage this series and prizes
          </Link>
        </p>
      )}

      <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Rounds</h2>
      <ul className="mb-8">
        {rounds.map((q) => (
          <li key={q.id} className="border-b border-rule py-2">
            <Link href={`/quiz/${q.slug}`} className="headline text-xl hover:underline">
              {q.title}
            </Link>{' '}
            <span className="kicker text-neutral-500">{q.status}</span>
          </li>
        ))}
        {rounds.length === 0 && <li className="kicker text-neutral-500">No rounds yet.</li>}
      </ul>

      <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Rankings</h2>
      <RankTabs base={`/quiz/series/${slug}`} current={v.id} />
      <LeaderTable rows={rows} showWon={v.period === 'overall'} />
    </div>
  )
}
