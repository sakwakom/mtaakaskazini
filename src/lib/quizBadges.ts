/**
 * quizBadges.ts
 * Server-side helpers for KI Points append-only ledger mutations, Nairobi daily streaks,
 * Kurutu -> Stude -> Master -> Otero rank recalculation, and permanent badge awards.
 * Never exposes private fields (phone, email, first/last name).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { idOf } from './quizAccess'
import { periodKeys } from './quizCore'
import {
  DAILY_PLAY_POINTS,
  INITIAL_POINTS_GRANT,
  PERFECT_QUIZ_BONUS,
  STREAK_7_BONUS,
  canAfford,
  type LedgerReason,
} from './quizEconomy'
import {
  computeRank,
  computeUpdatedStreak,
  evaluateNewBadges,
  normalizeRank,
  type PlayerProgressStats,
  type QuizRankKey,
} from './quizProgression'
import { computeSoloSkillUpdate, updateQuizDifficultyStats } from './quizRatings'

/**
 * Append-only KI Points ledger mutation with idempotency protection.
 * Returns { ok: false, reason } if insufficient funds (for negative delta) or DB error.
 */
export async function applyPointsLedgerEntry(
  payload: any,
  params: {
    playerId: number | string
    delta: number
    reason: LedgerReason
    idempotencyKey: string
    quizId?: number | string | null
    attemptId?: number | string | null
  },
): Promise<{ ok: true; balanceAfter: number; duplicate?: boolean } | { ok: false; message: string }> {
  try {
    if (!payload?.db?.pool) {
      return { ok: false, message: 'Database unavailable.' }
    }
    const existing = await payload.find({
      collection: 'quiz-points-ledger',
      where: { idempotencyKey: { equals: params.idempotencyKey } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing.docs.length > 0) {
      return {
        ok: true,
        balanceAfter: Number((existing.docs[0] as any).balanceAfter ?? 0),
        duplicate: true,
      }
    }

    const player: any = await payload
      .findByID({
        collection: 'quiz-players',
        id: params.playerId,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null)
    if (!player) return { ok: false, message: 'Player profile not found.' }

    const currentBalance = Math.max(0, Math.floor(Number(player.pointsBalance ?? 0)))
    const delta = Math.trunc(Number(params.delta))
    if (delta < 0 && !canAfford(currentBalance, Math.abs(delta))) {
      return {
        ok: false,
        message: `Need ${Math.abs(delta)} KI Points (you have ${currentBalance}).`,
      }
    }
    const balanceAfter = Math.max(0, currentBalance + delta)

    await payload.create({
      collection: 'quiz-points-ledger',
      data: {
        player: player.id,
        delta,
        reason: params.reason,
        balanceAfter,
        quiz: params.quizId ?? undefined,
        attempt: params.attemptId ?? undefined,
        idempotencyKey: params.idempotencyKey,
      },
      overrideAccess: true,
    })

    await payload.update({
      collection: 'quiz-players',
      id: player.id,
      data: { pointsBalance: balanceAfter },
      overrideAccess: true,
    })

    return { ok: true, balanceAfter }
  } catch {
    return { ok: false, message: 'Could not update KI Points balance.' }
  }
}

export async function grantInitialPlayerSetup(payload: any, playerId: number | string) {
  try {
    await applyPointsLedgerEntry(payload, {
      playerId,
      delta: INITIAL_POINTS_GRANT,
      reason: 'initial-grant',
      idempotencyKey: `initial-grant:${playerId}`,
    })
    await payload.update({
      collection: 'quiz-players',
      id: playerId,
      data: {
        rank: 'kurutu',
        badges: [
          {
            code: 'tier-kurutu',
            label: 'Kurutu',
            description: 'Joined the Kaskazini Intel quiz arena.',
            awardedAt: new Date().toISOString(),
          },
        ],
      },
      overrideAccess: true,
    })
  } catch {
    // Non-blocking: profile creation succeeds even if bonus grant fails
  }
}

/**
 * Computes lifetime progression stats for a player from finished attempts, wins, and created quizzes.
 */
export async function computePlayerStats(
  payload: any,
  player: any,
): Promise<PlayerProgressStats & { totalScore: number; totalCorrect: number; totalQuestions: number }> {
  const [attemptsRes, challengeWinsRes, tournamentWinsRes, createdRes] = await Promise.all([
    payload.find({
      collection: 'quiz-attempts',
      where: {
        and: [{ player: { equals: player.id } }, { status: { equals: 'finished' } }],
      },
      limit: 5000,
      pagination: false,
      depth: 1,
      overrideAccess: true,
    }),
    payload.count({
      collection: 'quiz-challenges',
      where: { winnerPlayer: { equals: player.id } },
      overrideAccess: true,
    }),
    payload.count({
      collection: 'quiz-tournaments',
      where: { winnerPlayer: { equals: player.id } },
      overrideAccess: true,
    }),
    payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { owner: { equals: idOf(player.user) } },
          { status: { in: ['live', 'closed'] } },
        ],
      },
      limit: 200,
      depth: 0,
      overrideAccess: true,
    }),
  ])

  const attempts = (attemptsRes.docs ?? []) as any[]
  const categorySet = new Set<string>()
  const categoryCounts: Record<string, number> = {}
  let totalScore = 0
  let totalCorrect = 0
  let totalQuestions = 0
  let perfectQuizzes = 0

  for (const a of attempts) {
    totalScore += Number(a.score ?? 0)
    const answers = Array.isArray(a.answers) ? a.answers : []
    const correct = answers.filter((x: any) => x?.correct).length
    const quiz = typeof a.quiz === 'object' && a.quiz ? a.quiz : null
    const qCount = Math.max(answers.length, Array.isArray(quiz?.questions) ? quiz.questions.length : 0)
    totalCorrect += correct
    totalQuestions += qCount
    if (qCount > 0 && correct === qCount && !a.minefieldEnded) perfectQuizzes += 1

    const catLabel =
      (quiz && typeof quiz.category === 'object' && quiz.category?.title) ||
      (quiz?.topic ? String(quiz.topic) : '')
    const cleanCat = catLabel.trim()
    if (cleanCat) {
      const k = cleanCat.toLowerCase()
      categorySet.add(k)
      categoryCounts[cleanCat] = (categoryCounts[cleanCat] ?? 0) + 1
    }
  }

  const createdDocs = (createdRes.docs ?? []) as any[]
  const editorsPicks = createdDocs.filter((q) => Boolean(q.editorsPick)).length

  return {
    finishedPlays: attempts.length,
    distinctCategories: categorySet.size,
    avgAccuracy: totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0,
    perfectQuizzes,
    streakCount: Number(player.streakCount ?? 0),
    longestStreak: Number(player.longestStreak ?? 0),
    challengeWins: Number(challengeWinsRes.totalDocs ?? 0),
    tournamentWins: Number(tournamentWinsRes.totalDocs ?? 0),
    publishedQuizzes: createdDocs.length,
    editorsPicks,
    categoryCounts,
    totalScore,
    totalCorrect,
    totalQuestions,
  }
}

