/**
 * actions-play.ts
 * The server-side game engine supporting:
 * - Registered attempts (with Nairobi period keys, anti-cheat server clock, KI Points helpers
 *   strictly disabled in competitive play, Minefield/Practice/Forced-Order modes, and automatic
 *   Kurutu -> Stude -> Master -> Otero rank + persistent badge awards on completion)
 * - Anonymous/guest play on public non-prize quizzes (answers NEVER leave the server)
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { applyPointsLedgerEntry, recordAttemptCompletion } from '@/lib/quizBadges'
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
import {
  HELPER_COST,
  HELPER_REASON,
  areHelpersAllowed,
  buildLengthHint,
  buildPeekHint,
  pickWrongIndicesToEliminate,
  type HelperKind,
  type QuizFormatMode,
} from '@/lib/quizEconomy'

export type CompletionSummary = {
  newBadges: { code: string; label: string }[]
  pointsEarned: number
  rank: string
  streakCount: number
}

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
      formatMode: QuizFormatMode
      helpersAllowed: boolean
      pointsBalance: number
      eliminated: number[]
      hintText: string | null
      revealedAnswer: string | null
    }
  | {
      status: 'finished'
      score: number
      totalMs: number
      correct: number
      total: number
      minefieldEnded: boolean
      guest: boolean
      completion?: CompletionSummary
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
      minefieldEnded: boolean
    }
  | { ok: false; message: string }

export type HelperResult =
  | {
      ok: true
      kind: HelperKind
      balanceAfter: number
      hintText?: string
      eliminated?: number[]
      revealedAnswer?: string
    }
  | { ok: false; message: string }

const totals = (a: any[]) => ({
  score: a.reduce((s, x) => s + (x.points || 0), 0),
  ms: a.reduce((s, x) => s + (x.ms || 0), 0),
  correct: a.filter((x) => x.correct).length,
})

function formatOf(quiz: any): QuizFormatMode {
  const m = quiz?.formatMode
  if (m === 'practice' || m === 'minefield' || m === 'forced-order') return m
  return 'classic'
}

function timerActive(quiz: any): boolean {
  if (formatOf(quiz) === 'practice') return false
  return Boolean(quiz?.timerEnabled)
}

function helperStateFor(helpersUsed: unknown, index: number) {
  const bag =
    helpersUsed && typeof helpersUsed === 'object' && !Array.isArray(helpersUsed)
      ? (helpersUsed as Record<string, any>)
      : {}
  const entry = bag[String(index)] ?? {}
  return {
    bag,
    eliminated: Array.isArray(entry.eliminated) ? (entry.eliminated as number[]) : [],
    hintText: typeof entry.hintText === 'string' ? entry.hintText : null,
    revealedAnswer: typeof entry.revealedAnswer === 'string' ? entry.revealedAnswer : null,
  }
}

async function save(
  payload: any,
  id: number,
  answers: any[],
  idx: number,
  sentAt: number | null,
  total: number,
  opts?: { minefieldEnded?: boolean; helpersUsed?: Record<string, any> },
) {
  const t = totals(answers)
  const done = Boolean(opts?.minefieldEnded) || idx >= total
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
      ...(opts?.helpersUsed ? { helpersUsed: opts.helpersUsed } : {}),
      ...(done
        ? {
            status: 'finished',
            finishedAt: new Date().toISOString(),
            minefieldEnded: Boolean(opts?.minefieldEnded),
          }
        : {}),
    },
  })
  return done
}

function finishedState(
  qs: QDoc[],
  answers: any[],
  opts?: { minefieldEnded?: boolean; guest?: boolean; completion?: CompletionSummary },
): PlayState {
  const t = totals(answers)
  return {
    status: 'finished',
    score: t.score,
    totalMs: t.ms,
    correct: t.correct,
    total: qs.length,
    minefieldEnded: Boolean(opts?.minefieldEnded),
    guest: Boolean(opts?.guest),
    completion: opts?.completion,
    review: qs.map((q, i) => {
      const a = answers.find((x) => x.index === i)
      return {
        index: i,
        prompt: q.prompt,
        yours: a?.answer ?? '',
        right: rightAnswerText(q),
        correct: Boolean(a?.correct),
        timedOut: Boolean(a?.timedOut),
      }
    }),
  }
}

export async function startAttempt(
  quizId: number,
  challengeId?: number,
  tournamentId?: number,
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
    if (ch.mode === 'individual' || ch.mode === 'random') {
      const inPlayers = (ch.players ?? []).some((p: any) => sameId(p, r.player.id))
      if (!inPlayers) return { ok: false, message: 'You are not entered in this challenge.' }
    } else {
      const mine = await payload.count({
        collection: 'quiz-groups',
        where: {
          and: [{ id: { in: (ch.groups ?? []).map(idOf) } }, { members: { equals: r.player.id } }],
        },
        overrideAccess: true,
      })
      if (!mine.totalDocs) return { ok: false, message: 'You are not in a group in this challenge.' }
    }
    where = [{ challenge: { equals: ch.id } }]
  } else if (tournamentId) {
    const t: any = await payload
      .findByID({ collection: 'quiz-tournaments', id: tournamentId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!t || t.status === 'closed') return { ok: false, message: 'This competition is closed.' }
    if (t.endsAt && Date.parse(String(t.endsAt)) < Date.now()) {
      return { ok: false, message: 'This tournament window has ended.' }
    }
    const roundOk = (t.quizzes ?? []).some((q: any) => sameId(q, quiz.id))
    if (!roundOk) return { ok: false, message: 'This quiz is not part of that competition.' }
    if (t.participantMode === 'group') {
      const gIds = (t.groups ?? []).map(idOf).filter(Boolean)
      const mine = gIds.length
        ? await payload.count({
            collection: 'quiz-groups',
            where: {
              and: [{ id: { in: gIds } }, { members: { equals: r.player.id } }],
            },
            overrideAccess: true,
          })
        : { totalDocs: 0 }
      if (!mine.totalDocs) return { ok: false, message: 'Join with a group first to play this round.' }
    } else {
      const inPlayers = (t.players ?? []).some((p: any) => sameId(p, r.player.id))
      if (!inPlayers) return { ok: false, message: 'Join the competition first to play this round.' }
    }
    where = [{ tournament: { equals: t.id } }]
  } else {
    if (quiz.visibility === 'private')
      return { ok: false, message: 'This quiz is only for group challenges.' }
    where = [{ challenge: { exists: false } }, { tournament: { exists: false } }]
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

  if (challengeId || tournamentId) {
    if (mineAll.length) {
      return {
        ok: false,
        message: tournamentId
          ? 'You have already played this round in the competition.'
          : 'You have already played this challenge.',
      }
    }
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
      tournament: tournamentId ?? undefined,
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
  return { payload, attempt, quiz, player: r.player } as const
}

export async function getAttemptState(attemptId: number): Promise<PlayState> {
  const L = await loadAll(attemptId)
  if ('err' in L) return { status: 'error', message: L.err! }
  const { payload, attempt, quiz, player } = L
  const qs: QDoc[] = quiz.questions ?? []
  const total = qs.length
  const answers: any[] = [...(attempt.answers ?? [])]
  const mode = formatOf(quiz)

  if (attempt.status === 'finished') {
    return finishedState(qs, answers, { minefieldEnded: Boolean(attempt.minefieldEnded) })
  }

  const timer = timerActive(quiz)
  const limit = quiz.secondsPerQuestion ?? 40
  let idx: number = attempt.currentIndex ?? 0
  let sentAt: number | null = attempt.questionSentAt
    ? new Date(attempt.questionSentAt).getTime()
    : null
  let changed = false
  let minefieldEnded = false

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
    if (mode === 'minefield') {
      minefieldEnded = true
      break
    }
  }
  if (!minefieldEnded && idx < total && !sentAt) {
    sentAt = Date.now()
    changed = true
  }
  if (changed || idx >= total || minefieldEnded) {
    const done = await save(payload, attempt.id, answers, idx, sentAt, total, { minefieldEnded })
    if (done) {
      const completion = await recordAttemptCompletion(payload, player.id, quiz, {
        id: attempt.id,
        answers,
        minefieldEnded,
      })
      return finishedState(qs, answers, { minefieldEnded, completion })
    }
  }

  const q = qs[idx]
  const hs = helperStateFor(attempt.helpersUsed, idx)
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
    formatMode: mode,
    helpersAllowed: areHelpersAllowed({
      challengeId: attempt.challenge,
      tournamentId: attempt.tournament,
    }),
    pointsBalance: Math.max(0, Math.floor(Number(player.pointsBalance ?? 0))),
    eliminated: hs.eliminated,
    hintText: hs.hintText,
    revealedAnswer: hs.revealedAnswer,
  }
}

export async function applyQuizHelper(
  attemptId: number,
  index: number,
  kind: HelperKind,
): Promise<HelperResult> {
  const L = await loadAll(attemptId)
  if ('err' in L) return { ok: false, message: L.err! }
  const { payload, attempt, quiz, player } = L

  if (!areHelpersAllowed({ challengeId: attempt.challenge, tournamentId: attempt.tournament })) {
    return { ok: false, message: 'Helpers are disabled in challenges, leagues, and tournaments.' }
  }
  if (attempt.status !== 'in_progress') {
    return { ok: false, message: 'This attempt is already finished.' }
  }
  const idx: number = attempt.currentIndex ?? 0
  const qs: QDoc[] = quiz.questions ?? []
  if (index !== idx || idx >= qs.length) {
    return { ok: false, message: 'That question is no longer current.' }
  }
  if (!['peek', 'length', 'eliminate', 'reveal'].includes(kind)) {
    return { ok: false, message: 'Invalid helper.' }
  }

  const q = qs[idx]
  if (kind === 'eliminate' && q.type !== 'choice') {
    return { ok: false, message: '50/50 only works on multiple-choice questions.' }
  }
  if ((kind === 'peek' || kind === 'length') && q.type !== 'text') {
    return { ok: false, message: 'This hint is only for written-answer questions.' }
  }

  const cost = HELPER_COST[kind]
  const spend = await applyPointsLedgerEntry(payload, {
    playerId: player.id,
    delta: -cost,
    reason: HELPER_REASON[kind],
    idempotencyKey: `helper:${attempt.id}:${idx}:${kind}`,
    quizId: quiz.id,
    attemptId: attempt.id,
  })
  if (!spend.ok) return { ok: false, message: spend.message }

  const hs = helperStateFor(attempt.helpersUsed, idx)
  const right = rightAnswerText(q)
  const nextEntry: Record<string, any> = { ...(hs.bag[String(idx)] ?? {}) }
  const res: HelperResult = { ok: true, kind, balanceAfter: spend.balanceAfter }

  if (kind === 'peek') {
    nextEntry.hintText = buildPeekHint(right)
    res.hintText = nextEntry.hintText
  } else if (kind === 'length') {
    const len = buildLengthHint(right)
    nextEntry.hintText = nextEntry.hintText ? `${nextEntry.hintText} · ${len}` : len
    res.hintText = nextEntry.hintText
  } else if (kind === 'eliminate') {
    const correctIndex = Math.max(0, (q.correctOption ?? 1) - 1)
    const removed = pickWrongIndicesToEliminate(optionTexts(q).length, correctIndex, 2)
    nextEntry.eliminated = removed
    res.eliminated = removed
  } else if (kind === 'reveal') {
    nextEntry.revealedAnswer = right
    nextEntry.revealed = true
    res.revealedAnswer = right
  }

  const nextBag = { ...hs.bag, [String(idx)]: nextEntry }
  await payload.update({
    collection: 'quiz-attempts',
    id: attempt.id,
    data: { helpersUsed: nextBag } as any,
    overrideAccess: true,
  })

  return res
}

export async function submitAnswer(
  attemptId: number,
  index: number,
  option: number | null,
  text: string,
): Promise<AnswerResult> {
  const L = await loadAll(attemptId)
  if ('err' in L) return { ok: false, message: L.err! }
  const { payload, attempt, quiz, player } = L
  const qs: QDoc[] = quiz.questions ?? []
  if (attempt.status !== 'in_progress') return { ok: false, message: 'This attempt is finished.' }
  const idx: number = attempt.currentIndex ?? 0
  if (index !== idx || idx >= qs.length)
    return { ok: false, message: 'That question is no longer current.' }
  if (!attempt.questionSentAt) return { ok: false, message: 'Question not started.' }

  const timer = timerActive(quiz)
  const mode = formatOf(quiz)
  const limitMs = (quiz.secondsPerQuestion ?? 40) * 1000
  const elapsed = Date.now() - new Date(attempt.questionSentAt).getTime()
  const timedOut = timer && elapsed > limitMs + GRACE_MS
  const q = qs[idx]
  const clean = String(text ?? '').slice(0, 120)
  const correct =
    !timedOut &&
    grade(q, option, clean, { ignoreDefaultWords: quiz.ignoreDefaultWords !== false })
  const ms = timedOut ? limitMs : Math.min(elapsed, MAX_Q_MS)
  const hs = helperStateFor(attempt.helpersUsed, idx)
  const wasRevealed = Boolean(hs.bag[String(idx)]?.revealed)
  const points = wasRevealed ? 0 : pointsFor(correct, timer, limitMs, ms)
  const minefieldEnded = mode === 'minefield' && !correct

  const answers: any[] = [
    ...(attempt.answers ?? []),
    {
      index: idx,
      answer: q.type === 'choice' ? (option !== null ? (optionTexts(q)[option] ?? '') : '') : clean,
      correct,
      ms,
      points,
      timedOut,
      revealed: wasRevealed,
    },
  ]
  const done = await save(payload, attempt.id, answers, idx + 1, null, qs.length, {
    minefieldEnded,
  })
  if (done) {
    await recordAttemptCompletion(payload, player.id, quiz, {
      id: attempt.id,
      answers,
      minefieldEnded,
    })

    // Auto-settle 1v1 Elo as soon as both players finish (no manual Close bottleneck)
    const chId = idOf(attempt.challenge)
    if (chId) {
      try {
        const [{ getEloActivationStatus }, { computeEloDelta, ELO_DEFAULT_RATING }] =
          await Promise.all([import('@/lib/quizRank'), import('@/lib/quizGeoElo')])
        const ch: any = await payload
          .findByID({ collection: 'quiz-challenges', id: chId, depth: 0, overrideAccess: true })
          .catch(() => null)
        if (
          ch &&
          (ch.mode === 'individual' || ch.mode === 'random') &&
          !ch.eloApplied &&
          Array.isArray(ch.players) &&
          ch.players.length === 2
        ) {
          const eloStatus = await getEloActivationStatus()
          if (eloStatus.active) {
            const pIds = ch.players.map(idOf).filter(Boolean).map(Number)
            const attRes = await payload.find({
              collection: 'quiz-attempts',
              where: {
                and: [{ challenge: { equals: chId } }, { status: { equals: 'finished' } }],
              },
              limit: 10,
              depth: 0,
              overrideAccess: true,
            })
            const a1 = (attRes.docs as any[]).find((x) => Number(idOf(x.player)) === pIds[0])
            const a2 = (attRes.docs as any[]).find((x) => Number(idOf(x.player)) === pIds[1])
            if (a1 && a2) {
              const [p1, p2] = await Promise.all([
                payload.findByID({ collection: 'quiz-players', id: pIds[0], depth: 0, overrideAccess: true }),
                payload.findByID({ collection: 'quiz-players', id: pIds[1], depth: 0, overrideAccess: true }),
              ])
              const s1 = Number(a1.score ?? 0)
              const s2 = Number(a2.score ?? 0)
              const ms1 = Number(a1.totalMs ?? 0)
              const ms2 = Number(a2.totalMs ?? 0)
              const scoreA: 0 | 0.5 | 1 =
                s1 > s2 || (s1 === s2 && ms1 < ms2)
                  ? 1
                  : s1 === s2 && ms1 === ms2
                    ? 0.5
                    : 0
              const delta = computeEloDelta(
                Number((p1 as any)?.eloRating ?? ELO_DEFAULT_RATING),
                Number((p2 as any)?.eloRating ?? ELO_DEFAULT_RATING),
                scoreA,
              )
              await Promise.all([
                payload.update({
                  collection: 'quiz-players',
                  id: pIds[0],
                  data: {
                    eloRating: delta.ratingA,
                    eloMatches: Math.max(0, Math.floor(Number((p1 as any)?.eloMatches ?? 0))) + 1,
                  },
                  overrideAccess: true,
                }),
                payload.update({
                  collection: 'quiz-players',
                  id: pIds[1],
                  data: {
                    eloRating: delta.ratingB,
                    eloMatches: Math.max(0, Math.floor(Number((p2 as any)?.eloMatches ?? 0))) + 1,
                  },
                  overrideAccess: true,
                }),
                payload.update({
                  collection: 'quiz-challenges',
                  id: chId,
                  data: {
                    eloApplied: true,
                    winnerPlayer: scoreA === 1 ? pIds[0] : scoreA === 0 ? pIds[1] : null,
                  } as any,
                  overrideAccess: true,
                }),
              ])
            }
          }
        }
      } catch {
        // Non-fatal: attempt completion still succeeds cleanly
      }
    }
  }
  return {
    ok: true,
    correct,
    right: rightAnswerText(q),
    explanation: q.explanation ?? null,
    points,
    timedOut,
    done,
    minefieldEnded,
  }
}

// ── Anonymous / Guest play (public non-prize quizzes only; answers never leave the server) ──

function isGuestPlayable(quiz: any): boolean {
  if (!quiz || quiz.status !== 'live' || quiz.visibility !== 'public') return false
  const prizes = Array.isArray(quiz.prizes) ? quiz.prizes : []
  return prizes.length === 0
}

export async function getGuestQuestion(
  quizId: number,
  index: number,
): Promise<PlayState> {
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!isGuestPlayable(quiz)) {
    return { status: 'error', message: 'Log in with a quiz profile to play this quiz.' }
  }
  const qs: QDoc[] = quiz.questions ?? []
  if (index < 0 || index >= qs.length) {
    return { status: 'error', message: 'Question out of range.' }
  }
  const q = qs[index]
  return {
    status: 'question',
    index,
    total: qs.length,
    type: q.type,
    prompt: q.prompt,
    options: q.type === 'choice' ? optionTexts(q) : [],
    secondsLeft: null,
    limit: quiz.secondsPerQuestion ?? 40,
    timer: false, // Guest mode is untimed practice; competitive timing requires login
    score: 0,
    formatMode: formatOf(quiz),
    helpersAllowed: false,
    pointsBalance: 0,
    eliminated: [],
    hintText: null,
    revealedAnswer: null,
  }
}

export async function submitGuestAnswer(
  quizId: number,
  index: number,
  option: number | null,
  text: string,
): Promise<AnswerResult & { yours?: string }> {
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!isGuestPlayable(quiz)) {
    return { ok: false, message: 'Log in with a quiz profile to play this quiz.' }
  }
  const qs: QDoc[] = quiz.questions ?? []
  if (index < 0 || index >= qs.length) {
    return { ok: false, message: 'Question out of range.' }
  }
  const q = qs[index]
  const clean = String(text ?? '').slice(0, 120)
  const correct = grade(q, option, clean, {
    ignoreDefaultWords: quiz.ignoreDefaultWords !== false,
  })
  const minefieldEnded = formatOf(quiz) === 'minefield' && !correct
  return {
    ok: true,
    correct,
    right: rightAnswerText(q),
    explanation: q.explanation ?? null,
    points: correct ? 100 : 0,
    timedOut: false,
    done: minefieldEnded || index + 1 >= qs.length,
    minefieldEnded,
    yours: q.type === 'choice' ? (option !== null ? (optionTexts(q)[option] ?? '') : '') : clean,
  }
}
