/**
 * quizBank.ts
 * Question bank writing, kept free of site imports so collections can use it safely.
 * syncBank() copies the questions of a live public quiz into the bank (skipping Open Trivia and
 * bank-drawn quizzes). A question already in the bank keeps its row and just gains the new
 * categories. flagBank() marks a reported question so new quizzes skip it.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createHash } from 'crypto'
import type { Payload } from 'payload'
import { norm } from './quizCore'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const questionHash = (q: { prompt: string; type?: string | null }) =>
  createHash('sha1')
    .update(`${q.type ?? 'choice'}|${norm(q.prompt)}`)
    .digest('hex')

export async function syncBank(payload: Payload, quiz: any) {
  if (
    quiz.status !== 'live' ||
    quiz.visibility !== 'public' ||
    ['api', 'bank'].includes(quiz.source)
  )
    return
  const cats: number[] = [quiz.category, ...(quiz.subCategories ?? [])].map(idOf).filter(Boolean)
  if (!cats.length) return

  for (const q of quiz.questions ?? []) {
    const hash = questionHash(q)
    const found: any = (
      await payload.find({
        collection: 'quiz-questions',
        where: { hash: { equals: hash } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
    if (found) {
      const have: number[] = (found.categories ?? []).map(idOf)
      const add = cats.filter((c) => !have.includes(c))
      if (add.length)
        await payload.update({
          collection: 'quiz-questions',
          id: found.id,
          data: { categories: [...have, ...add] } as any,
          overrideAccess: true,
        })
      continue
    }
    await payload.create({
      collection: 'quiz-questions',
      data: {
        hash,
        prompt: q.prompt,
        type: q.type,
        options: (q.options ?? []).map((o: any) => ({ text: o.text })),
        correctOption: q.correctOption,
        acceptedAnswers: q.acceptedAnswers,
        explanation: q.explanation,
        sourceLabel: q.sourceLabel,
        sourceUrl: q.sourceUrl,
        categories: cats,
        quiz: quiz.id,
        status: 'active',
      } as any,
      overrideAccess: true,
    })
  }
}

export async function flagBank(payload: Payload, q: { prompt: string; type?: string | null }) {
  const row: any = (
    await payload.find({
      collection: 'quiz-questions',
      where: { hash: { equals: questionHash(q) } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!row) return
  await payload.update({
    collection: 'quiz-questions',
    id: row.id,
    overrideAccess: true,
    data: {
      status: row.status === 'removed' ? 'removed' : 'flagged',
      flagCount: (row.flagCount ?? 0) + 1,
    } as any,
  })
}
