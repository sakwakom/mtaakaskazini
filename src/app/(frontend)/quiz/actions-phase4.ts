/**
 * actions-phase4.ts
 * Server actions for Phase 4 features:
 *  - Quests / Playlists reward claim (idempotent via KI Points ledger)
 *  - Live Trivia Night sessions tied to Events (host controls + server-graded team answers;
 *    answer keys are NEVER sent to team clients)
 */
'use server'

import { getPayloadClient } from '@/lib/articles'
import { isEditorOrAdmin } from '@/access/roles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { applyPointsLedgerEntry } from '@/lib/quizBadges'
import { grade, randomCode } from '@/lib/quizCore'
import { computeQuestProgress } from '@/lib/quizGeoElo'
import { go } from '@/lib/quizNav'

export type TriviaNightEntry = {
  teamName: string
  score: number
  lastAnswerIndex: number
  lastCorrect: boolean
  updatedAt: string
}

export async function claimQuestReward(form: FormData) {
  const questId = Number(form.get('questId'))
  const slug = String(form.get('slug') ?? '').trim()
  const back = slug ? `/quiz/quests/${encodeURIComponent(slug)}` : '/quiz/quests'
  const r = await requirePlayer()
  if (!r.ok) go(back, r.message)
  if (!Number.isFinite(questId) || questId <= 0) go('/quiz/quests', 'Invalid quest.')

  const payload = await getPayloadClient()
  const quest: any = await payload
    .findByID({ collection: 'quiz-quests', id: questId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quest || quest.status !== 'live') go('/quiz/quests', 'That quest is not available.')

  const quizIds = (quest.quizzes ?? []).map(idOf).filter(Boolean).map(Number)
  if (!quizIds.length) go(back, 'This quest has no quizzes yet.')

  const attempts = await payload.find({
    collection: 'quiz-attempts',
    where: {
      and: [
        { player: { equals: r.player.id } },
        { status: { equals: 'finished' } },
        { quiz: { in: quizIds } },
      ],
    },
    limit: 500,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  const finishedQuizIds = attempts.docs.map((a: any) => String(idOf(a.quiz)))
  const progress = computeQuestProgress(quizIds, finishedQuizIds)
  if (!progress.done) {
    go(back, `Finish all ${progress.total} quizzes first (${progress.completed}/${progress.total} done).`)
  }

  const rewardPoints = Math.max(0, Math.floor(Number(quest.rewardPoints ?? 0)))
  let msg = 'Quest completed!'

  if (rewardPoints > 0) {
    const ledgerRes = await applyPointsLedgerEntry(payload, {
      playerId: r.player.id,
      delta: rewardPoints,
      reason: 'quest-reward' as any,
      idempotencyKey: `quest-reward:${r.player.id}:${quest.id}`,
    })
    if (ledgerRes.ok && ledgerRes.duplicate) {
      msg = 'You already claimed this quest reward.'
    } else if (ledgerRes.ok) {
      msg = `Quest complete! +${rewardPoints} KI Points awarded.`
    } else {
      msg = ledgerRes.message
    }
  }

  // Optional persistent badge award
  const badgeCode = String(quest.rewardBadgeCode ?? '').trim()
  if (badgeCode) {
    const fresh: any = await payload
      .findByID({ collection: 'quiz-players', id: r.player.id, depth: 0, overrideAccess: true })
      .catch(() => null)
    const existingBadges: any[] = Array.isArray(fresh?.badges) ? fresh.badges : []
    if (!existingBadges.some((b) => String(b.code) === badgeCode)) {
      await payload.update({
        collection: 'quiz-players',
        id: r.player.id,
        data: {
          badges: [
            ...existingBadges.map(({ id: _id, ...rest }) => rest),
            {
              code: badgeCode,
              label: quest.title,
              description: `Completed the "${quest.title}" quest.`,
              awardedAt: new Date().toISOString(),
            },
          ],
        } as any,
        overrideAccess: true,
      })
    }
  }

  go(back, msg)
}

export async function createTriviaNight(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/trivia-night', r.message)

  const title = String(form.get('title') ?? '').trim().slice(0, 80)
  const quizId = Number(form.get('quizId'))
  const eventId = Number(form.get('eventId')) || null

  if (title.length < 3) go('/quiz/trivia-night', 'Give your Trivia Night a title (3+ characters).')
  if (!Number.isFinite(quizId) || quizId <= 0) go('/quiz/trivia-night', 'Choose a quiz to host.')

  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz || quiz.status !== 'live' || (quiz.visibility === 'private' && !sameId(quiz.owner, r.user.id))) {
    go('/quiz/trivia-night', 'Choose an open live quiz.')
  }

  let validEventId: number | undefined
  if (eventId) {
    const ev: any = await payload
      .findByID({ collection: 'events', id: eventId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (ev) validEventId = Number(ev.id)
  }

  let session: any = null
  for (let i = 0; i < 5 && !session; i++) {
    try {
      session = await payload.create({
        collection: 'quiz-trivia-nights',
        data: {
          title,
          joinCode: randomCode(6),
          host: r.player.id,
          event: validEventId,
          quiz: quiz.id,
          status: 'lobby',
          currentQuestionIndex: 0,
          showAnswer: false,
          entries: [],
        } as any,
        overrideAccess: true,
      })
    } catch {
      // retry on unique joinCode collision
    }
  }
  if (!session) go('/quiz/trivia-night', 'Could not start Trivia Night. Please try again.')
  go(`/quiz/trivia-night/${session.id}?host=1`, 'Trivia Night lobby ready! Share the code or QR link.')
}

export async function lookupTriviaNightByCode(form: FormData) {
  const code = String(form.get('joinCode') ?? '').trim().toUpperCase()
  const team = String(form.get('teamName') ?? '').trim().slice(0, 32)
  if (!code) go('/quiz/trivia-night', 'Enter the 6-character Trivia Night code.')
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'quiz-trivia-nights',
    where: { joinCode: { equals: code } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const session: any = res.docs[0]
  if (!session) go('/quiz/trivia-night', 'No Live Trivia Night found with that code.')
  const qs = team ? `?team=${encodeURIComponent(team)}` : ''
  go(`/quiz/trivia-night/${session.id}${qs}`)
}

export async function advanceTriviaNight(form: FormData) {
  const id = Number(form.get('nightId'))
  const action = String(form.get('action') ?? '')
  const back = `/quiz/trivia-night/${id}?host=1`
  const r = await requirePlayer()
  if (!r.ok) go(back, r.message)

  const payload = await getPayloadClient()
  const session: any = await payload
    .findByID({ collection: 'quiz-trivia-nights', id, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!session) go('/quiz/trivia-night', 'Trivia Night not found.')

  const isAllowedHost = sameId(session.host, r.player.id) || isEditorOrAdmin(r.user)
  if (!isAllowedHost) go(`/quiz/trivia-night/${id}`, 'Only the host can control this Trivia Night.')

  const totalQuestions = Array.isArray(session.quiz?.questions) ? session.quiz.questions.length : 0
  const idx = Math.max(0, Math.floor(Number(session.currentQuestionIndex ?? 0)))

  if (action === 'start') {
    await payload.update({
      collection: 'quiz-trivia-nights',
      id,
      data: { status: 'live', currentQuestionIndex: 0, showAnswer: false } as any,
      overrideAccess: true,
    })
    go(back, 'Round 1 is live!')
  }
  if (action === 'reveal') {
    await payload.update({
      collection: 'quiz-trivia-nights',
      id,
      data: { showAnswer: true } as any,
      overrideAccess: true,
    })
    go(back, 'Answer revealed on the scoreboard.')
  }
  if (action === 'next') {
    if (idx + 1 >= totalQuestions) {
      await payload.update({
        collection: 'quiz-trivia-nights',
        id,
        data: { status: 'ended', showAnswer: true } as any,
        overrideAccess: true,
      })
      go(back, 'Final question completed — Trivia Night ended!')
    }
    await payload.update({
      collection: 'quiz-trivia-nights',
      id,
      data: { currentQuestionIndex: idx + 1, showAnswer: false } as any,
      overrideAccess: true,
    })
    go(back, `Moved to question ${idx + 2} of ${totalQuestions}.`)
  }
  if (action === 'end') {
    await payload.update({
      collection: 'quiz-trivia-nights',
      id,
      data: { status: 'ended', showAnswer: true } as any,
      overrideAccess: true,
    })
    go(back, 'Trivia Night ended. Final leaderboard saved.')
  }
  go(back)
}

export async function submitTriviaTeamAnswer(form: FormData) {
  const id = Number(form.get('nightId'))
  const joinCode = String(form.get('joinCode') ?? '').trim().toUpperCase()
  const teamName = String(form.get('teamName') ?? '').trim().slice(0, 32)
  const questionIndex = Number(form.get('questionIndex'))
  const rawOption = form.get('option')
  const option = rawOption !== null && rawOption !== '' ? Number(rawOption) : null
  const text = String(form.get('text') ?? '').trim().slice(0, 120)

  const back = `/quiz/trivia-night/${id}?team=${encodeURIComponent(teamName)}`
  if (teamName.length < 2) go(`/quiz/trivia-night/${id}`, 'Enter a team name (2+ characters).')

  const payload = await getPayloadClient()
  const session: any = await payload
    .findByID({ collection: 'quiz-trivia-nights', id, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!session || String(session.joinCode).toUpperCase() !== joinCode) {
    go('/quiz/trivia-night', 'Invalid Trivia Night session or join code.')
  }
  if (session.status !== 'live') {
    go(back, 'Waiting for the host to start or resume the round.')
  }
  if (session.showAnswer) {
    go(back, 'Answers are locked for this question. Wait for the next one!')
  }
  const currentIdx = Math.max(0, Math.floor(Number(session.currentQuestionIndex ?? 0)))
  if (questionIndex !== currentIdx) {
    go(back, 'The host moved to a new question. Refreshing your screen.')
  }

  const questions: any[] = Array.isArray(session.quiz?.questions) ? session.quiz.questions : []
  const q = questions[currentIdx]
  if (!q) go(back, 'Question unavailable.')

  const entries: TriviaNightEntry[] = Array.isArray(session.entries) ? [...session.entries] : []
  const key = teamName.toLowerCase()
  const existingIdx = entries.findIndex((e) => String(e.teamName ?? '').toLowerCase() === key)

  if (existingIdx >= 0 && entries[existingIdx].lastAnswerIndex === currentIdx) {
    go(back, 'Your team already locked in an answer for this question.')
  }

  const isCorrect = grade(q, option, text, {
    ignoreDefaultWords: session.quiz?.ignoreDefaultWords !== false,
  })
  const points = isCorrect ? 100 : 0
  const nowIso = new Date().toISOString()

  if (existingIdx >= 0) {
    entries[existingIdx] = {
      teamName: entries[existingIdx].teamName,
      score: Math.max(0, Number(entries[existingIdx].score ?? 0)) + points,
      lastAnswerIndex: currentIdx,
      lastCorrect: isCorrect,
      updatedAt: nowIso,
    }
  } else {
    if (entries.length >= 100) {
      go(back, 'This Trivia Night room is full (max 100 teams).')
    }
    entries.push({
      teamName,
      score: points,
      lastAnswerIndex: currentIdx,
      lastCorrect: isCorrect,
      updatedAt: nowIso,
    })
  }

  await payload.update({
    collection: 'quiz-trivia-nights',
    id,
    data: { entries } as any,
    overrideAccess: true,
  })

  // Do NOT reveal whether the answer was right or wrong until the host reveals it!
  go(back, `Answer locked in for "${teamName}"! Watch the host screen for the reveal.`)
}
