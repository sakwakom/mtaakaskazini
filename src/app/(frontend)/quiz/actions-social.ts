/**
 * actions-social.ts
 * Server actions for Sporcle-inspired social & retention features:
 * - toggleQuizKudos(): toggle kudos on a public quiz
 * - toggleFollowPlayer(): one-way follow/unfollow on a public profile
 * - redeemStreakSaver(): spend KI Points to bridge a 1-day missed Nairobi streak
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { revalidatePath } from 'next/cache'
import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { applyPointsLedgerEntry } from '@/lib/quizBadges'
import { periodKeys } from '@/lib/quizCore'
import { STREAK_SAVER_COST } from '@/lib/quizEconomy'
import { canUseStreakSaver } from '@/lib/quizProgression'
import { go } from '@/lib/quizNav'

export async function toggleQuizKudos(
  quizId: number,
): Promise<{ ok: true; liked: boolean; count: number } | { ok: false; message: string }> {
  const r = await requirePlayer()
  if (!r.ok) return { ok: false, message: 'Log in with a quiz profile to give kudos.' }
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz || quiz.visibility !== 'public') {
    return { ok: false, message: 'Quiz not found.' }
  }

  const existing: any[] = Array.isArray(quiz.kudosPlayers) ? quiz.kudosPlayers.map(idOf) : []
  const already = existing.some((id) => sameId(id, r.player.id))
  const nextIds = already
    ? existing.filter((id) => !sameId(id, r.player.id))
    : [...existing, r.player.id]

  await payload.update({
    collection: 'quizzes',
    id: quiz.id,
    data: { kudosPlayers: nextIds, kudosCount: nextIds.length } as any,
    overrideAccess: true,
  })
  revalidatePath(`/quiz/${quiz.slug}`)
  return { ok: true, liked: !already, count: nextIds.length }
}

export async function toggleFollowPlayer(
  targetUsername: string,
): Promise<{ ok: true; following: boolean; count: number } | { ok: false; message: string }> {
  const r = await requirePlayer()
  if (!r.ok) return { ok: false, message: 'Log in with a quiz profile to follow players.' }
  const clean = String(targetUsername ?? '').trim().toLowerCase()
  if (!clean) return { ok: false, message: 'Player not found.' }

  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'quiz-players',
    where: { usernameLower: { equals: clean } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const target: any = found.docs[0]
  if (!target) return { ok: false, message: 'Player not found.' }
  if (sameId(target.id, r.player.id)) {
    return { ok: false, message: 'You cannot follow yourself.' }
  }

  const existing: any[] = Array.isArray(target.followers) ? target.followers.map(idOf) : []
  const already = existing.some((id) => sameId(id, r.player.id))
  const nextIds = already
    ? existing.filter((id) => !sameId(id, r.player.id))
    : [...existing, r.player.id]

  await payload.update({
    collection: 'quiz-players',
    id: target.id,
    data: { followers: nextIds } as any,
    overrideAccess: true,
  })
  revalidatePath(`/quiz/u/${target.username}`)
  return { ok: true, following: !already, count: nextIds.length }
}

export async function redeemStreakSaver() {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/profile', r.message)
  const payload = await getPayloadClient()
  const todayKey = periodKeys().day
  const check = canUseStreakSaver({
    lastPlayedDay: r.player.lastPlayedDay,
    currentStreak: r.player.streakCount,
    todayKey,
  })
  if (!check.allowed || !check.bridgeDay) {
    go('/quiz/profile', 'Streak Saver is available only when you missed exactly one day.')
  }

  const spend = await applyPointsLedgerEntry(payload, {
    playerId: r.player.id,
    delta: -STREAK_SAVER_COST,
    reason: 'streak-saver',
    idempotencyKey: `streak-saver:${r.player.id}:${check.bridgeDay}`,
  })
  if (!spend.ok) go('/quiz/profile', spend.message)

  await payload.update({
    collection: 'quiz-players',
    id: r.player.id,
    data: { lastPlayedDay: check.bridgeDay } as any,
    overrideAccess: true,
  })
  revalidatePath('/quiz/profile')
  go('/quiz/profile', `Streak saved! Play a quiz today to continue your ${r.player.streakCount}-day streak.`)
}
