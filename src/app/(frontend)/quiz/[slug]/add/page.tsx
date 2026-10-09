/**
 * quiz/[slug]/add/page.tsx
 * "Add questions": the quiz owner, a manager of its organisation, or an editor appends
 * hand-written questions to a quiz. Nobody else can open it. There is no delete option here.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { canManageDoc, requirePlayer } from '@/lib/quizAccess'
import { addQuestions } from '../../actions-edit'
import { QuestionsEditor } from '@/components/QuestionsEditor'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export default async function AddQuestions({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const r = await requirePlayer()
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
  if (!quiz || !r.ok || !(await canManageDoc(r.user, quiz))) notFound()
  const have = (quiz.questions ?? []).length

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Add questions</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">{quiz.title}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      <p className="kicker mb-4 text-neutral-500">
        {have} questions now (up to 100). New questions are added at the end.{' '}
        <Link href={`/quiz/${slug}`} className="underline">
          Back to the quiz
        </Link>
      </p>
      <form action={addQuestions}>
        <input type="hidden" name="slug" value={slug} />
        <QuestionsEditor max={Math.max(1, 100 - have)} />
        <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
          Add to the quiz
        </button>
      </form>
    </div>
  )
}
