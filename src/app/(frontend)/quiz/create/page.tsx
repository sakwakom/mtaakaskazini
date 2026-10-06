/**
 * quiz/create/page.tsx
 * The quiz builder page. Needs login, verified email and a quiz profile. Offers the
 * organisations the user manages, the series they own, and the categories, tags and topics.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { managedOrgs, requirePlayer } from '@/lib/quizAccess'
import { TOPICS } from '@/lib/quizApi'
import { QuizBuilder } from '@/components/QuizBuilder'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

export default async function CreatePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const r = await requirePlayer()
  const body = !r.ok ? (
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
    await (async () => {
      const payload = await getPayloadClient()
      const [orgs, series, cats, tags] = await Promise.all([
        managedOrgs(r.user),
        payload.find({
          collection: 'quiz-series',
          where: isEditorOrAdmin(r.user) ? {} : { owner: { equals: r.user.id } },
          limit: 100,
          depth: 0,
        }),
        payload.find({ collection: 'categories', limit: 100, depth: 0, sort: 'title' }),
        payload.find({ collection: 'tags', limit: 200, depth: 0, sort: 'title' }),
      ])
      return (
        <QuizBuilder
          orgs={orgs}
          series={(series.docs as any[]).map((s) => ({ id: s.id, title: s.title }))}
          categories={(cats.docs as any[]).map((c) => ({ id: c.id, title: c.title }))}
          tags={(tags.docs as any[]).map((t) => ({ id: t.id, title: t.title }))}
          topics={TOPICS.map((t) => ({ id: t.id, label: t.label }))}
        />
      )
    })()
  )

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Quiz</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Create a quiz</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      {body}
    </div>
  )
}
