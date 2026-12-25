/**
 * quiz/manage/page.tsx
 * Everything I can manage: my quizzes (and those of organisations I manage), their status,
 * and my series. Editors and admins see everything. Links lead to the prize and payout page.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { managedOrgs, requirePlayer } from '@/lib/quizAccess'
import { isEditorOrAdmin } from '@/access/roles'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export default async function ManagePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const r = await requirePlayer()
  const head = (
    <>
      <p className="kicker">Quiz</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Manage</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
    </>
  )
  if (!r.ok)
    return (
      <div className="mx-auto max-w-3xl py-10">
        {head}
        <p>{r.message}</p>
      </div>
    )

  const payload = await getPayloadClient()
  const orgs = await managedOrgs(r.user)
  const own: any[] = [
    { owner: { equals: r.user.id } },
    ...(orgs.length ? [{ organisation: { in: orgs.map((o) => o.id) } }] : []),
  ]
  const where: any = isEditorOrAdmin(r.user) ? {} : { or: own }
  const [quizzes, series] = await Promise.all([
    payload.find({
      collection: 'quizzes',
      where,
      sort: '-createdAt',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'quiz-series',
      where,
      sort: '-createdAt',
      limit: 50,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  return (
    <div className="mx-auto max-w-3xl py-10">
      {head}
      <h2 className="kicker mb-2 border-b border-ink pb-1">Quizzes &amp; creator stats</h2>
      <ul className="mb-8">
        {(quizzes.docs as any[]).map((q) => (
          <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-2">
            <div className="flex flex-wrap items-center gap-2">
              <Link href={`/quiz/${q.slug}`} className="font-bold underline">
                {q.title}
              </Link>
              {q.editorsPick && (
                <span className="border border-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                  Editor&apos;s Pick
                </span>
              )}
            </div>
            <span className="kicker text-neutral-500 tabular-nums">
              {q.status} · {q.visibility} · {Number(q.playCount ?? 0)} plays ·{' '}
              {Number(q.kudosCount ?? 0)} kudos
            </span>
            <Link href={`/quiz/manage/quiz/${q.id}`} className="kicker underline">
              Prizes and payouts
            </Link>
          </li>
        ))}
        {(quizzes.docs as any[]).length === 0 && (
          <li className="kicker text-neutral-500">
            Nothing yet.{' '}
            <Link href="/quiz/create" className="underline">
              Create a quiz
            </Link>
            .
          </li>
        )}
      </ul>
      <h2 className="kicker mb-2 border-b border-ink pb-1">Series</h2>
      <ul>
        {(series.docs as any[]).map((s) => (
          <li key={s.id} className="flex flex-wrap justify-between gap-2 border-b border-rule py-2">
            <Link href={`/quiz/series/${s.slug}`} className="underline">
              {s.title}
            </Link>
            <span className="kicker text-neutral-500">{s.ended ? 'ended' : 'running'}</span>
            <Link href={`/quiz/manage/series/${s.id}`} className="kicker underline">
              Prizes and payouts
            </Link>
          </li>
        ))}
        {(series.docs as any[]).length === 0 && (
          <li className="kicker text-neutral-500">No series.</li>
        )}
      </ul>
    </div>
  )
}
