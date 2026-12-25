/**
 * actions-tournaments.ts
 * Server actions for:
 *  - Group & Individual Leagues / Short-term Tournaments (public or invite-only)
 *  - Individual head-to-head challenges (1v1 or up to 8 players by invite code)
 *  - Live random 1v1 matchmaking backed by PostgreSQL (zero in-memory queues, atomic status guard)
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { randomCode, slugify } from '@/lib/quizCore'
import { canJoinTournament, pickRandomOpponentChallenge } from '@/lib/quizCompetition'
import { go } from '@/lib/quizNav'
import { computeEloDelta, ELO_DEFAULT_RATING } from '@/lib/quizGeoElo'
import { individualChallengeStandings, tournamentStandings } from '@/lib/quizRank'

export async function createTournament(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)

  const title = String(form.get('title') ?? '').trim().slice(0, 100)
  if (title.length < 3) go('/quiz/tournaments', 'Give the league or tournament a title (at least 3 characters).')

  const description = String(form.get('description') ?? '').trim().slice(0, 500)
  const format = form.get('format') === 'short-tournament' ? 'short-tournament' : 'league'
  const participantMode = form.get('participantMode') === 'individual' ? 'individual' : 'group'
  const visibility = form.get('visibility') === 'invite-only' ? 'invite-only' : 'public'
  const maxParticipants = Math.min(Math.max(Math.round(Number(form.get('maxParticipants')) || 16), 2), 64)

  const roundIds = form
    .getAll('quizIds')
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
  const uniqueRoundIds = [...new Set(roundIds)].slice(0, 20)
  if (uniqueRoundIds.length === 0) {
    go('/quiz/tournaments', 'Pick at least one live quiz round.')
  }

  const startsRaw = String(form.get('startsAt') ?? '').trim()
  const endsRaw = String(form.get('endsAt') ?? '').trim()
  const startsAt = startsRaw && Number.isFinite(Date.parse(startsRaw)) ? new Date(startsRaw).toISOString() : undefined
  const endsAt = endsRaw && Number.isFinite(Date.parse(endsRaw)) ? new Date(endsRaw).toISOString() : undefined
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    go('/quiz/tournaments', 'End date must be after start date.')
  }

  const payload = await getPayloadClient()
  const validQuizzes = await payload.find({
    collection: 'quizzes',
    where: {
      and: [
        { id: { in: uniqueRoundIds } },
        { status: { equals: 'live' } },
        { or: [{ visibility: { equals: 'public' } }, { owner: { equals: r.user.id } }] },
      ],
    },
    limit: 20,
    depth: 0,
    overrideAccess: true,
  })
  if (validQuizzes.docs.length === 0) {
    go('/quiz/tournaments', 'Selected quizzes are not open.')
  }

  let hostGroupId: number | undefined
  const groups: number[] = []
  const players: number[] = []

  if (participantMode === 'group') {
    const rawGid = Number(form.get('groupId'))
    if (rawGid > 0) {
      const g: any = await payload
        .findByID({ collection: 'quiz-groups', id: rawGid, depth: 0, overrideAccess: true })
        .catch(() => null)
      if (!g || !sameId(g.owner, r.player.id)) {
        go('/quiz/tournaments', 'Only a group owner can host a group league.')
      }
      hostGroupId = g.id
      groups.push(g.id)
    }
  } else {
    players.push(r.player.id)
  }

  let created: any = null
  for (let i = 0; i < 5 && !created; i++) {
    try {
      const joinCode = randomCode(6)
      created = await payload.create({
        collection: 'quiz-tournaments',
        data: {
          title,
          slug: `${slugify(title)}-${randomCode(4).toLowerCase()}`,
          description,
          format,
          participantMode,
          visibility,
          status: 'open',
          joinCode,
          createdBy: r.player.id,
          hostGroup: hostGroupId,
          quizzes: validQuizzes.docs.map((q) => q.id),
          groups,
          players,
          startsAt,
          endsAt,
          maxParticipants,
        } as any,
        overrideAccess: true,
      })
    } catch {
      // retry unique slug/joinCode collision
    }
  }
  if (!created) go('/quiz/tournaments', 'Could not create competition. Try again.')
  go(`/quiz/tournaments/${created.id}`, 'Competition created. Share the link or join code!')
}

export async function joinTournament(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const payload = await getPayloadClient()

  let t: any = null
  const id = Number(form.get('tournamentId'))
  const code = String(form.get('code') ?? '').trim().toUpperCase()
  if (id > 0) {
    t = await payload
      .findByID({ collection: 'quiz-tournaments', id, depth: 0, overrideAccess: true })
      .catch(() => null)
  } else if (code) {
    t = (
      await payload.find({
        collection: 'quiz-tournaments',
        where: { joinCode: { equals: code } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
  }
  if (!t) go('/quiz/tournaments', 'No competition found with that code.')
  const back = `/quiz/tournaments/${t.id}`

  if (t.visibility === 'invite-only' && code !== String(t.joinCode).toUpperCase()) {
    go(back, 'Enter the valid invite code to join.')
  }

  const currentCount = t.participantMode === 'group' ? (t.groups ?? []).length : (t.players ?? []).length
  const check = canJoinTournament({
    status: t.status,
    endsAt: t.endsAt,
    maxParticipants: t.maxParticipants,
    currentCount,
  })
  if (!check.ok) go(back, check.reason)

  if (t.participantMode === 'group') {
    const gid = Number(form.get('groupId'))
    const group: any = await payload
      .findByID({ collection: 'quiz-groups', id: gid, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!group || !sameId(group.owner, r.player.id)) {
      go(back, 'Only a group owner can enter their group.')
    }
    const existingIds: any[] = (t.groups ?? []).map(idOf)
    if (existingIds.some((x) => String(x) === String(group.id))) {
      go(back, 'Your group is already entered.')
    }
    if (existingIds.length) {
      const others = (
        await payload.find({
          collection: 'quiz-groups',
          where: { id: { in: existingIds } },
          depth: 0,
          limit: 64,
          overrideAccess: true,
        })
      ).docs as any[]
      const taken = new Set(others.flatMap((g) => (g.members ?? []).map((m: any) => String(idOf(m)))))
      if ((group.members ?? []).some((m: any) => taken.has(String(idOf(m))))) {
        go(back, 'A player cannot belong to two groups in the same competition.')
      }
    }
    await payload.update({
      collection: 'quiz-tournaments',
      id: t.id,
      data: { groups: [...existingIds, group.id], status: 'active' } as any,
      overrideAccess: true,
    })
    go(back, `${group.name} joined!`)
  } else {
    const existingIds: any[] = (t.players ?? []).map(idOf)
    if (existingIds.some((x) => String(x) === String(r.player.id))) {
      go(back, 'You are already entered.')
    }
    await payload.update({
      collection: 'quiz-tournaments',
      id: t.id,
      data: { players: [...existingIds, r.player.id], status: 'active' } as any,
      overrideAccess: true,
    })
    go(back, 'You joined the competition!')
  }
}

export async function closeTournament(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const id = Number(form.get('tournamentId'))
  const back = `/quiz/tournaments/${id}`
  const st = await tournamentStandings(id)
  if (!st || !sameId(st.t.createdBy, r.player.id)) {
    go(back, 'Only the creator can close this competition.')
  }
  const payload = await getPayloadClient()
  if (st.mode === 'group') {
    const win = st.groupRows.find((g) => g.roundsPlayed > 0)
    await payload.update({
      collection: 'quiz-tournaments',
      id,
      data: { status: 'closed', winnerGroup: win?.groupId ?? null } as any,
      overrideAccess: true,
    })
    go(back, win ? `Closed. Winner: ${win.name}.` : 'Closed with no completed rounds.')
  } else {
    const win = st.individualRows.find((p) => p.roundsPlayed > 0)
    await payload.update({
      collection: 'quiz-tournaments',
      id,
      data: { status: 'closed', winnerPlayer: win?.playerId ?? null } as any,
      overrideAccess: true,
    })
    go(back, win ? `Closed. Winner: ${win.username}.` : 'Closed with no completed rounds.')
  }
}

export async function createIndividualChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const quizId = Number(form.get('quizId'))
  const visibility = form.get('visibility') === 'public' ? 'public' : 'invite-only'
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: quizId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz || quiz.status !== 'live' || (quiz.visibility === 'private' && !sameId(quiz.owner, r.user.id))) {
    go('/quiz/tournaments', 'Choose an open quiz.')
  }

  let ch: any = null
  for (let i = 0; i < 5 && !ch; i++) {
    try {
      ch = await payload.create({
        collection: 'quiz-challenges',
        data: {
          quiz: quiz.id,
          mode: 'individual',
          visibility,
          players: [r.player.id],
          createdBy: r.player.id,
          joinCode: randomCode(6),
          status: 'open',
        } as any,
        overrideAccess: true,
      })
    } catch {
      // retry unique code
    }
  }
  if (!ch) go('/quiz/tournaments', 'Could not create 1v1 challenge.')
  go(`/quiz/challenge/${ch.id}`, '1v1 challenge ready! Share the link or code with your opponent.')
}

export async function joinIndividualChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const id = Number(form.get('challengeId'))
  const back = `/quiz/challenge/${id}`
  const code = String(form.get('code') ?? '').trim().toUpperCase()
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!ch || ch.status !== 'open' || ch.mode === 'group') {
    go('/quiz/tournaments', 'That challenge is not open for individuals.')
  }
  if (ch.visibility !== 'public' && code !== String(ch.joinCode).toUpperCase()) {
    go(back, 'Wrong challenge code.')
  }
  const players: any[] = (ch.players ?? []).map(idOf)
  if (players.some((p) => String(p) === String(r.player.id))) go(back, 'You are already in.')
  if (players.length >= 8) go(back, 'This challenge is full (max 8 players).')
  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: { players: [...players, r.player.id] } as any,
    overrideAccess: true,
  })
  go(back, 'You joined the challenge!')
}

/**
 * DB-backed live random 1v1 matchmaking queue (no process-memory maps).
 * Pairs with the oldest waiting opponent if available using a status re-check before claiming.
 * Otherwise opens a 'waiting' lobby on a live public quiz from the quiz bank.
 */
