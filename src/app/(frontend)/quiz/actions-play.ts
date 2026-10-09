/**
 * actions-play.ts
 * The server-side game engine. startAttempt() checks the play limit (or group challenge
 * membership) and starts or resumes an attempt. getAttemptState() returns the current
 * question WITHOUT its answer, works out time left, and marks questions that ran out of time
 * as wrong. submitAnswer() grades the answer on the server, scores it with the speed bonus,
 * and advances. The clock for a question starts the first time it is sent, so reloading the
 * page never gives extra time. The finished review includes each question's position (index)
 * so players can report a question after the quiz.
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import {
  GRACE_MS,
  MAX_Q_MS,
  grade,
  optionTexts,
  periodKeys,
  pointsFor,
  rightAnswerText,
  type QDoc,
} from '@/lib/quizCore'

export type PlayState =
  | {
      status: 'question'
      index: number
      total: number
      type: 'choice' | 'text'
      prompt: string
      options: string[]
      secondsLeft: number | null
      limit: number
      timer: boolean
      score: number
    }
  | {
      status: 'finished'
      score: number
      totalMs: number
      correct: number
      total: number
      review: {
        index: number
        prompt: string
        yours: string
        right: string
        correct: boolean
        timedOut: boolean
      }[]
    }
  | { status: 'error'; message: string }
export type AnswerResult =
  | {
      ok: true
      correct: boolean
      right: string
      explanation: string | null
      points: number
      timedOut: boolean
      done: boolean
    }
  | { ok: false; message: string }

const totals = (a: any[]) => ({
  score: a.reduce((s, x) => s + (x.points || 0), 0),
  ms: a.reduce((s, x) => s + (x.ms || 0), 0),
  correct: a.filter((x) => x.correct).length,
})

async function save(
  payload: any,
  id: number,
  answers: any[],
  idx: number,
  sentAt: number | null,
  total: number,
) {
  const t = totals(answers)
  await payload.update({
    collection: 'quiz-attempts',
    id,
    overrideAccess: true,
    data: {
      answers: answers.map(({ id: _i, ...x }) => x),
      currentIndex: idx,
      questionSentAt: sentAt ? new Date(sentAt).toISOString() : null,
      score: t.score,
      totalMs: t.ms,
      ...(idx >= total ? { status: 'finished', finishedAt: new Date().toISOString() } : {}),
    },
  })
}

function finished(qs: QDoc[], answers: any[]): PlayState {
  const t = totals(answers)
  return {
    status: 'finished',
    score: t.score,
    totalMs: t.ms,
    correct: t.correct,
    total: qs.length,
    review: qs.map((q, i) => {
      const a = answers.find((x) => x.index === i)
      return {
        index: i,
        prompt: q.prompt,
        yours: a?.answer ?? '',
        right: rightAnswerText(q),
        correct: !!a?.correct,
        timedOut: !!a?.timedOut,
      }
    }),
  }
}

export async function startAttempt(
  quizId: number,
  challengeId?: number,
): Promise<{ ok: true; attemptId: number } | { ok: false; message: string }> {
  const r = await requirePlayer()
  if (!r.ok) return r
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz || quiz.status !== 'live') return { ok: false, message: 'This quiz is not open.' }
  const keys = periodKeys()

  let where: any[]
  if (challengeId) {
    const ch: any = await payload
      .findByID({ collection: 'quiz-challenges', id: challengeId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!ch || ch.status !== 'open' || !sameId(ch.quiz, quiz.id))
      return { ok: false, message: 'This challenge is not open.' }
    const mine = await payload.count({
      collection: 'quiz-groups',
      where: {
        and: [{ id: { in: (ch.groups ?? []).map(idOf) } }, { members: { equals: r.player.id } }],
      },
      overrideAccess: true,
    })
    if (!mine.totalDocs) return { ok: false, message: 'You are not in a group in this challenge.' }
    where = [{ challenge: { equals: ch.id } }]
  } else {
    if (quiz.visibility === 'private')
      return { ok: false, message: 'This quiz is only for group challenges.' }
    where = [{ challenge: { exists: false } }]
  }

  const mineAll: any[] = (
    await payload.find({
      collection: 'quiz-attempts',
      where: {
        and: [{ quiz: { equals: quiz.id } }, { player: { equals: r.player.id } }, ...where],
      },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const open = mineAll.find((a) => a.status === 'in_progress')
  if (open) return { ok: true, attemptId: open.id }

  if (challengeId) {
    if (mineAll.length) return { ok: false, message: 'You have already played this challenge.' }
  } else {
    const lim = quiz.playLimit ?? 'once'
    const used = mineAll.filter(
      (a) =>
        lim === 'once' ||
        (lim === 'daily' && a.day === keys.day) ||
        (lim === 'weekly' && a.week === keys.week) ||
        (lim === 'monthly' && a.month === keys.month),
    )
    if (used.length)
      return {
        ok: false,
        message:
          lim === 'once'
            ? 'You have already played this quiz.'
            : `You have already played this quiz ${lim === 'daily' ? 'today' : lim === 'weekly' ? 'this week' : 'this month'}.`,
      }
  }

  const a: any = await payload.create({
    collection: 'quiz-attempts',
    data: {
      quiz: quiz.id,
      series: idOf(quiz.series) ?? undefined,
      player: r.player.id,
      challenge: challengeId ?? undefined,
      status: 'in_progress',
      currentIndex: 0,
      startedAt: new Date().toISOString(),
      day: keys.day,
      week: keys.week,
      month: keys.month,
      answers: [],
    } as any,
    overrideAccess: true,
  })
  return { ok: true, attemptId: a.id }
}

async function loadAll(attemptId: number) {
  const r = await requirePlayer()
  if (!r.ok) return { err: r.message } as const
  const payload = await getPayloadClient()
  const attempt: any = await payload
    .findByID({ collection: 'quiz-attempts', id: attemptId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!attempt || !sameId(attempt.player, r.player.id))
    return { err: 'Attempt not found.' } as const
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: idOf(attempt.quiz), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz) return { err: 'Quiz not found.' } as const
  return { payload, attempt, quiz } as const
}

export async function getAttemptState(attemptId: number): Promise<PlayState> {
  const L = await loadAll(attemptId)
  if ('err' in L) return { status: 'error', message: L.err! }
  const { payload, attempt, quiz } = L
  const qs: QDoc[] = quiz.questions ?? []
  const total = qs.length
  const answers: any[] = [...(attempt.answers ?? [])]
  if (attempt.status === 'finished') return finished(qs, answers)

  const timer = !!quiz.timerEnabled
  const limit = quiz.secondsPerQuestion ?? 10
  let idx: number = attempt.currentIndex ?? 0
  let sentAt: number | null = attempt.questionSentAt
    ? new Date(attempt.questionSentAt).getTime()
    : null
  let changed = false

  while (idx < total && timer && sentAt && Date.now() - sentAt > limit * 1000 + GRACE_MS) {
    answers.push({
      index: idx,
      answer: '',
      correct: false,
      ms: limit * 1000,
      points: 0,
      timedOut: true,
    })
    idx++
    sentAt = null
    changed = true
  }
  if (idx < total && !sentAt) {
    sentAt = Date.now()
    changed = true
  }
  if (changed || idx >= total) await save(payload, attempt.id, answers, idx, sentAt, total)
  if (idx >= total) return finished(qs, answers)

  const q = qs[idx]
  return {
    status: 'question',
    index: idx,
    total,
    type: q.type,
    prompt: q.prompt,
    options: q.type === 'choice' ? optionTexts(q) : [],
    secondsLeft:
      timer && sentAt
        ? Math.max(0, Math.ceil((limit * 1000 - (Date.now() - sentAt)) / 1000))
        : null,
    limit,
    timer,
    score: totals(answers).score,
  }
}

export async function submitAnswer(
  attemptId: number,
  index: number,
  option: number | null,
  text: string,
): Promise<AnswerResult> {
  const L = await loadAll(attemptId)
  if ('err' in L) return { ok: false, message: L.err! }
  const { payload, attempt, quiz } = L
  const qs: QDoc[] = quiz.questions ?? []
  if (attempt.status !== 'in_progress') return { ok: false, message: 'This attempt is finished.' }
  const idx: number = attempt.currentIndex ?? 0
  if (index !== idx || idx >= qs.length)
    return { ok: false, message: 'That question is no longer current.' }
  if (!attempt.questionSentAt) return { ok: false, message: 'Question not started.' }

  const timer = !!quiz.timerEnabled
  const limitMs = (quiz.secondsPerQuestion ?? 10) * 1000
  const elapsed = Date.now() - new Date(attempt.questionSentAt).getTime()
  const timedOut = timer && elapsed > limitMs + GRACE_MS
  const q = qs[idx]
  const clean = String(text ?? '').slice(0, 120)
  const correct = !timedOut && grade(q, option, clean)
  const ms = timedOut ? limitMs : Math.min(elapsed, MAX_Q_MS)
  const points = pointsFor(correct, timer, limitMs, ms)

  const answers: any[] = [
    ...(attempt.answers ?? []),
    {
      index: idx,
      answer: q.type === 'choice' ? (option !== null ? (optionTexts(q)[option] ?? '') : '') : clean,
      correct,
      ms,
      points,
      timedOut,
    },
  ]
  await save(payload, attempt.id, answers, idx + 1, null, qs.length)
  return {
    ok: true,
    correct,
    right: rightAnswerText(q),
    explanation: q.explanation ?? null,
    points,
    timedOut,
    done: idx + 1 >= qs.length,
  }
}
