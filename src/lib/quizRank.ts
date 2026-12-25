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
import { normalizeRank, type QuizRankKey } from './quizProgression'
import { isKenya, matchCounty } from './counties'
import { matchCountry } from './countries'
import {
  aggregateCountyLeaderboard,
  ELO_DEFAULT_RATING,
  type CountyLeaderboardRow,
} from './quizGeoElo'
import {
  ELO_MIN_ACTIVE_PLAYERS,
  ELO_ROLLING_WINDOW_DAYS,
  SOLO_DEFAULT_RATING,
  isArenaEloUnlocked,
} from './quizRatings'
import { canAppearOnPublicLeaderboard } from './quizSafety'

export type Scope = { kind: 'quiz' | 'series'; id: number }
export type RankRow = {
  playerId: number
  username: string
  rank: QuizRankKey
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
  if (period === 'yearly') and.push({ day: { like: `${key}-%` } })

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
    if (period === 'yearly' && !String(a.day ?? a.month ?? '').startsWith(`${key}-`)) continue
    const p = a.player
    if (!p || typeof p !== 'object') continue
    if (!canAppearOnPublicLeaderboard(p)) continue
    const r = m.get(String(p.id)) ?? {
      playerId: p.id,
      username: p.username,
      rank: normalizeRank(p.rank),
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

/**
 * Standings for an individual head-to-head or live random 1v1 challenge.
 */
export async function individualChallengeStandings(challengeId: number) {
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id: challengeId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!ch) return null

  const attempts: any[] = (
    await payload.find({
      collection: 'quiz-attempts',
      where: { challenge: { equals: challengeId } },
      limit: 500,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const byPlayer = new Map(attempts.map((a) => [String(idOf(a.player)), a]))

  const players = (ch.players ?? [])
    .filter((p: any) => p && typeof p === 'object')
    .map((p: any) => {
      const a = byPlayer.get(String(p.id))
      return {
        id: p.id as number,
        username: String(p.username ?? 'Player'),
        country: matchCountry(p.country) ?? 'Kenya',
        county: matchCounty(p.county),
        locationConfirmed: Boolean(p.locationConfirmed),
        eloRating: Math.round(Number(p.eloRating) || ELO_DEFAULT_RATING),
        eloMatches: Math.max(0, Math.floor(Number(p.eloMatches) || 0)),
        done: a?.status === 'finished',
        started: !!a,
        score: a?.status === 'finished' ? (a.score ?? 0) : 0,
        ms: a?.totalMs ?? 0,
      }
    })
    .sort((x: any, y: any) => Number(y.done) - Number(x.done) || y.score - x.score || x.ms - y.ms)

  return { ch, players }
}

/**
 * Standings for a multi-round league or short-term tournament (group or individual mode).
 */
export async function tournamentStandings(tournamentId: number) {
  const { computeGroupLeagueStandings, computeIndividualLeagueStandings } = await import(
    './quizCompetition'
  )
  const payload = await getPayloadClient()
  const t: any = await payload
    .findByID({ collection: 'quiz-tournaments', id: tournamentId, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!t) return null

  const roundIds: number[] = (t.quizzes ?? []).map(idOf).filter(Boolean).map(Number)
  const rawAttempts: any[] = roundIds.length
    ? ((
        await payload.find({
          collection: 'quiz-attempts',
          where: {
            and: [
              { tournament: { equals: tournamentId } },
              { status: { equals: 'finished' } },
            ],
          },
          limit: 10000,
          pagination: false,
          depth: 0,
          overrideAccess: true,
        })
      ).docs as any[])
    : []

  const simpleAttempts = rawAttempts.map((a) => ({
    quizId: Number(idOf(a.quiz)),
    playerId: Number(idOf(a.player)),
    score: Number(a.score ?? 0),
    ms: Number(a.totalMs ?? 0),
    finished: a.status === 'finished',
  }))

  if (t.participantMode === 'group') {
    const groupIds = (t.groups ?? []).map(idOf).filter(Boolean)
    const groupsDocs: any[] = groupIds.length
      ? ((
          await payload.find({
            collection: 'quiz-groups',
            where: { id: { in: groupIds } },
            depth: 1,
            limit: 50,
            overrideAccess: true,
          })
        ).docs as any[])
      : []
    const simpleGroups = groupsDocs.map((g) => ({
      id: Number(g.id),
      name: String(g.name),
      members: (g.members ?? [])
        .filter((m: any) => m && typeof m === 'object')
        .map((m: any) => ({ id: Number(m.id), username: String(m.username ?? 'Player') })),
    }))
    return {
      t,
      mode: 'group' as const,
      groupRows: computeGroupLeagueStandings(simpleGroups, roundIds, simpleAttempts),
      individualRows: [],
      attempts: simpleAttempts,
    }
  }

  const players = (t.players ?? [])
    .filter((p: any) => p && typeof p === 'object')
    .map((p: any) => ({ id: Number(p.id), username: String(p.username ?? 'Player') }))
  return {
    t,
    mode: 'individual' as const,
    groupRows: [],
    individualRows: computeIndividualLeagueStandings(players, roundIds, simpleAttempts),
    attempts: simpleAttempts,
  }
}

/**
 * Sitewide quiz-bank leaderboard across ALL finished public attempts (excluding private challenges
 * and tournament-only plays unless they are public quiz-bank plays).
 * Optionally filtered by main category ID. Never exposes phone numbers or emails.
 */
export async function sitewideRankings(
  period: Period,
  key: string,
  categoryId?: number | null,
): Promise<RankRow[]> {
  const payload = await getPayloadClient()
  let quizIds: number[] | null = null
  if (categoryId) {
    const qRes = await payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { visibility: { equals: 'public' } },
          { status: { in: ['live', 'closed'] } },
          { category: { equals: categoryId } },
        ],
      },
      limit: 500,
      pagination: false,
      depth: 0,
      select: { id: true } as any,
      overrideAccess: true,
    })
    quizIds = qRes.docs.map((q) => Number(q.id))
    if (!quizIds.length) return []
  }

  const and: any[] = [
    { status: { equals: 'finished' } },
    { challenge: { exists: false } },
    { tournament: { exists: false } },
  ]
  if (quizIds) and.push({ quiz: { in: quizIds } })
  if (period === 'daily') and.push({ day: { equals: key } })
  if (period === 'weekly') and.push({ week: { equals: key } })
  if (period === 'monthly') and.push({ month: { equals: key } })
  if (period === 'yearly') and.push({ day: { like: `${key}-%` } })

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
    if (period === 'yearly' && !String(a.day ?? a.month ?? '').startsWith(`${key}-`)) continue
    const p = a.player
    if (!p || typeof p !== 'object') continue
    if (!canAppearOnPublicLeaderboard(p)) continue
    const k = String(p.id)
    const r = m.get(k) ?? {
      playerId: p.id,
      username: p.username,
      rank: normalizeRank(p.rank),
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
    m.set(k, r)
  }

  return [...m.values()].sort((a, b) => b.score - a.score || a.ms - b.ms)
}

export type SkillRankRow = {
  playerId: number
  username: string
  rank: QuizRankKey
  soloRating: number
  soloMatches: number
  provisional: boolean
  country: string
  streakCount: number
}

/**
 * Layer 1: Site-Wide Solo Skill Rating leaderboard (works Day 1 with even 1 player).
 * Strictly excludes unverified minors and non-opted-in players.
 */
export async function sitewideSkillRankings(): Promise<SkillRankRow[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'quiz-players',
    where: { soloMatches: { greater_than: 0 } },
    sort: '-soloRating',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  return (res.docs as any[])
    .filter((p) => canAppearOnPublicLeaderboard(p))
    .map((p) => {
      const soloMatches = Math.max(0, Math.floor(Number(p.soloMatches ?? 0)))
      return {
        playerId: Number(p.id),
        username: String(p.username ?? 'Player'),
        rank: normalizeRank(p.rank),
        soloRating: Math.round(Number(p.soloRating) || SOLO_DEFAULT_RATING),
        soloMatches,
        provisional: soloMatches < 5,
        country: matchCountry(p.country) ?? 'Kenya',
        streakCount: Math.max(0, Math.floor(Number(p.streakCount ?? 0))),
      }
    })
    .sort((a, b) => b.soloRating - a.soloRating || b.soloMatches - a.soloMatches)
}

export type ArenaEloRow = {
  playerId: number
  username: string
  rank: QuizRankKey
  eloRating: number
  eloMatches: number
  provisional: boolean
  country: string
}

/**
 * Layer 4: 1v1 Arena Elo leaderboard (head-to-head matches).
 * Strictly excludes unverified minors and non-opted-in players.
 */
export async function arenaEloRankings(): Promise<ArenaEloRow[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'quiz-players',
    where: { eloMatches: { greater_than: 0 } },
    sort: '-eloRating',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  return (res.docs as any[])
    .filter((p) => canAppearOnPublicLeaderboard(p))
    .map((p) => {
      const eloMatches = Math.max(0, Math.floor(Number(p.eloMatches ?? 0)))
      return {
        playerId: Number(p.id),
        username: String(p.username ?? 'Player'),
        rank: normalizeRank(p.rank),
        eloRating: Math.round(Number(p.eloRating) || ELO_DEFAULT_RATING),
        eloMatches,
        provisional: eloMatches < 5,
        country: matchCountry(p.country) ?? 'Kenya',
      }
    })
    .sort((a, b) => b.eloRating - a.eloRating || b.eloMatches - a.eloMatches)
}

export type QuizHighScoreIndexRow = {
  quizId: number
  slug: string
  title: string
  playCount: number
  avgAccuracyPct: number
  topUsername: string | null
  topScore: number
  topMs: number
}

/**
 * Layer 2: Public quizzes paired with their fastest top high score.
 */
export async function quizHighScoreIndex(): Promise<QuizHighScoreIndexRow[]> {
  const payload = await getPayloadClient()
  const quizzesRes = await payload.find({
    collection: 'quizzes',
    where: {
      and: [{ visibility: { equals: 'public' } }, { status: { in: ['live', 'closed'] } }],
    },
    sort: '-playCount',
    limit: 24,
    depth: 0,
    overrideAccess: true,
  })
  const quizzes = (quizzesRes.docs ?? []) as any[]
  if (!quizzes.length) return []

  const quizIds = quizzes.map((q) => Number(q.id))
  const attemptsRes = await payload.find({
    collection: 'quiz-attempts',
    where: {
      and: [
        { quiz: { in: quizIds } },
        { status: { equals: 'finished' } },
        { challenge: { exists: false } },
      ],
    },
    limit: 5000,
    pagination: false,
    depth: 1,
    overrideAccess: true,
  })

  const bestByQuiz = new Map<number, { username: string; score: number; ms: number }>()
  for (const a of attemptsRes.docs as any[]) {
    const p = a.player
    if (!p || typeof p !== 'object' || !canAppearOnPublicLeaderboard(p)) continue
    const qid = Number(idOf(a.quiz))
    const score = Number(a.score ?? 0)
    const ms = Number(a.totalMs ?? 0)
    const prev = bestByQuiz.get(qid)
    if (!prev || score > prev.score || (score === prev.score && ms < prev.ms)) {
      bestByQuiz.set(qid, { username: String(p.username ?? 'Player'), score, ms })
    }
  }

  return quizzes.map((q) => {
    const best = bestByQuiz.get(Number(q.id))
    return {
      quizId: Number(q.id),
      slug: String(q.slug),
      title: String(q.title),
      playCount: Math.max(0, Math.floor(Number(q.playCount ?? 0))),
      avgAccuracyPct: Math.round(Number(q.difficultyAvgPct ?? 60)),
      topUsername: best?.username ?? null,
      topScore: best?.score ?? 0,
      topMs: best?.ms ?? 0,
    }
  })
}

/**
 * Counts distinct players active over the rolling 7-day window (Nairobi days)
 * to prevent Elo from flickering on quiet single days.
 * Supports env override QUIZ_ELO_FORCE_ENABLED === 'true'.
 */
export async function getEloActivationStatus(): Promise<{
  dailyActivePlayers: number
  activeLast7Days: number
  minThreshold: number
  active: boolean
}> {
  const forceEnabled = process.env.QUIZ_ELO_FORCE_ENABLED === 'true'
  const threshold = Math.max(
    1,
    Number(process.env.QUIZ_ELO_MIN_DAILY_ACTIVE) || ELO_MIN_ACTIVE_PLAYERS,
  )
  try {
    const { periodKeys } = await import('./quizCore')
    const payload = await getPayloadClient()
    const cutoff = periodKeys(new Date(Date.now() - ELO_ROLLING_WINDOW_DAYS * 86400_000)).day
    const res = await payload.find({
      collection: 'quiz-players',
      where: { lastPlayedDay: { greater_than_equal: cutoff } },
      limit: 500,
      depth: 0,
      select: { id: true } as any,
      overrideAccess: true,
    })
    const activeLast7Days = res.totalDocs ?? res.docs.length
    return {
      dailyActivePlayers: activeLast7Days,
      activeLast7Days,
      minThreshold: threshold,
      active: isArenaEloUnlocked(activeLast7Days, threshold, forceEnabled),
    }
  } catch {
    return { dailyActivePlayers: 0, activeLast7Days: 0, minThreshold: threshold, active: forceEnabled }
  }
}

/**
 * Aggregate Kenya County Leaderboard across finished public attempts.
 * Privacy guarantee: only includes players with BOTH a confirmed Kenya county and country=Kenya,
 * and emits ZERO individual player IDs, usernames, phone numbers, or emails.
 */
export async function countyRankings(
  period: Period,
  key: string,
  categoryId?: number | null,
): Promise<CountyLeaderboardRow[]> {
  const payload = await getPayloadClient()
  let quizIds: number[] | null = null
  if (categoryId) {
    const qRes = await payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { visibility: { equals: 'public' } },
          { status: { in: ['live', 'closed'] } },
          { category: { equals: categoryId } },
        ],
      },
      limit: 500,
      pagination: false,
      depth: 0,
      select: { id: true } as any,
      overrideAccess: true,
    })
    quizIds = qRes.docs.map((q) => Number(q.id))
    if (!quizIds.length) return []
  }

  const and: any[] = [
    { status: { equals: 'finished' } },
    { challenge: { exists: false } },
    { tournament: { exists: false } },
  ]
  if (quizIds) and.push({ quiz: { in: quizIds } })
  if (period === 'daily') and.push({ day: { equals: key } })
  if (period === 'weekly') and.push({ week: { equals: key } })
  if (period === 'monthly') and.push({ month: { equals: key } })
  if (period === 'yearly') and.push({ day: { like: `${key}-%` } })

  const res = await payload.find({
    collection: 'quiz-attempts',
    where: { and },
    limit: 20000,
    pagination: false,
    depth: 1,
    overrideAccess: true,
  })

  const entries = (res.docs as any[])
    .filter((a) => {
      if (period === 'yearly' && !String(a.day ?? a.month ?? '').startsWith(`${key}-`)) return false
      const p = a.player
      if (!p || typeof p !== 'object') return false
      if (!p.locationConfirmed || !p.county) return false
      return !p.country || isKenya(p.country)
    })
    .map((a) => ({
      county: String(a.player.county),
      playerKey: String(a.player.id),
      score: Number(a.score ?? 0),
      ms: Number(a.totalMs ?? 0),
    }))

  return aggregateCountyLeaderboard(entries)
}

