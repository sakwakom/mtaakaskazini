import type { EngineSportKind } from './dictionary'

export interface LedgerRow {
  eventUuid: string
  sportKind: EngineSportKind
  teamSide: 'home' | 'away'
  playerSlot?: string | null
  squadPlayerId?: number | string | null
  playerName?: string | null
  category: string
  eventType: string
  outcome?: string | null
  subType?: string | null
  secondaryPlayerSlot?: string | null
  secondarySquadPlayerId?: number | string | null
  secondaryPlayerName?: string | null
  minute: number
  second?: number | null
  period?: string | null
  pitchX?: number | null
  pitchY?: number | null
  ledgerStatus: 'resolved' | 'pending_outcome' | 'revoked'
  linkedEventUuid?: string | null
  revokesEventUuid?: string | null
  recordedAt?: string | null
}

export interface CompiledTeamStat {
  key: string
  home: number
  away: number
  homeOf?: number
  awayOf?: number
}

export interface CompiledGlobalEvent {
  type: string
  teamSide: 'home' | 'away'
  squadPlayerId?: number | string | null
  playerName?: string | null
  secondarySquadPlayerId?: number | string | null
  secondaryPlayerName?: string | null
  minute: number
}

export interface TimeBucketCounts {
  bucket: '1-15' | '16-30' | '31-45+' | '46-60' | '61-75' | '76-90+'
  homeShots: number
  awayShots: number
  homeGoals: number
  awayGoals: number
}

export interface PlayerStatRow {
  key: string
  teamSide: 'home' | 'away'
  playerName: string
  goals: number
  assists: number
  shotsOnTarget: number
  shotsTotal: number
  passesComplete: number
  passesTotal: number
  tacklesWon: number
  tacklesTotal: number
  interceptions: number
  clearances: number
  tries: number
  conversionsMade: number
  penaltiesMade: number
  dropGoalsMade: number
  yellowCards: number
  redCards: number
}

export interface CompiledMatchResult {
  sportKind: EngineSportKind
  homeScore: number
  awayScore: number
  homeTries: number
  awayTries: number
  activeEventCount: number
  revokedCount: number
  pendingOutcomes: string[]
  globalEvents: CompiledGlobalEvent[]
  teamStats: CompiledTeamStat[]
  timeBuckets: TimeBucketCounts[]
  playerStats: PlayerStatRow[]
  sideTotals: Record<'home' | 'away', Record<string, number>>
}

const BUCKET_LABELS = ['1-15', '16-30', '31-45+', '46-60', '61-75', '76-90+'] as const
type BucketLabel = (typeof BUCKET_LABELS)[number]

function timeBucketOf(minute: number, period?: string | null): BucketLabel {
  if (period === '1H' || (period !== '2H' && period !== 'ET1' && period !== 'ET2' && minute <= 45)) {
    if (minute <= 15) return '1-15'
    if (minute <= 30) return '16-30'
    return '31-45+'
  }
  if (minute <= 60) return '46-60'
  if (minute <= 75) return '61-75'
  return '76-90+'
}

function emptyTotals(): Record<string, number> {
  return {}
}

function inc(map: Record<string, number>, key: string, by = 1) {
  map[key] = (map[key] ?? 0) + by
}

