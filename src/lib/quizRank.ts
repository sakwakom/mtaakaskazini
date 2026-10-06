/**
 * quizRank.ts
 * Ranking maths. rankings() totals finished public attempts (challenge plays are excluded)
 * for a quiz or a series in a period: points first, then total time (faster wins), and for
 * the overall table also the prize money won. challengeStandings() builds a group challenge:
 * each group's average per member who played, and the members ranked inside each group.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { idOf } from './quizAccess'
import type { Period } from './quizCore'

export type Scope = { kind: 'quiz' | 'series'; id: number }
export type RankRow = {
  playerId: number
  username: string
  score: number
  ms: number
  plays: number
  paid: number
  pending: number
  gifts: number
}

export async function rankings(
  scope: Scope,
  period: Period,
  key: string,
  withWinnings = false,
): Promise<RankRow[]> {
  const payload = await getPayloadClient()
  const and: any[] = [
    { [scope.kind]: { equals: scope.id } },
    { status: { equals: 'finished' } },
    { challenge: { exists: false } },
  ]
  if (period === 'daily') and.push({ day: { equals: key } })
  if (period === 'weekly') and.push({ week: { equals: key } })
  if (period === 'monthly') and.push({ month: { equals: key } })

  const res = await payload.find({
    collection: 'quiz-attempts',
    where: { and },
    limit: 20000,
    pagination: false,
    depth: 1,
    overrideAccess: true,
  })
  const m = new Map<string, RankRow>()
  for (const a of res.docs as any[]) {
    const p = a.player
    if (!p || typeof p !== 'object') continue
    const r = m.get(String(p.id)) ?? {
      playerId: p.id,
      username: p.username,
      score: 0,
      ms: 0,
      plays: 0,
      paid: 0,
      pending: 0,
      gifts: 0,
    }
    r.score += a.score ?? 0
    r.ms += a.totalMs ?? 0
    r.plays += 1
    m.set(String(p.id), r)
  }
  const rows = [...m.values()].sort((a, b) => b.score - a.score || a.ms - b.ms)

  if (withWinnings && rows.length) {
    const pays = await payload.find({
      collection: 'quiz-payouts',
      where: { [scope.kind]: { equals: scope.id } },
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
    for (const p of pays.docs as any[]) {
      const r = m.get(String(idOf(p.player)))
      if (!r) continue
      if (p.status === 'paid') {
        r.paid += p.amountKes ?? 0
        if (p.gift) r.gifts += 1
      } else r.pending += p.amountKes ?? 0
    }
  }
  return rows
}

export async function challengeStandings(challengeId: number) {
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id: challengeId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!ch) return null
  const groupIds = (ch.groups ?? []).map(idOf)
  const groups: any[] = groupIds.length
    ? ((
        await payload.find({
          collection: 'quiz-groups',
          where: { id: { in: groupIds } },
          depth: 1,
          limit: 10,
          overrideAccess: true,
        })
      ).docs as any[])
    : []
  const attempts: any[] = (
    await payload.find({
      collection: 'quiz-attempts',
      where: { challenge: { equals: challengeId } },
      limit: 5000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const byPlayer = new Map(attempts.map((a) => [String(idOf(a.player)), a]))

  const rows = groups
    .map((g) => {
      const members = (g.members ?? [])
        .filter((m: any) => m && typeof m === 'object')
        .map((m: any) => {
          const a = byPlayer.get(String(m.id))
          return {
            id: m.id,
            username: m.username as string,
            done: a?.status === 'finished',
            started: !!a,
            score: a?.status === 'finished' ? (a.score ?? 0) : 0,
            ms: a?.totalMs ?? 0,
          }
        })
        .sort(
          (x: any, y: any) => Number(y.done) - Number(x.done) || y.score - x.score || x.ms - y.ms,
        )
      const played = members.filter((m: any) => m.done)
      const total = played.reduce((s: number, m: any) => s + m.score, 0)
      return {
        id: g.id as number,
        name: g.name as string,
        owner: idOf(g.owner),
        members,
        played: played.length,
        total,
        avg: played.length ? total / played.length : 0,
        ms: played.reduce((s: number, m: any) => s + m.ms, 0),
      }
    })
    .sort((a, b) => b.avg - a.avg || b.total - a.total || a.ms - b.ms)

  return { ch, groups: rows }
}
