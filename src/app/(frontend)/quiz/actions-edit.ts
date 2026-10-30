/**
 * actions-edit.ts
 * addQuestions(): lets the quiz owner, a manager of its organisation, or an editor append
 * hand-written questions to an existing quiz (up to 100 in total). Existing questions are kept
 * as they are. There is deliberately no delete action: only editors and admins can delete a
 * quiz, in the admin panel.
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { canManageDoc, requirePlayer } from '@/lib/quizAccess'
import { toQuizQuestions } from '@/lib/quizCore'
import { parseManual } from '@/lib/quizBuild'
import { go } from '@/lib/quizNav'

export async function addQuestions(form: FormData) {
  const slug = String(form.get('slug') ?? '')
  const here = `/quiz/${slug}/add`
  const r = await requirePlayer()
  if (!r.ok) go(here, r.message)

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
  if (!quiz || !(await canManageDoc(r.user, quiz))) go('/quiz', 'You cannot edit that quiz.')

  const m = parseManual(String(form.get('questions') ?? ''))
  if (!m.ok) go(here, m.error)
  const existing = quiz.questions ?? []
  if (existing.length + m.list.length > 100) go(here, 'A quiz can have up to 100 questions.')

  await payload.update({
    collection: 'quizzes',
    id: quiz.id,
    data: { questions: [...existing, ...toQuizQuestions(m.list)] } as any,
    overrideAccess: true,
  })
  go(`/quiz/${slug}`, `${m.list.length} question(s) added.`)
}