export function compileMatchLedger(
  rows: LedgerRow[],
  sportKind: EngineSportKind,
): CompiledMatchResult {
  const revokedUuids = new Set<string>()
  for (const r of rows) {
    if (r.revokesEventUuid) revokedUuids.add(r.revokesEventUuid)
    if (r.ledgerStatus === 'revoked') revokedUuids.add(r.eventUuid)
  }

  const active = rows
    .filter(
      (r) =>
        !r.revokesEventUuid &&
        r.eventType !== 'revoke' &&
        !revokedUuids.has(r.eventUuid),
    )
    .slice()
    .sort((a, b) => {
      if (a.minute !== b.minute) return a.minute - b.minute
      const sa = a.second ?? 0
      const sb = b.second ?? 0
      if (sa !== sb) return sa - sb
      return a.eventUuid.localeCompare(b.eventUuid)
    })

  const pendingOutcomes = active
    .filter((r) => r.ledgerStatus === 'pending_outcome')
    .map((r) => r.eventUuid)

  

  let homeScore = 0
  let awayScore = 0
  let homeTries = 0
  let awayTries = 0

  const globalEvents: CompiledGlobalEvent[] = []
  const sideTotals: Record<'home' | 'away', Record<string, number>> = {
    home: emptyTotals(),
    away: emptyTotals(),
  }

  const buckets = new Map<BucketLabel, TimeBucketCounts>(
    BUCKET_LABELS.map((b) => [
      b,
      { bucket: b, homeShots: 0, awayShots: 0, homeGoals: 0, awayGoals: 0 },
    ]),
  )

  const players = new Map<string, PlayerStatRow>()
  const playerRow = (r: LedgerRow): PlayerStatRow | null => {
    const label = String(r.playerName ?? r.playerSlot ?? '').trim()
    if (!label) return null
    const key = `${r.teamSide}:${r.playerSlot || label.toLowerCase()}`
    let row = players.get(key)
    if (!row) {
      row = {
        key,
        teamSide: r.teamSide,
        playerName: label,
        goals: 0,
        assists: 0,
        shotsOnTarget: 0,
        shotsTotal: 0,
        passesComplete: 0,
        passesTotal: 0,
        tacklesWon: 0,
        tacklesTotal: 0,
        interceptions: 0,
        clearances: 0,
        tries: 0,
        conversionsMade: 0,
        penaltiesMade: 0,
        dropGoalsMade: 0,
        yellowCards: 0,
        redCards: 0,
      }
      players.set(key, row)
    }
    return row
  }

  for (const r of active) {
    const side = r.teamSide
    const opp = side === 'home' ? 'away' : 'home'
    const tot = sideTotals[side]
    const b = buckets.get(timeBucketOf(r.minute, r.period))!
    const pr = playerRow(r)

    if (sportKind === 'football') {
      if (r.eventType === 'goal') {
        if (side === 'home') homeScore++
        else awayScore++
        if (side === 'home') b.homeGoals++
        else b.awayGoals++
        inc(tot, 'goals')
        if (!r.linkedEventUuid) {
          inc(tot, 'shotsOnTarget')
          inc(tot, 'shotsTotal')
        }
        if (pr) pr.goals++
        if (r.secondaryPlayerName || r.secondaryPlayerSlot) {
          const assistKey = `${side}:${r.secondaryPlayerSlot || String(r.secondaryPlayerName).trim().toLowerCase()}`
          const ar = players.get(assistKey) ?? {
            key: assistKey,
            teamSide: side,
            playerName: String(r.secondaryPlayerName ?? r.secondaryPlayerSlot ?? '').trim(),
            goals: 0,
            assists: 0,
            shotsOnTarget: 0,
            shotsTotal: 0,
            passesComplete: 0,
            passesTotal: 0,
            tacklesWon: 0,
            tacklesTotal: 0,
            interceptions: 0,
            clearances: 0,
            tries: 0,
            conversionsMade: 0,
            penaltiesMade: 0,
            dropGoalsMade: 0,
            yellowCards: 0,
            redCards: 0,
          }
          ar.assists++
          players.set(assistKey, ar)
        }
        globalEvents.push({
          type: r.subType === 'penalty' ? 'penalty' : 'goal',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          secondarySquadPlayerId: r.secondarySquadPlayerId,
          secondaryPlayerName: r.secondaryPlayerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'own-goal') {
        if (opp === 'home') homeScore++
        else awayScore++
        if (opp === 'home') b.homeGoals++
        else b.awayGoals++
        globalEvents.push({
          type: 'own-goal',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'penalty-missed') {
        globalEvents.push({
          type: 'penalty-missed',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
            } else if (r.eventType === 'shot-in-box' || r.eventType === 'shot-out-box') {
        inc(tot, 'shotsTotal')
        if (r.outcome === 'on-target') inc(tot, 'shotsOnTarget')
        if (pr) {
          pr.shotsTotal++
          if (r.outcome === 'on-target') pr.shotsOnTarget++
        }
        if (side === 'home') b.homeShots++
        else b.awayShots++
      } else if (r.eventType === 'progressive-pass' || r.eventType === 'key-pass' || r.eventType === 'assist') {
        inc(tot, 'passesTotal')
        if (r.outcome !== 'incomplete') inc(tot, 'passesComplete')
        if (pr) {
          pr.passesTotal++
          if (r.outcome !== 'incomplete') pr.passesComplete++
          if (r.eventType === 'assist') pr.assists++
        }
      } else if (r.eventType === 'tackle') {
        inc(tot, 'tacklesTotal')
        if (r.outcome === 'won') inc(tot, 'tacklesWon')
        if (pr) {
          pr.tacklesTotal++
          if (r.outcome === 'won') pr.tacklesWon++
        }
      } else if (r.eventType === 'interception') {
        inc(tot, 'interceptions')
        if (pr) pr.interceptions++
      } else if (r.eventType === 'clearance') {
        inc(tot, 'clearances')
        if (pr) pr.clearances++
      } else if (r.eventType === 'corner') {
        inc(tot, 'corners')
      } else if (r.eventType === 'offside') {
        inc(tot, 'offsides')
      } else if (r.eventType === 'foul' && r.outcome !== 'won') {
        inc(tot, 'fouls')
      }
    } else {
      // Rugby
      if (r.eventType === 'try') {
        if (side === 'home') {
          homeScore += 5
          homeTries++
        } else {
          awayScore += 5
          awayTries++
        }
        inc(tot, 'tries')
        if (pr) pr.tries++
        globalEvents.push({
          type: 'try',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          secondarySquadPlayerId: r.secondarySquadPlayerId,
          secondaryPlayerName: r.secondaryPlayerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'conversion') {
        const made = r.outcome !== 'missed'
        if (made) {
          if (side === 'home') homeScore += 2
          else awayScore += 2
          inc(tot, 'conversionsMade')
          if (pr) pr.conversionsMade++
        }
        globalEvents.push({
          type: made ? 'conversion' : 'conversion-missed',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'penalty-goal') {
        const made = r.outcome !== 'missed'
        if (made) {
          if (side === 'home') homeScore += 3
          else awayScore += 3
          inc(tot, 'penaltiesMade')
          if (pr) pr.penaltiesMade++
        }
        globalEvents.push({
          type: made ? 'penalty' : 'penalty-missed',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'drop-goal') {
        const made = r.outcome !== 'missed'
        if (made) {
          if (side === 'home') homeScore += 3
          else awayScore += 3
          inc(tot, 'dropGoalsMade')
          if (pr) pr.dropGoalsMade++
        }
        globalEvents.push({
          type: made ? 'drop-goal' : 'drop-goal-missed',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'lineout') {
        inc(tot, 'lineoutsTotal')
        if (r.outcome === 'won') inc(tot, 'lineoutsWon')
      } else if (r.eventType === 'scrum') {
        inc(tot, 'scrumsTotal')
        if (r.outcome === 'won') inc(tot, 'scrumsWon')
      } else if (r.eventType === 'turnover-won') {
        inc(tot, 'turnoversWon')
      } else if (r.eventType === 'handling-error') {
        inc(tot, 'handlingErrors')
      } else if (r.eventType === 'entry-22') {
        inc(tot, 'entries22')
      } else if (r.eventType === 'penalty-conceded') {
        inc(tot, 'penaltiesConceded')
      } else if (r.eventType === 'tackle') {
        inc(tot, 'tacklesTotal')
        if (r.outcome !== 'missed') inc(tot, 'tacklesWon')
        if (pr) {
          pr.tacklesTotal++
          if (r.outcome !== 'missed') pr.tacklesWon++
        }
      }
    }

    // Shared cards & subs
    if (r.eventType === 'yellow-card') {
      if (pr) pr.yellowCards++
      globalEvents.push({
        type: 'yellow',
        teamSide: side,
        squadPlayerId: r.squadPlayerId,
        playerName: r.playerName,
        minute: r.minute,
      })
    } else if (r.eventType === 'second-yellow') {
      if (pr) pr.yellowCards++
      globalEvents.push({
        type: 'second-yellow',
        teamSide: side,
        squadPlayerId: r.squadPlayerId,
        playerName: r.playerName,
        minute: r.minute,
      })
    } else if (r.eventType === 'red-card') {
      if (pr) pr.redCards++
      globalEvents.push({
        type: 'red',
        teamSide: side,
        squadPlayerId: r.squadPlayerId,
        playerName: r.playerName,
        minute: r.minute,
      })
    } else if (r.eventType === 'sub') {
      globalEvents.push({
        type: 'sub',
        teamSide: side,
        squadPlayerId: r.squadPlayerId,
        playerName: r.playerName,
        secondarySquadPlayerId: r.secondarySquadPlayerId,
        secondaryPlayerName: r.secondaryPlayerName,
        minute: r.minute,
      })
    }
  }

  const teamStats: CompiledTeamStat[] =
    sportKind === 'football'
      ? [
          {
            key: 'shots-on-target',
            home: sideTotals.home.shotsOnTarget ?? 0,
            away: sideTotals.away.shotsOnTarget ?? 0,
            homeOf: sideTotals.home.shotsTotal ?? 0,
            awayOf: sideTotals.away.shotsTotal ?? 0,
          },
          {
            key: 'passes',
            home: sideTotals.home.passesComplete ?? 0,
            away: sideTotals.away.passesComplete ?? 0,
            homeOf: sideTotals.home.passesTotal ?? 0,
            awayOf: sideTotals.away.passesTotal ?? 0,
          },
          { key: 'corners', home: sideTotals.home.corners ?? 0, away: sideTotals.away.corners ?? 0 },
          { key: 'offsides', home: sideTotals.home.offsides ?? 0, away: sideTotals.away.offsides ?? 0 },
          { key: 'fouls', home: sideTotals.home.fouls ?? 0, away: sideTotals.away.fouls ?? 0 },
        ]
      : [
          { key: 'entries-22', home: sideTotals.home.entries22 ?? 0, away: sideTotals.away.entries22 ?? 0 },
          { key: 'handling-errors', home: sideTotals.home.handlingErrors ?? 0, away: sideTotals.away.handlingErrors ?? 0 },
          {
            key: 'lineouts',
            home: sideTotals.home.lineoutsWon ?? 0,
            away: sideTotals.away.lineoutsWon ?? 0,
            homeOf: sideTotals.home.lineoutsTotal ?? 0,
            awayOf: sideTotals.away.lineoutsTotal ?? 0,
          },
          {
            key: 'scrums',
            home: sideTotals.home.scrumsWon ?? 0,
            away: sideTotals.away.scrumsWon ?? 0,
            homeOf: sideTotals.home.scrumsTotal ?? 0,
            awayOf: sideTotals.away.scrumsTotal ?? 0,
          },
          { key: 'turnovers-won', home: sideTotals.home.turnoversWon ?? 0, away: sideTotals.away.turnoversWon ?? 0 },
          { key: 'penalties-conceded', home: sideTotals.home.penaltiesConceded ?? 0, away: sideTotals.away.penaltiesConceded ?? 0 },
        ]

  return {
    sportKind,
    homeScore,
    awayScore,
    homeTries,
    awayTries,
    activeEventCount: active.length,
    revokedCount: rows.length - active.length,
    pendingOutcomes,
    globalEvents,
    teamStats,
    timeBuckets: BUCKET_LABELS.map((b) => buckets.get(b)!),
    playerStats: Array.from(players.values()),
    sideTotals,
  }
}