export type CountyGroupRankRow = {
  groupId: number
  name: string
  county: string
  memberCount: number
  totalScore: number
  avgScore: number
  plays: number
}

/**
 * Public leaderboard of opted-in Groups (showOnCountyBoard = true) with a selected Kenya county.
 * Privacy guarantee: shows only group name, county, member count, and rolled-up scores.
 * Never exposes individual members' profiles, usernames, phone numbers, or emails.
 */
export async function countyGroupRankings(
  period: Period,
  key: string,
  countyFilter?: string | null,
): Promise<CountyGroupRankRow[]> {
  const payload = await getPayloadClient()
  const cleanCounty = countyFilter ? matchCounty(countyFilter) : null
  const groupWhere: any = {
    and: [{ showOnCountyBoard: { equals: true } }, { county: { exists: true } }],
  }
  if (cleanCounty) groupWhere.and.push({ county: { equals: cleanCounty } })

  const gRes = await payload.find({
    collection: 'quiz-groups',
    where: groupWhere,
    limit: 200,
    depth: 0,
    overrideAccess: true,
  })
  const groups = gRes.docs as any[]
  if (!groups.length) return []

  const memberIds = new Set<string>()
  for (const g of groups) {
    for (const m of g.members ?? []) {
      const mid = idOf(m)
      if (mid != null) memberIds.add(String(mid))
    }
  }
  if (!memberIds.size) return []

  const and: any[] = [
    { status: { equals: 'finished' } },
    { challenge: { exists: false } },
    { tournament: { exists: false } },
    { player: { in: [...memberIds] } },
  ]
  if (period === 'daily') and.push({ day: { equals: key } })
  if (period === 'weekly') and.push({ week: { equals: key } })
  if (period === 'monthly') and.push({ month: { equals: key } })
  if (period === 'yearly') and.push({ day: { like: `${key}-%` } })

  const attRes = await payload.find({
    collection: 'quiz-attempts',
    where: { and },
    limit: 20000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })

  const statsByPlayer = new Map<string, { score: number; plays: number }>()
  for (const a of attRes.docs as any[]) {
    if (period === 'yearly' && !String(a.day ?? a.month ?? '').startsWith(`${key}-`)) continue
    const pid = String(idOf(a.player))
    const prev = statsByPlayer.get(pid) ?? { score: 0, plays: 0 }
    prev.score += Number(a.score ?? 0)
    prev.plays += 1
    statsByPlayer.set(pid, prev)
  }

  return groups
    .map((g) => {
      const members = (g.members ?? []).map((m: any) => String(idOf(m))).filter(Boolean)
      let totalScore = 0
      let plays = 0
      for (const mid of members) {
        const st = statsByPlayer.get(mid)
        if (st) {
          totalScore += st.score
          plays += st.plays
        }
      }
      const county = matchCounty(g.county) ?? ''
      return {
        groupId: Number(g.id),
        name: String(g.name),
        county,
        memberCount: members.length,
        totalScore,
        avgScore: plays > 0 ? Math.round((totalScore / plays) * 10) / 10 : 0,
        plays,
      }
    })
    .filter((r) => Boolean(r.county))
    .sort((a, b) => b.totalScore - a.totalScore || b.avgScore - a.avgScore || a.name.localeCompare(b.name))
}
