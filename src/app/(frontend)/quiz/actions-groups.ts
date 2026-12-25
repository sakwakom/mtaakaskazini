/**
 * actions-groups.ts
 * Group and challenge actions (plain form actions that redirect back with a message):
 * create a group, join by invite code, leave, start a challenge on a quiz (with an optional
 * friendly stake), join a challenge with another group (maximum 4 groups, no shared members),
 * close it (the winning group is worked out) and mark the stake settled. The platform never
 * handles stake money; it is only recorded.
 */
'use server'

import { getPayloadClient } from '@/lib/articles'
import { idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { randomCode } from '@/lib/quizCore'
import { challengeStandings } from '@/lib/quizRank'
import { go, safeBack } from '@/lib/quizNav'
import { matchCounty } from '@/lib/counties'

export async function createGroup(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const name = String(form.get('name') ?? '').trim()
  if (name.length < 2 || name.length > 40)
    go('/quiz/groups', 'Group name must be 2 to 40 characters.')
  const payload = await getPayloadClient()
  const mine = await payload.count({
    collection: 'quiz-groups',
    where: { owner: { equals: r.player.id } },
    overrideAccess: true,
  })
  if (mine.totalDocs >= 10) go('/quiz/groups', 'You can own up to 10 groups.')
  const county = matchCounty(form.get('county'))
  const showOnCountyBoard = Boolean(county) && form.get('showOnCountyBoard') === 'on'
  let g: any = null
  for (let i = 0; i < 5 && !g; i++) {
    try {
      g = await payload.create({
        collection: 'quiz-groups',
        data: {
          name,
          owner: r.player.id,
          members: [r.player.id],
          inviteCode: randomCode(6),
          county: county ?? undefined,
          showOnCountyBoard,
        } as any,
        overrideAccess: true,
      })
    } catch {
      /* code clash: retry */
    }
  }
  if (!g) go('/quiz/groups', 'Could not create the group. Try again.')
  go(`/quiz/groups/${g.id}`, 'Group created. Share the invite code with your friends.')
}

export async function joinGroup(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const code = String(form.get('code') ?? '')
    .trim()
    .toUpperCase()
  const payload = await getPayloadClient()
  const found: any = (
    await payload.find({
      collection: 'quiz-groups',
      where: { inviteCode: { equals: code } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!found) go('/quiz/groups', 'No group has that code.')
  const members: any[] = (found.members ?? []).map(idOf)
  if (members.some((m) => String(m) === String(r.player.id))) go(`/quiz/groups/${found.id}`)
  if (members.length >= 50) go('/quiz/groups', 'That group is full.')
  await payload.update({
    collection: 'quiz-groups',
    id: found.id,
    data: { members: [...members, r.player.id] } as any,
    overrideAccess: true,
  })
  go(`/quiz/groups/${found.id}`, 'You joined the group.')
}

export async function leaveGroup(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const payload = await getPayloadClient()
  const g: any = await payload
    .findByID({
      collection: 'quiz-groups',
      id: Number(form.get('groupId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!g) go('/quiz/groups')
  const rest: any[] = (g.members ?? [])
    .map(idOf)
    .filter((m: any) => String(m) !== String(r.player.id))
  const owner = sameId(g.owner, r.player.id) && rest.length ? rest[0] : idOf(g.owner)
  await payload.update({
    collection: 'quiz-groups',
    id: g.id,
    data: { members: rest, owner } as any,
    overrideAccess: true,
  })
  go('/quiz/groups', 'You left the group.')
}

export async function createChallenge(form: FormData) {
  const back = safeBack(form.get('back'), '/quiz/groups')
  const r = await requirePlayer()
  if (!r.ok) go(back, r.message)
  const payload = await getPayloadClient()
  const group: any = await payload
    .findByID({
      collection: 'quiz-groups',
      id: Number(form.get('groupId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!group || !sameId(group.owner, r.player.id))
    go(back, 'Only the group owner can start a challenge.')
  const quiz: any = await payload
    .findByID({
      collection: 'quizzes',
      id: Number(form.get('quizId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (
    !quiz ||
    quiz.status !== 'live' ||
    (quiz.visibility === 'private' && !sameId(quiz.owner, r.user.id))
  )
    go(back, 'Choose a quiz that is open.')
  const stake = Math.max(0, Math.round(Number(form.get('stake')) || 0))
  let ch: any = null
  for (let i = 0; i < 5 && !ch; i++) {
    try {
      ch = await payload.create({
        collection: 'quiz-challenges',
        data: {
          quiz: quiz.id,
          groups: [group.id],
          createdBy: r.player.id,
          joinCode: randomCode(6),
          status: 'open',
          stakeKes: stake || undefined,
          stakeNote: String(form.get('stakeNote') ?? '').slice(0, 120),
        } as any,
        overrideAccess: true,
      })
    } catch {
      /* code clash: retry */
    }
  }
  if (!ch) go(back, 'Could not start the challenge.')
  go(
    `/quiz/challenge/${ch.id}`,
    'Challenge started. Share the challenge code with the other groups.',
  )
}

export async function joinChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const id = Number(form.get('challengeId'))
  const back = `/quiz/challenge/${id}`
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!ch || ch.status !== 'open') go('/quiz/groups', 'That challenge is not open.')
  if (
    String(form.get('code') ?? '')
      .trim()
      .toUpperCase() !== ch.joinCode
  )
    go(back, 'Wrong challenge code.')
  const group: any = await payload
    .findByID({
      collection: 'quiz-groups',
      id: Number(form.get('groupId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!group || !sameId(group.owner, r.player.id))
    go(back, 'Only a group owner can enter their group.')
  const ids: any[] = (ch.groups ?? []).map(idOf)
  if (ids.some((x) => String(x) === String(group.id))) go(back, 'That group is already in.')
  if (ids.length >= 4) go(back, 'A challenge has at most 4 groups.')
  const others: any[] = (
    await payload.find({
      collection: 'quiz-groups',
      where: { id: { in: ids } },
      depth: 0,
      limit: 4,
      overrideAccess: true,
    })
  ).docs as any[]
  const taken = new Set(others.flatMap((g) => (g.members ?? []).map((m: any) => String(idOf(m)))))
  if ((group.members ?? []).some((m: any) => taken.has(String(idOf(m)))))
    go(back, 'A player cannot be in two groups of the same challenge.')
  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: { groups: [...ids, group.id] } as any,
    overrideAccess: true,
  })
  go(back, 'Your group is in.')
}

export async function closeChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const id = Number(form.get('challengeId'))
  const back = `/quiz/challenge/${id}`
  const payload = await getPayloadClient()
  const st = await challengeStandings(id)
  if (!st || !sameId(st.ch.createdBy, r.player.id))
    go(back, 'Only the creator can close the challenge.')
  const win = st.groups.find((g) => g.played > 0)
  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: { status: 'closed', winnerGroup: win?.id ?? null } as any,
    overrideAccess: true,
  })
  go(back, win ? `Closed. Winner: ${win.name}.` : 'Closed. Nobody played.')
}

export async function settleChallenge(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const id = Number(form.get('challengeId'))
  const back = `/quiz/challenge/${id}`
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!ch || !sameId(ch.createdBy, r.player.id)) go(back, 'Only the creator can do this.')
  await payload.update({
    collection: 'quiz-challenges',
    id,
    data: { settled: true, settledNote: String(form.get('note') ?? '').slice(0, 120) } as any,
    overrideAccess: true,
  })
  go(back, 'Marked as settled between the players.')
}

export async function updateGroupCountySettings(form: FormData) {
  const r = await requirePlayer()
  if (!r.ok) go('/quiz/groups', r.message)
  const groupId = Number(form.get('groupId'))
  const back = `/quiz/groups/${groupId}`
  const payload = await getPayloadClient()
  const g: any = await payload
    .findByID({ collection: 'quiz-groups', id: groupId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!g || !sameId(g.owner, r.player.id)) {
    go(back, 'Only the group owner can change county leaderboard settings.')
  }
  const rawCounty = String(form.get('county') ?? '').trim()
  const county = rawCounty ? matchCounty(rawCounty) : null
  if (rawCounty && !county) {
    go(back, 'Please select a valid Kenya county.')
  }
  const showOnCountyBoard = Boolean(county) && form.get('showOnCountyBoard') === 'on'
  await payload.update({
    collection: 'quiz-groups',
    id: g.id,
    data: {
      county: county ?? null,
      showOnCountyBoard,
    } as any,
    overrideAccess: true,
  })
  go(
    back,
    showOnCountyBoard
      ? `Updated! ${g.name} is now listed on the ${county} County group leaderboard.`
      : 'Updated county leaderboard preference.',
  )
}