/**
 * Updates streak, rank, permanent badges, quiz playCount, and awards KI Points on attempt finish.
 * Non-fatal: never breaks quiz completion response if secondary reward updates fail.
 */
export async function recordAttemptCompletion(
  payload: any,
  playerId: number | string,
  quiz: any,
  attempt: { id: number | string; answers: any[]; minefieldEnded?: boolean },
): Promise<{ newBadges: { code: string; label: string }[]; pointsEarned: number; rank: QuizRankKey; streakCount: number }> {
  try {
    const player: any = await payload
      .findByID({ collection: 'quiz-players', id: playerId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!player) return { newBadges: [], pointsEarned: 0, rank: 'kurutu', streakCount: 0 }

    const todayKey = periodKeys().day
    const streak = computeUpdatedStreak({
      lastPlayedDay: player.lastPlayedDay,
      currentStreak: player.streakCount,
      longestStreak: player.longestStreak,
      todayKey,
    })

    const qTotal = Math.max(attempt.answers.length, Array.isArray(quiz?.questions) ? quiz.questions.length : 0)
    const correctForRating = attempt.answers.filter((a: any) => a?.correct).length
    const attemptAccuracyPct = qTotal > 0 ? (correctForRating / qTotal) * 100 : 0
    const avgMsPerQuestion =
      attempt.answers.length > 0
        ? attempt.answers.reduce((s: number, a: any) => s + (Number(a?.ms) || 0), 0) /
          attempt.answers.length
        : null
    const limitMsPerQ = quiz?.timerEnabled ? Number(quiz.secondsPerQuestion ?? 40) * 1000 : null

    const diffUpdate = updateQuizDifficultyStats({
      priorAvgPct: quiz?.difficultyAvgPct,
      priorAttempts: quiz?.difficultyAttempts,
      attemptAccuracyPct,
    })

    const skillUpdate = computeSoloSkillUpdate({
      currentRating: player.soloRating,
      currentMatches: player.soloMatches,
      attemptAccuracyPct,
      quizAvgAccuracyPct: quiz?.difficultyAvgPct,
      questionCount: Math.max(1, qTotal),
      avgMsPerQuestion,
      timeLimitMsPerQuestion: limitMsPerQ,
    })

    // Update streak & solo skill rating fields first so stats reflect latest state
    await payload.update({
      collection: 'quiz-players',
      id: player.id,
      data: {
        streakCount: streak.streakCount,
        longestStreak: streak.longestStreak,
        lastPlayedDay: streak.lastPlayedDay,
        soloRating: skillUpdate.nextRating,
        soloMatches: Math.max(0, Math.floor(Number(player.soloMatches ?? 0))) + 1,
      },
      overrideAccess: true,
    })

    // Increment quiz play count & rolling difficulty stats
    if (quiz?.id) {
      await payload
        .update({
          collection: 'quizzes',
          id: quiz.id,
          data: {
            playCount: Number(quiz.playCount ?? 0) + 1,
            difficultyAvgPct: diffUpdate.avgPct,
            difficultyAttempts: diffUpdate.attempts,
          },
          overrideAccess: true,
        })
        .catch(() => null)
    }

    // Recompute rank & append newly earned permanent badges
    const freshPlayer = { ...player, ...streak }
    const stats = await computePlayerStats(payload, freshPlayer)
    const nextRank = computeRank(stats)
    const existingBadges: any[] = Array.isArray(player.badges) ? player.badges : []
    const existingCodes = existingBadges.map((b) => String(b.code))
    const newlyEarned = evaluateNewBadges(stats, existingCodes, nextRank)

    const mergedBadges = [
      ...existingBadges.map(({ id: _id, ...rest }) => rest),
      ...newlyEarned.map((b) => ({
        code: b.code,
        label: b.label,
        description: b.description,
        awardedAt: new Date().toISOString(),
      })),
    ]

    if (nextRank !== normalizeRank(player.rank) || newlyEarned.length > 0) {
      await payload.update({
        collection: 'quiz-players',
        id: player.id,
        data: { rank: nextRank, badges: mergedBadges },
        overrideAccess: true,
      })
    }

    // Award KI Points (idempotent per day / attempt / streak milestone)
    let pointsEarned = 0
    if (streak.advanced) {
      const r = await applyPointsLedgerEntry(payload, {
        playerId: player.id,
        delta: DAILY_PLAY_POINTS,
        reason: 'daily-play',
        idempotencyKey: `daily-play:${player.id}:${todayKey}`,
        quizId: quiz?.id,
        attemptId: attempt.id,
      })
      if (r.ok && !r.duplicate) pointsEarned += DAILY_PLAY_POINTS
    }

    const qCount = Math.max(attempt.answers.length, Array.isArray(quiz?.questions) ? quiz.questions.length : 0)
    const correctCount = attempt.answers.filter((a: any) => a?.correct).length
    if (qCount > 0 && correctCount === qCount && !attempt.minefieldEnded) {
      const r = await applyPointsLedgerEntry(payload, {
        playerId: player.id,
        delta: PERFECT_QUIZ_BONUS,
        reason: 'perfect-quiz',
        idempotencyKey: `perfect-quiz:${attempt.id}`,
        quizId: quiz?.id,
        attemptId: attempt.id,
      })
      if (r.ok && !r.duplicate) pointsEarned += PERFECT_QUIZ_BONUS
    }

    if (streak.advanced && streak.streakCount > 0 && streak.streakCount % 7 === 0) {
      const r = await applyPointsLedgerEntry(payload, {
        playerId: player.id,
        delta: STREAK_7_BONUS,
        reason: 'streak-bonus',
        idempotencyKey: `streak-bonus:${player.id}:${streak.streakCount}:${todayKey}`,
        quizId: quiz?.id,
        attemptId: attempt.id,
      })
      if (r.ok && !r.duplicate) pointsEarned += STREAK_7_BONUS
    }

    return {
      newBadges: newlyEarned.map((b) => ({ code: b.code, label: b.label })),
      pointsEarned,
      rank: nextRank,
      streakCount: streak.streakCount,
    }
  } catch {
    return { newBadges: [], pointsEarned: 0, rank: 'kurutu', streakCount: 0 }
  }
}
