/**
 * actions-feedback.ts
 * reportQuestion(): a player reports a question after finishing a quiz (wrong answer, unclear,
 * other). One report per player per question, at most 20 a day. The report goes to the editors
 * (Admin > Quiz > Quiz feedback) and the question is flagged in the question bank so new quizzes
 * skip it until an editor decides. The quiz itself stays live.
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { flagBank } from '@/lib/quizBank'

const REASONS = ['wrong-answer', 'unclear', 'other']

export async function reportQuestion(
  attemptId: number,
  index: number,
  reason: string,
  note: string,
): Promise<{ ok: boolean; message: string }> {
  const r = await requirePlayer()
  if (!r.ok) return { ok: false, message: r.message }
  const payload = await getPayloadClient()

  const attempt: any = await payload
    .findByID({ collection: 'quiz-attempts', id: attemptId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!attempt || !sameId(attempt.player, r.player.id) || attempt.status !== 'finished')
    return { ok: false, message: 'You can report a question after you finish the quiz.' }
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: idOf(attempt.quiz), depth: 0, overrideAccess: true })
    .catch(() => null)
  const q = quiz?.questions?.[index]
  if (!q) return { ok: false, message: 'Question not found.' }

  const mine = { player: { equals: r.player.id } }
  const dup = await payload.count({
    collection: 'quiz-feedback',
    where: { and: [mine, { quiz: { equals: quiz.id } }, { questionIndex: { equals: index } }] },
    overrideAccess: true,
  })
  if (dup.totalDocs) return { ok: false, message: 'You have already reported this question.' }
  const today = await payload.count({
    collection: 'quiz-feedback',
    where: {
      and: [mine, { createdAt: { greater_than: new Date(Date.now() - 86400000).toISOString() } }],
    },
    overrideAccess: true,
  })
  if (today.totalDocs >= 20)
    return { ok: false, message: 'Daily limit reached. Thank you for helping.' }

  await payload.create({
    collection: 'quiz-feedback',
    data: {
      quiz: quiz.id,
      questionIndex: index,
      prompt: q.prompt,
      reason: REASONS.includes(reason) ? reason : 'other',
      note: String(note ?? '')
        .trim()
        .slice(0, 500),
      player: r.player.id,
      status: 'open',
    } as any,
    overrideAccess: true,
  })
  await flagBank(payload, q).catch(() => {})
  return { ok: true, message: 'Thank you. MtaaKaskaskazini editors will check it.' }
}
