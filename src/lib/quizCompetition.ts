/**
 * quizCompetition.ts
 * Pure ranking, league-table, tournament window, and random matchmaking helpers (no DB access).
 * Group and individual leagues award 3 points for a round win, 1 point for a tied round lead,
 * and 0 otherwise, with cumulative score and speed (lower totalMs) as tie-breakers.
 */

export interface SimplePlayer {
  id: number
  username: string
}

export interface SimpleGroup {
  id: number
  name: string
  members: SimplePlayer[]
}

export interface SimpleAttempt {
  quizId: number
  playerId: number
  score: number
  ms: number
  finished: boolean
}

export interface IndividualLeagueRow {
  playerId: number
  username: string
  leaguePoints: number
  roundsWon: number
  roundsPlayed: number
  totalScore: number
  totalMs: number
}

export interface GroupLeagueRow {
  groupId: number
  name: string
  leaguePoints: number
  roundsWon: number
  roundsPlayed: number
  avgSum: number
  totalScore: number
  totalMs: number
  memberCount: number
}

export function computeIndividualLeagueStandings(
  players: SimplePlayer[],
  roundQuizIds: number[],
  attempts: SimpleAttempt[],
): IndividualLeagueRow[] {
  const byId = new Map<number, IndividualLeagueRow>()
  for (const p of players) {
    byId.set(p.id, {
      playerId: p.id,
      username: p.username,
      leaguePoints: 0,
      roundsWon: 0,
      roundsPlayed: 0,
      totalScore: 0,
      totalMs: 0,
    })
  }

  for (const qid of roundQuizIds) {
    const roundFinished = attempts.filter((a) => a.quizId === qid && a.finished && byId.has(a.playerId))
    if (!roundFinished.length) continue

    let topScore = -1
    for (const a of roundFinished) {
      const row = byId.get(a.playerId)!
      row.roundsPlayed += 1
      row.totalScore += a.score
      row.totalMs += a.ms
      if (a.score > topScore) topScore = a.score
    }

    const winners = roundFinished.filter((a) => a.score === topScore)
    if (winners.length === 1) {
      const w = byId.get(winners[0].playerId)!
      w.leaguePoints += 3
      w.roundsWon += 1
    } else if (winners.length > 1) {
      for (const wAttempt of winners) {
        const w = byId.get(wAttempt.playerId)!
        w.leaguePoints += 1
      }
    }
  }

  return [...byId.values()].sort(
    (a, b) =>
      b.leaguePoints - a.leaguePoints ||
      b.totalScore - a.totalScore ||
      a.totalMs - b.totalMs ||
      a.username.localeCompare(b.username),
  )
}

export function computeGroupLeagueStandings(
  groups: SimpleGroup[],
  roundQuizIds: number[],
  attempts: SimpleAttempt[],
): GroupLeagueRow[] {
  const byId = new Map<number, GroupLeagueRow>()
  const memberToGroup = new Map<number, number>()
  for (const g of groups) {
    byId.set(g.id, {
      groupId: g.id,
      name: g.name,
      leaguePoints: 0,
      roundsWon: 0,
      roundsPlayed: 0,
      avgSum: 0,
      totalScore: 0,
      totalMs: 0,
      memberCount: g.members.length,
    })
    for (const m of g.members) {
      if (!memberToGroup.has(m.id)) memberToGroup.set(m.id, g.id)
    }
  }

  for (const qid of roundQuizIds) {
    const roundStats = new Map<number, { total: number; count: number; ms: number }>()
    for (const a of attempts) {
      if (a.quizId !== qid || !a.finished) continue
      const gid = memberToGroup.get(a.playerId)
      if (!gid) continue
      const cur = roundStats.get(gid) ?? { total: 0, count: 0, ms: 0 }
      cur.total += a.score
      cur.count += 1
      cur.ms += a.ms
      roundStats.set(gid, cur)
    }
    if (!roundStats.size) continue

    let topAvg = -1
    const entries = [...roundStats.entries()].map(([gid, s]) => {
      const avg = s.total / s.count
      if (avg > topAvg) topAvg = avg
      const row = byId.get(gid)!
      row.roundsPlayed += 1
      row.avgSum += avg
      row.totalScore += s.total
      row.totalMs += s.ms
      return { gid, avg }
    })

    const winners = entries.filter((e) => Math.abs(e.avg - topAvg) < 0.0001)
    if (winners.length === 1) {
      const w = byId.get(winners[0].gid)!
      w.leaguePoints += 3
      w.roundsWon += 1
    } else if (winners.length > 1) {
      for (const wEntry of winners) {
        byId.get(wEntry.gid)!.leaguePoints += 1
      }
    }
  }

  return [...byId.values()].sort(
    (a, b) =>
      b.leaguePoints - a.leaguePoints ||
      b.avgSum - a.avgSum ||
      b.totalScore - a.totalScore ||
      a.totalMs - b.totalMs ||
      a.name.localeCompare(b.name),
  )
}

export function canJoinTournament(
  t: {
    status: string
    endsAt?: string | null
    maxParticipants?: number | null
    currentCount: number
  },
  nowMs = Date.now(),
): { ok: true } | { ok: false; reason: string } {
  if (t.status === 'closed') return { ok: false, reason: 'This competition has already ended.' }
  if (t.endsAt) {
    const endMs = Date.parse(t.endsAt)
    if (Number.isFinite(endMs) && endMs < nowMs) {
      return { ok: false, reason: 'The entry window for this tournament has closed.' }
    }
  }
  const cap = Number(t.maxParticipants ?? 16)
  if (Number.isFinite(cap) && cap > 0 && t.currentCount >= cap) {
    return { ok: false, reason: 'This competition is full.' }
  }
  return { ok: true }
}

export interface WaitingChallengeCandidate {
  id: number
  createdByPlayerId: number
  quizId: number
  createdAtMs: number
}

/** Picks the oldest waiting random-match challenge created by someone else. */
export function pickRandomOpponentChallenge(
  waiting: WaitingChallengeCandidate[],
  myPlayerId: number,
  preferredQuizId?: number | null,
): WaitingChallengeCandidate | null {
  const eligible = waiting
    .filter((c) => c.createdByPlayerId !== myPlayerId)
    .filter((c) => !preferredQuizId || c.quizId === preferredQuizId)
    .sort((a, b) => a.createdAtMs - b.createdAtMs || a.id - b.id)
  return eligible[0] ?? null
}