export async function findRandomMatch(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const preferredQuizId = Number(form.get('quizId')) || null
  const payload = await getPayloadClient()

  // Already waiting? Send them back to their lobby cleanly.
  const myWaiting = await payload.find({
    collection: 'quiz-challenges',
    where: {
      and: [
        { mode: { equals: 'random' } },
        { status: { equals: 'waiting' } },
        { createdBy: { equals: r.player.id } },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (myWaiting.docs[0]) {
    go(`/quiz/challenge/${myWaiting.docs[0].id}`, 'Still waiting for a live opponent — share the link to speed it up!')
  }

  // Look for waiting opponents in DB (FIFO)
  const waitingRes = await payload.find({
    collection: 'quiz-challenges',
    where: {
      and: [
        { mode: { equals: 'random' } },
        { status: { equals: 'waiting' } },
      ],
    },
    sort: 'createdAt',
    limit: 25,
    depth: 0,
    overrideAccess: true,
  })
  const candidate = pickRandomOpponentChallenge(
    waitingRes.docs.map((d: any) => ({
      id: Number(d.id),
      createdByPlayerId: Number(idOf(d.createdBy)),
      quizId: Number(idOf(d.quiz)),
      createdAtMs: Date.parse(d.createdAt || '') || 0,
    })),
    Number(r.player.id),
    preferredQuizId,
  )

  if (candidate) {
    // Re-check status conditionally before matching via Payload DB update
    const updated = await payload.update({
      collection: 'quiz-challenges',
      where: {
        and: [
          { id: { equals: candidate.id } },
          { status: { equals: 'waiting' } },
        ],
      },
      data: {
        status: 'open',
        players: [candidate.createdByPlayerId, r.player.id],
        matchedAt: new Date().toISOString(),
      } as any,
      overrideAccess: true,
    })
    if (updated.docs.length > 0) {
      go(`/quiz/challenge/${candidate.id}`, 'Matched with a live opponent! Play now to set your score.')
    }
  }

  // No opponent waiting: pick the chosen live public quiz or a random quiz from the bank
  let targetQuizId = preferredQuizId
  if (targetQuizId) {
    const q: any = await payload
      .findByID({ collection: 'quizzes', id: targetQuizId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!q || q.status !== 'live' || q.visibility !== 'public') targetQuizId = null
  }
  if (!targetQuizId) {
    const livePool = await payload.find({
      collection: 'quizzes',
      where: { and: [{ status: { equals: 'live' } }, { visibility: { equals: 'public' } }] },
      limit: 50,
      depth: 0,
      select: { id: true } as any,
      overrideAccess: true,
    })
    if (!livePool.docs.length) {
      go('/quiz/tournaments', 'No public quizzes are live yet for random matchmaking.')
    }
    targetQuizId = Number(livePool.docs[Math.floor(Math.random() * livePool.docs.length)].id)
  }

  const created: any = await payload.create({
    collection: 'quiz-challenges',
    data: {
      quiz: targetQuizId,
      mode: 'random',
      visibility: 'public',
      players: [r.player.id],
      createdBy: r.player.id,
      joinCode: randomCode(6),
      status: 'waiting',
    } as any,
    overrideAccess: true,
  })
  go(`/quiz/challenge/${created.id}`, 'Waiting for a live opponent to join...')
}

export async function cancelRandomMatch(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const id = Number(form.get('challengeId'))
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!ch || ch.status !== 'waiting' || !sameId(ch.createdBy, r.player.id)) {
    go('/quiz/tournaments', 'Could not cancel that queue entry.')
  }
  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: { status: 'closed' } as any,
    overrideAccess: true,
  })
  go('/quiz/tournaments', 'Removed from random matchmaking queue.')
}

export async function closeIndividualChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/tournaments', r.message)
  const id = Number(form.get('challengeId'))
  const back = `/quiz/challenge/${id}`
  const st = await individualChallengeStandings(id)
  if (!st || !sameId(st.ch.createdBy, r.player.id)) {
    go(back, 'Only the creator can close this challenge.')
  }
  const finished = st.players.filter((p: any) => p.done)
  const win = finished[0] ?? null
  const payload = await getPayloadClient()
  let eloNote = ''

  // Apply Elo idempotently for completed 2-player head-to-head / random matches
  if (!st.ch.eloApplied && st.players.length === 2 && finished.length === 2) {
    const [pA, pB] = st.players
    const rA = Number(pA.eloRating) || ELO_DEFAULT_RATING
    const rB = Number(pB.eloRating) || ELO_DEFAULT_RATING
    const isDraw = pA.score === pB.score && pA.ms === pB.ms
    const scoreA: 0 | 0.5 | 1 = isDraw ? 0.5 : 1
    const delta = computeEloDelta(rA, rB, scoreA)

    await Promise.all([
      payload.update({
        collection: 'quiz-players',
        id: pA.id,
        data: {
          eloRating: delta.ratingA,
          eloMatches: (Number(pA.eloMatches) || 0) + 1,
        } as any,
        overrideAccess: true,
      }),
      payload.update({
        collection: 'quiz-players',
        id: pB.id,
        data: {
          eloRating: delta.ratingB,
          eloMatches: (Number(pB.eloMatches) || 0) + 1,
        } as any,
        overrideAccess: true,
      }),
    ])
    eloNote = isDraw
      ? ` Elo updated (draw).`
      : ` Elo updated (${pA.username} ${delta.deltaA >= 0 ? '+' : ''}${delta.deltaA}, ${pB.username} ${delta.deltaB >= 0 ? '+' : ''}${delta.deltaB}).`
  }

  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: {
      status: 'closed',
      winnerPlayer: win?.id ?? null,
      eloApplied: st.ch.eloApplied || (st.players.length === 2 && finished.length === 2),
    } as any,
    overrideAccess: true,
  })
  go(back, (win ? `Closed. Winner: ${win.username}.` : 'Closed. Nobody played.') + eloNote)
}

