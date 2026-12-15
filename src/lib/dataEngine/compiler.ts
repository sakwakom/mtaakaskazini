import { getEventDef, type EngineSportKind } from './dictionary'
import { classifyRuckSpeed } from './flow'
import { computeShotXg } from './xg'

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
  endX?: number | null
  endY?: number | null
  videoStartMs?: number | null
  videoEndMs?: number | null
  xgValue?: number | null
  source?: string | null
  verificationStatus?: string | null
  ledgerStatus: 'resolved' | 'pending_outcome' | 'revoked'
  linkedEventUuid?: string | null
  revokesEventUuid?: string | null
  supersedesEventUuid?: string | null
  note?: string | null
  recordedAt?: string | null
}

export interface RosterMetaSlot {
  slotId: string
  name: string
  shirtNumber?: number | null
  position?: string | null
  isStarter: boolean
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
  homePassesComplete: number
  homePassesTotal: number
  awayPassesComplete: number
  awayPassesTotal: number
  homeDuelsWon: number
  homeDuelsTotal: number
  awayDuelsWon: number
  awayDuelsTotal: number
  homeRecoveries: number
  awayRecoveries: number
  homeChances: number
  awayChances: number
  homeDefActions: number
  awayDefActions: number
}

export interface HalfSplitMetrics {
  shots: number
  shotsOnTarget: number
  goals: number
  passesComplete: number
  passesTotal: number
  duelsWon: number
  duelsTotal: number
  recoveries: number
  losses: number
  fouls: number
}

export interface ShotSpot {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerName: string
  minute: number
  x: number
  y: number
  outcome: 'goal' | 'on-target' | 'off-target' | 'blocked'
  subType?: string | null
  xgValue?: number
}

export interface PassVector {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerName: string
  minute: number
  x: number
  y: number
  endX: number
  endY: number
  complete: boolean
  eventType: string
}

export interface KickSpot {
  eventUuid: string
  teamSide: 'home' | 'away'
  eventType: 'conversion' | 'penalty-goal' | 'drop-goal'
  playerName: string
  minute: number
  made: boolean
  scoreAfter: string
  x: number
  y: number
}

export interface ZoneCounts {
  flanks: { left: number; center: number; right: number }
  thirds: { own: number; middle: number; final: number }
}

export interface EventMapSpot {
  eventUuid: string
  teamSide: 'home' | 'away'
  x: number
  y: number
  eventType: string
  playerName: string
  minute: number
}

export interface RugbyBreakdown {
  trySources: Record<string, number>
  tryOrigins: { ownHalf: number; hwTo22: number; inside22: number }
  tryUnits: { backs: number; forwards: number; penaltyTry: number }
  penaltyByFacet: Record<string, number>
  penaltyOptions: Record<string, number>
  turnoversConceded: Record<string, number>
  turnoversWon: Record<string, number>
  passUnits: { forwards: number; scrumhalf: number; backs: number }
  scrumOutcomes: {
    won: number
    lost: number
    collapsed: number
    penaltyWon: number
    penaltyConceded: number
    freeKick: number
  }
  lineoutOutcomes: {
    ownWon: number
    ownLost: number
    steals: number
    release: number
    driveMaul: number
  }
  ruckSpeed: { under3s: number; over3s: number }
  tightheads: number
  knockOns: number
  lostInTackle: number
  assistTackles: number
  goalableNotTaken: number
  no8Pickups: number
  basePasses: { scrum: number; lineout: number; ruck: number; maul: number; complete: number; total: number }
}

export interface PossessionSummary {
  tracked: boolean
  homePossessionPct: number
  awayPossessionPct: number
  homeTerritoryPct: number
  awayTerritoryPct: number
  ballInPlaySeconds: number
}

export interface SubstitutionLog {
  teamSide: 'home' | 'away'
  minute: number
  playerOn: string
  playerOff: string
}

export interface PlayerStatRow {
  key: string
  teamSide: 'home' | 'away'
  shirtNumber: number | null
  playerName: string
  minutesPlayed: number
  rating: number
  totalActions: number
  successfulActions: number
  goals: number
  assists: number
  shotsOnTarget: number
  shotsTotal: number
  passesComplete: number
  passesTotal: number
  progPassesComplete: number
  progPassesTotal: number
  keyPasses: number
  chancesCreated: number
  crossesComplete: number
  crossesTotal: number
  crossesLeftComplete: number
  crossesLeftTotal: number
  crossesRightComplete: number
  crossesRightTotal: number
  dribblesWon: number
  dribblesTotal: number
  tacklesWon: number
  tacklesTotal: number
  dominantTackles: number
  turnoverTackles: number
  tackleBreaks: number
  lineBreaks: number
  carries: number
  offloads: number
  kicksFromHand: number
  aerialsWon: number
  aerialsTotal: number
  interceptions: number
  clearances: number
  blocks: number
  saves: number
  claimsComplete: number
  claimsTotal: number
  gkDistributionComplete: number
  gkDistributionTotal: number
  gkRunOutsSuccessful: number
  gkRunOutsTotal: number
  boxTouches: number
  boxCarries: number
  recoveries: number
  losses: number
  foulsCommitted: number
  foulsSuffered: number
  offsides: number
  tries: number
  conversionsMade: number
  conversionsMissed: number
  penaltiesMade: number
  penaltiesMissed: number
  dropGoalsMade: number
  dropGoalsMissed: number
  rugbyPoints: number
  pointsPer80: number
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
  halfSplits: {
    home: { first: HalfSplitMetrics; second: HalfSplitMetrics }
    away: { first: HalfSplitMetrics; second: HalfSplitMetrics }
  }
  zones: {
    home: { attacks: ZoneCounts; recoveries: ZoneCounts; losses: ZoneCounts }
    away: { attacks: ZoneCounts; recoveries: ZoneCounts; losses: ZoneCounts }
  }
  shotMap: ShotSpot[]
  passMap: PassVector[]
  eventMap: EventMapSpot[]
  heatGrid: { home: number[][]; away: number[][] }
  kickMap: KickSpot[]
  substitutions: SubstitutionLog[]
  possession: PossessionSummary
  rugby: { home: RugbyBreakdown; away: RugbyBreakdown }
  playerStats: PlayerStatRow[]
  sideTotals: Record<'home' | 'away', Record<string, number>>
}

const BUCKET_LABELS = ['1-15', '16-30', '31-45+', '46-60', '61-75', '76-90+'] as const
type BucketLabel = (typeof BUCKET_LABELS)[number]

function isFirstHalf(minute: number, period?: string | null): boolean {
  if (period === '1H') return true
  if (period === '2H' || period === 'ET1' || period === 'ET2') return false
  return minute <= 45
}

function timeBucketOf(minute: number, period?: string | null): BucketLabel {
  if (isFirstHalf(minute, period)) {
    if (minute <= 15) return '1-15'
    if (minute <= 30) return '16-30'
    return '31-45+'
  }
  if (minute <= 60) return '46-60'
  if (minute <= 75) return '61-75'
  return '76-90+'
}

const emptyHalf = (): HalfSplitMetrics => ({
  shots: 0,
  shotsOnTarget: 0,
  goals: 0,
  passesComplete: 0,
  passesTotal: 0,
  duelsWon: 0,
  duelsTotal: 0,
  recoveries: 0,
  losses: 0,
  fouls: 0,
})

const emptyZones = (): ZoneCounts => ({
  flanks: { left: 0, center: 0, right: 0 },
  thirds: { own: 0, middle: 0, final: 0 },
})

const emptyRugbyBreakdown = (): RugbyBreakdown => ({
  trySources: {},
  tryOrigins: { ownHalf: 0, hwTo22: 0, inside22: 0 },
  tryUnits: { backs: 0, forwards: 0, penaltyTry: 0 },
  penaltyByFacet: {},
  penaltyOptions: {},
  turnoversConceded: {},
  turnoversWon: {},
  passUnits: { forwards: 0, scrumhalf: 0, backs: 0 },
  scrumOutcomes: { won: 0, lost: 0, collapsed: 0, penaltyWon: 0, penaltyConceded: 0, freeKick: 0 },
  lineoutOutcomes: { ownWon: 0, ownLost: 0, steals: 0, release: 0, driveMaul: 0 },
  ruckSpeed: { under3s: 0, over3s: 0 },
  tightheads: 0,
  knockOns: 0,
  lostInTackle: 0,
  assistTackles: 0,
  goalableNotTaken: 0,
  no8Pickups: 0,
  basePasses: { scrum: 0, lineout: 0, ruck: 0, maul: 0, complete: 0, total: 0 },
})

function addZone(z: ZoneCounts, x?: number | null, y?: number | null) {
  if (typeof x !== 'number' || typeof y !== 'number') return
  if (y < 33.34) z.flanks.left++
  else if (y <= 66.67) z.flanks.center++
  else z.flanks.right++

  if (x < 33.34) z.thirds.own++
  else if (x <= 66.67) z.thirds.middle++
  else z.thirds.final++
}

function inc(map: Record<string, number>, key: string, by = 1) {
  map[key] = (map[key] ?? 0) + by
}

function rugbyUnitOf(position?: string | null, shirt?: number | null): 'forwards' | 'scrumhalf' | 'backs' {
  const pos = String(position ?? '').toUpperCase()
  if (pos === 'SH') return 'scrumhalf'
  if (pos === 'FWD') return 'forwards'
  if (pos === 'FH' || pos === 'BACK') return 'backs'
  if (shirt) {
    if (shirt >= 1 && shirt <= 8) return 'forwards'
    if (shirt === 9) return 'scrumhalf'
  }
  return 'backs'
}

export function computePendingPromptUuids(
  rows: LedgerRow[],
  defaultSport: EngineSportKind,
): Set<string> {
  const revokedUuids = new Set<string>()
  for (const r of rows) {
    if (r.revokesEventUuid) revokedUuids.add(r.revokesEventUuid)
    if (r.ledgerStatus === 'revoked') revokedUuids.add(r.eventUuid)
  }

  const active = rows.filter(
    (r) =>
      !r.revokesEventUuid &&
      !r.supersedesEventUuid &&
      r.eventType !== 'revoke' &&
      r.verificationStatus !== 'rejected' &&
      !revokedUuids.has(r.eventUuid),
  )

  const resolvedParentUuids = new Set<string>()
  for (const r of active) {
    if (!r.linkedEventUuid) continue
    const sport = r.sportKind ?? defaultSport
    const def = getEventDef(sport, r.eventType)
    if (r.eventType === 'resolve' || def?.resolvesOpponent) {
      resolvedParentUuids.add(r.linkedEventUuid)
    }
  }

  const pending = new Set<string>()
  for (const r of active) {
    if (r.ledgerStatus === 'pending_outcome' && !resolvedParentUuids.has(r.eventUuid)) {
      pending.add(r.eventUuid)
    }
  }
  return pending
}

export function compileMatchLedger(
  rows: LedgerRow[],
  sportKind: EngineSportKind,
  opts?: {
    rosters?: { home?: RosterMetaSlot[]; away?: RosterMetaSlot[] }
    matchDuration?: number
  },
): CompiledMatchResult {
  const revokedUuids = new Set<string>()
  const amendments = new Map<string, LedgerRow>()
  for (const r of rows) {
    if (r.revokesEventUuid) revokedUuids.add(r.revokesEventUuid)
    if (r.ledgerStatus === 'revoked') revokedUuids.add(r.eventUuid)
    if (r.supersedesEventUuid) {
      const prev = amendments.get(r.supersedesEventUuid)
      if (!prev || r.eventUuid.localeCompare(prev.eventUuid) >= 0) {
        amendments.set(r.supersedesEventUuid, r)
      }
    }
  }

  const active = rows
    .filter(
      (r) =>
        !r.revokesEventUuid &&
        !r.supersedesEventUuid &&
        r.eventType !== 'revoke' &&
        r.verificationStatus !== 'rejected' &&
        !revokedUuids.has(r.eventUuid),
    )
    .map((r) => {
      const am = amendments.get(r.eventUuid)
      if (!am) return r
      return {
        ...r,
        playerSlot: am.playerSlot ?? r.playerSlot,
        squadPlayerId: am.squadPlayerId ?? r.squadPlayerId,
        playerName: am.playerName ?? r.playerName,
        note: am.note ?? r.note,
        verificationStatus: am.verificationStatus ?? r.verificationStatus,
      }
    })
    .filter((r) => r.verificationStatus !== 'rejected')
    .slice()
    .sort((a, b) => {
      if (a.minute !== b.minute) return a.minute - b.minute
      const sa = a.second ?? 0
      const sb = b.second ?? 0
      if (sa !== sb) return sa - sb
      return a.eventUuid.localeCompare(b.eventUuid)
    })

  const resolvedParentUuids = new Set<string>()
  for (const r of active) {
    if (!r.linkedEventUuid) continue
    const def = getEventDef(r.sportKind ?? sportKind, r.eventType)
    if (r.eventType === 'resolve' || def?.resolvesOpponent) {
      resolvedParentUuids.add(r.linkedEventUuid)
    }
  }

  const pendingOutcomes = active
    .filter((r) => r.ledgerStatus === 'pending_outcome' && !resolvedParentUuids.has(r.eventUuid))
    .map((r) => r.eventUuid)

  const defaultDur = sportKind === 'rugby' ? 80 : 90
  const maxMin = active.reduce((m, r) => Math.max(m, r.minute), 0)
  const duration = opts?.matchDuration ?? Math.max(defaultDur, maxMin)

  let homeScore = 0
  let awayScore = 0
  let homeTries = 0
  let awayTries = 0

  const globalEvents: CompiledGlobalEvent[] = []
  const sideTotals: Record<'home' | 'away', Record<string, number>> = { home: {}, away: {} }
  const halfSplits = {
    home: { first: emptyHalf(), second: emptyHalf() },
    away: { first: emptyHalf(), second: emptyHalf() },
  }
  const zones = {
    home: { attacks: emptyZones(), recoveries: emptyZones(), losses: emptyZones() },
    away: { attacks: emptyZones(), recoveries: emptyZones(), losses: emptyZones() },
  }
  const rugby = {
    home: emptyRugbyBreakdown(),
    away: emptyRugbyBreakdown(),
  }
  const shotMap: ShotSpot[] = []
  const passMap: PassVector[] = []
  const eventMap: EventMapSpot[] = []
  const cols = sportKind === 'rugby' ? 4 : 6
  const rowsGrid = sportKind === 'rugby' ? 3 : 4
  const makeGrid = () => Array.from({ length: rowsGrid }, () => Array.from({ length: cols }, () => 0))
  const heatGrid = { home: makeGrid(), away: makeGrid() }
  const kickMap: KickSpot[] = []
  const substitutions: SubstitutionLog[] = []

  const possEvents: LedgerRow[] = []

  const buckets = new Map<BucketLabel, TimeBucketCounts>(
    BUCKET_LABELS.map((b) => [
      b,
      {
        bucket: b,
        homeShots: 0,
        awayShots: 0,
        homeGoals: 0,
        awayGoals: 0,
        homePassesComplete: 0,
        homePassesTotal: 0,
        awayPassesComplete: 0,
        awayPassesTotal: 0,
        homeDuelsWon: 0,
        homeDuelsTotal: 0,
        awayDuelsWon: 0,
        awayDuelsTotal: 0,
        homeRecoveries: 0,
        awayRecoveries: 0,
        homeChances: 0,
        awayChances: 0,
        homeDefActions: 0,
        awayDefActions: 0,
      },
    ]),
  )

  const rosterLookup = new Map<string, RosterMetaSlot>()
  for (const side of ['home', 'away'] as const) {
    for (const s of opts?.rosters?.[side] ?? []) {
      rosterLookup.set(`${side}:${s.slotId}`, s)
      if (s.name) rosterLookup.set(`${side}:${s.name.trim().toLowerCase()}`, s)
    }
  }

  const players = new Map<string, PlayerStatRow>()
  const intervals = new Map<string, { on: number; off: number }[]>()

  const ensurePlayer = (
    side: 'home' | 'away',
    slot?: string | null,
    name?: string | null,
  ): { row: PlayerStatRow; position?: string | null } | null => {
    const label = String(name ?? slot ?? '').trim()
    if (!label) return null
    const key = `${side}:${slot || label.toLowerCase()}`
    const meta =
      (slot ? rosterLookup.get(`${side}:${slot}`) : undefined) ||
      rosterLookup.get(`${side}:${label.toLowerCase()}`)
    let row = players.get(key)
    if (!row) {
      row = {
        key,
        teamSide: side,
        shirtNumber: meta?.shirtNumber ?? null,
        playerName: meta?.name || label,
        minutesPlayed: 0,
        rating: 6.0,
        totalActions: 0,
        successfulActions: 0,
        goals: 0,
        assists: 0,
        shotsOnTarget: 0,
        shotsTotal: 0,
        passesComplete: 0,
        passesTotal: 0,
        progPassesComplete: 0,
        progPassesTotal: 0,
        keyPasses: 0,
        chancesCreated: 0,
        crossesComplete: 0,
        crossesTotal: 0,
        crossesLeftComplete: 0,
        crossesLeftTotal: 0,
        crossesRightComplete: 0,
        crossesRightTotal: 0,
        dribblesWon: 0,
        dribblesTotal: 0,
        tacklesWon: 0,
        tacklesTotal: 0,
        dominantTackles: 0,
        turnoverTackles: 0,
        tackleBreaks: 0,
        lineBreaks: 0,
        carries: 0,
        offloads: 0,
        kicksFromHand: 0,
        aerialsWon: 0,
        aerialsTotal: 0,
        interceptions: 0,
        clearances: 0,
        blocks: 0,
        saves: 0,
        claimsComplete: 0,
        claimsTotal: 0,
        gkDistributionComplete: 0,
        gkDistributionTotal: 0,
        gkRunOutsSuccessful: 0,
        gkRunOutsTotal: 0,
        boxTouches: 0,
        boxCarries: 0,
        recoveries: 0,
        losses: 0,
        foulsCommitted: 0,
        foulsSuffered: 0,
        offsides: 0,
        tries: 0,
        conversionsMade: 0,
        conversionsMissed: 0,
        penaltiesMade: 0,
        penaltiesMissed: 0,
        dropGoalsMade: 0,
        dropGoalsMissed: 0,
        rugbyPoints: 0,
        pointsPer80: 0,
        yellowCards: 0,
        redCards: 0,
      }
      players.set(key, row)
      if (meta?.isStarter) {
        intervals.set(key, [{ on: 0, off: duration }])
      }
    }
    return { row, position: meta?.position }
  }

  for (const side of ['home', 'away'] as const) {
    for (const s of opts?.rosters?.[side] ?? []) {
      ensurePlayer(side, s.slotId, s.name)
    }
  }

  for (const r of active) {
    if (r.eventType === 'possession-state') {
      possEvents.push(r)
      continue
    }

    const side = r.teamSide
    const opp = side === 'home' ? 'away' : 'home'
    const tot = sideTotals[side]
    const b = buckets.get(timeBucketOf(r.minute, r.period))!
    const hs = isFirstHalf(r.minute, r.period) ? halfSplits[side].first : halfSplits[side].second
    const pWrap = ensurePlayer(side, r.playerSlot, r.playerName)
    const pr = pWrap?.row ?? null
    const pPos = pWrap?.position ?? null
    const zSide = zones[side]
    const rb = rugby[side]
    if (typeof r.pitchX === 'number' && typeof r.pitchY === 'number') {
      const nx = side === 'home' ? r.pitchX : 100 - r.pitchX
      const ny = r.pitchY
      const cIdx = Math.min(cols - 1, Math.max(0, Math.floor((nx / 100) * cols)))
      const rIdx = Math.min(rowsGrid - 1, Math.max(0, Math.floor((ny / 100) * rowsGrid)))
      heatGrid[side][rIdx][cIdx]++
      eventMap.push({
        eventUuid: r.eventUuid,
        teamSide: side,
        x: nx,
        y: ny,
        eventType: r.eventType,
        playerName: String(r.playerName || (side === 'home' ? 'Home' : 'Away')),
        minute: r.minute,
      })
    }

    if (sportKind === 'football') {
      if (r.eventType === 'goal') {
        if (side === 'home') {
          homeScore++
          b.homeGoals++
        } else {
          awayScore++
          b.awayGoals++
        }
        hs.goals++
        inc(tot, 'goals')
        if (!r.linkedEventUuid) {
          inc(tot, 'shotsOnTarget')
          inc(tot, 'shotsTotal')
          hs.shots++
          hs.shotsOnTarget++
          if (typeof r.pitchX === 'number' && typeof r.pitchY === 'number') {
            shotMap.push({
              eventUuid: r.eventUuid,
              teamSide: side,
              playerName: String(r.playerName || 'Player'),
              minute: r.minute,
              x: r.pitchX,
              y: r.pitchY,
              outcome: 'goal',
              subType: r.subType,
            })
          }
        }
        addZone(zSide.attacks, r.pitchX, r.pitchY)
        if (pr) {
          pr.goals++
          pr.totalActions++
          pr.successfulActions++
        }
        if (r.secondaryPlayerName || r.secondaryPlayerSlot) {
          const ar = ensurePlayer(side, r.secondaryPlayerSlot, r.secondaryPlayerName)?.row
          if (ar) ar.assists++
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
        if (opp === 'home') {
          homeScore++
          b.homeGoals++
        } else {
          awayScore++
          b.awayGoals++
        }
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
        if (r.eventType === 'shot-in-box') inc(tot, 'shotsInBox')
        else inc(tot, 'shotsOutBox')
        hs.shots++
        if (r.outcome === 'on-target') {
          inc(tot, 'shotsOnTarget')
          hs.shotsOnTarget++
        }
        if (side === 'home') b.homeShots++
        else b.awayShots++
        addZone(zSide.attacks, r.pitchX, r.pitchY)
        const shotXg = r.xgValue ?? computeShotXg({ x: r.pitchX, y: r.pitchY, subType: r.subType }).xgValue
        tot.xgTotal = Number(((tot.xgTotal ?? 0) + shotXg).toFixed(4))
        if (typeof r.pitchX === 'number' && typeof r.pitchY === 'number') {
          shotMap.push({
            eventUuid: r.eventUuid,
            teamSide: side,
            playerName: String(r.playerName || 'Player'),
            minute: r.minute,
            x: r.pitchX,
            y: r.pitchY,
            outcome:
              r.outcome === 'on-target'
                ? 'on-target'
                : r.outcome === 'blocked'
                  ? 'blocked'
                  : 'off-target',
            subType: r.subType,
            xgValue: shotXg,
          })
        }
        if (pr) {
          pr.shotsTotal++
          pr.totalActions++
          if (r.outcome === 'on-target') {
            pr.shotsOnTarget++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'set-piece-chance') {
        inc(tot, 'setPieceChances')
        inc(tot, 'chancesCreated')
        if (side === 'home') b.homeChances++
        else b.awayChances++
        if (pr) {
          pr.keyPasses++
          pr.chancesCreated++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (
        r.eventType === 'pass' ||
        r.eventType === 'progressive-pass' ||
        r.eventType === 'through-pass' ||
        r.eventType === 'key-pass' ||
        r.eventType === 'assist'
      ) {
        const ok = r.outcome !== 'incomplete'
        inc(tot, 'passesTotal')
        if (ok) inc(tot, 'passesComplete')
        if (r.eventType === 'progressive-pass') {
          inc(tot, 'progPassesTotal')
          if (ok) inc(tot, 'progPassesComplete')
        }
        if (r.eventType === 'pass' && r.subType === 'long') {
          inc(tot, 'longPassesTotal')
          if (ok) inc(tot, 'longPassesComplete')
        }
        if (r.eventType === 'through-pass') {
          inc(tot, 'throughBallsTotal')
          if (ok) inc(tot, 'throughBallsComplete')
        }
        hs.passesTotal++
        if (ok) hs.passesComplete++
        if (side === 'home') {
          b.homePassesTotal++
          if (ok) b.homePassesComplete++
        } else {
          b.awayPassesTotal++
          if (ok) b.awayPassesComplete++
        }
        addZone(zSide.attacks, r.pitchX, r.pitchY)
        if (r.eventType === 'key-pass') {
          inc(tot, 'chancesCreated')
          if (side === 'home') b.homeChances++
          else b.awayChances++
        }
        if (typeof r.pitchX === 'number' && typeof r.pitchY === 'number' && typeof r.endX === 'number' && typeof r.endY === 'number') {
          passMap.push({
            eventUuid: r.eventUuid,
            teamSide: side,
            playerName: String(r.playerName || 'Player'),
            minute: r.minute,
            x: r.pitchX,
            y: r.pitchY,
            endX: r.endX,
            endY: r.endY,
            complete: ok,
            eventType: r.eventType,
          })
        }
        if (pr) {
          pr.passesTotal++
          pr.totalActions++
          if (ok) {
            pr.passesComplete++
            pr.successfulActions++
          }
          if (r.eventType === 'progressive-pass') {
            pr.progPassesTotal++
            if (ok) pr.progPassesComplete++
          }
          if (r.eventType === 'key-pass') {
            pr.keyPasses++
            pr.chancesCreated++
          }
          if (r.eventType === 'assist') pr.assists++
        }
      } else if (r.eventType === 'cross-left' || r.eventType === 'cross-right') {
        const ok = r.outcome === 'complete'
        inc(tot, 'crossesTotal')
        if (ok) inc(tot, 'crossesComplete')
        if (r.eventType === 'cross-left') {
          inc(tot, 'crossesLeftTotal')
          if (ok) inc(tot, 'crossesLeftComplete')
        } else {
          inc(tot, 'crossesRightTotal')
          if (ok) inc(tot, 'crossesRightComplete')
        }
        addZone(zSide.attacks, r.pitchX, r.pitchY)
        if (pr) {
          pr.crossesTotal++
          pr.totalActions++
          if (r.eventType === 'cross-left') {
            pr.crossesLeftTotal++
            if (ok) pr.crossesLeftComplete++
          } else {
            pr.crossesRightTotal++
            if (ok) pr.crossesRightComplete++
          }
          if (ok) {
            pr.crossesComplete++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'dribble') {
        const won = r.outcome === 'won'
        inc(tot, 'duelsTotal')
        if (won) inc(tot, 'duelsWon')
        hs.duelsTotal++
        if (won) hs.duelsWon++
        if (side === 'home') {
          b.homeDuelsTotal++
          if (won) b.homeDuelsWon++
        } else {
          b.awayDuelsTotal++
          if (won) b.awayDuelsWon++
        }
        addZone(zSide.attacks, r.pitchX, r.pitchY)
        if (pr) {
          pr.dribblesTotal++
          pr.totalActions++
          if (won) {
            pr.dribblesWon++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'tackle' || r.eventType === 'aerial-duel') {
        const won = r.outcome === 'won'
        inc(tot, 'duelsTotal')
        if (won) inc(tot, 'duelsWon')
        if (r.eventType === 'tackle') {
          inc(tot, 'tacklesTotal')
          if (won) inc(tot, 'tacklesWon')
          if (side === 'home') b.homeDefActions++
          else b.awayDefActions++
        } else {
          inc(tot, 'aerialsTotal')
          if (won) inc(tot, 'aerialsWon')
        }
        hs.duelsTotal++
        if (won) hs.duelsWon++
        if (side === 'home') {
          b.homeDuelsTotal++
          if (won) b.homeDuelsWon++
        } else {
          b.awayDuelsTotal++
          if (won) b.awayDuelsWon++
        }
        if (pr) {
          pr.totalActions++
          if (won) pr.successfulActions++
          if (r.eventType === 'tackle') {
            pr.tacklesTotal++
            if (won) pr.tacklesWon++
          } else {
            pr.aerialsTotal++
            if (won) pr.aerialsWon++
          }
        }
      } else if (
        r.eventType === 'ball-recovery' ||
        r.eventType === 'ball-won' ||
        r.eventType === 'interception' ||
        (r.eventType === 'second-ball' && r.outcome === 'won')
      ) {
        inc(tot, 'recoveries')
        hs.recoveries++
        if (side === 'home') b.homeRecoveries++
        else b.awayRecoveries++
        addZone(zSide.recoveries, r.pitchX, r.pitchY)
        if (r.eventType === 'interception') {
          inc(tot, 'interceptions')
          if (r.subType === 'opp-half') inc(tot, 'interceptionsOppHalf')
          else inc(tot, 'interceptionsOwnHalf')
          if (side === 'home') b.homeDefActions++
          else b.awayDefActions++
        }
        if (r.eventType === 'second-ball') inc(tot, 'secondBallsWon')
        if (pr) {
          pr.totalActions++
          pr.successfulActions++
          pr.recoveries++
          if (r.eventType === 'interception') pr.interceptions++
        }
      } else if (r.eventType === 'ball') {
        const won = r.outcome === 'won' || r.subType === 'own-won' || r.subType === 'opp-won' || r.subType === 'second-ball'
        if (won) {
          inc(tot, 'recoveries')
          hs.recoveries++
          if (side === 'home') b.homeRecoveries++
          else b.awayRecoveries++
          if (pr) { pr.recoveries++; pr.totalActions++; pr.successfulActions++ }
        } else {
          inc(tot, 'losses')
          hs.losses++
          if (pr) { pr.losses++; pr.totalActions++ }
        }
      } else if (r.eventType === 'ball-lost' || (r.eventType === 'second-ball' && r.outcome === 'lost')) {
        inc(tot, 'losses')
        hs.losses++
        addZone(zSide.losses, r.pitchX, r.pitchY)
        if (pr) {
          pr.totalActions++
          pr.losses++
        }
      } else if (r.eventType === 'gk-save' && r.outcome === 'saved') {
        inc(tot, 'saves')
        if (pr) {
          pr.saves++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'gk-claim') {
        const ok = r.outcome === 'catch' || r.outcome === 'punch'
        inc(tot, 'claimsTotal')
        if (ok) inc(tot, 'claimsComplete')
        if (pr) {
          pr.claimsTotal++
          pr.totalActions++
          if (ok) {
            pr.claimsComplete++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'gk-goal-kick' || r.eventType === 'gk-throw-out' || r.eventType === 'gk-kick-out') {
        const ok = r.outcome !== 'incomplete'
        inc(tot, 'gkDistributionTotal')
        if (ok) inc(tot, 'gkDistributionComplete')
        if (r.eventType === 'gk-goal-kick') {
          inc(tot, 'gkGoalKicksTotal')
          if (ok) inc(tot, 'gkGoalKicksComplete')
        } else if (r.eventType === 'gk-throw-out') {
          inc(tot, 'gkThrowOutsTotal')
          if (ok) inc(tot, 'gkThrowOutsComplete')
        } else {
          inc(tot, 'gkKickOutsTotal')
          if (ok) inc(tot, 'gkKickOutsComplete')
        }
        if (pr) {
          pr.gkDistributionTotal++
          pr.passesTotal++
          pr.totalActions++
          if (ok) {
            pr.gkDistributionComplete++
            pr.passesComplete++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'gk-run-out') {
        const ok = r.outcome === 'successful'
        inc(tot, 'gkRunOutsTotal')
        if (ok) inc(tot, 'gkRunOutsSuccessful')
        if (pr) {
          pr.gkRunOutsTotal++
          pr.totalActions++
          if (ok) {
            pr.gkRunOutsSuccessful++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'clearance') {
        inc(tot, 'clearances')
        if (side === 'home') b.homeDefActions++
        else b.awayDefActions++
        if (pr) {
          pr.totalActions++
          pr.successfulActions++
          pr.clearances++
        }
      } else if (r.eventType === 'block') {
        inc(tot, 'blocks')
        if (side === 'home') b.homeDefActions++
        else b.awayDefActions++
        if (pr) {
          pr.totalActions++
          pr.successfulActions++
          pr.blocks++
        }
      } else if (r.eventType === 'box-touch') {
        inc(tot, 'boxTouches')
        if (pr) {
          pr.boxTouches++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'box-carry') {
        inc(tot, 'boxCarries')
        if (pr) {
          pr.boxCarries++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'throw-in') {
        inc(tot, 'throwIns')
        if (r.outcome === 'incomplete') {
          inc(tot, 'losses')
          hs.losses++
        }
      } else if (r.eventType === 'corner') {
        inc(tot, 'corners')
      } else if (r.eventType === 'offside') {
        inc(tot, 'offsides')
        if (pr) pr.offsides++
      } else if (r.eventType === 'foul') {
        if (r.outcome === 'won') {
          inc(tot, 'foulsWon')
          if (pr) pr.foulsSuffered++
        } else {
          inc(tot, 'fouls')
          hs.fouls++
          if (pr) pr.foulsCommitted++
        }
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
        const src = r.subType || 'open-play'
        inc(rb.trySources, src)
        if (src === 'penalty-try') rb.tryUnits.penaltyTry++
        else if (rugbyUnitOf(pPos, pr?.shirtNumber) === 'forwards') rb.tryUnits.forwards++
        else rb.tryUnits.backs++

        if (typeof r.pitchX === 'number') {
          if (r.pitchX < 40) rb.tryOrigins.ownHalf++
          else if (r.pitchX < 78) rb.tryOrigins.hwTo22++
          else rb.tryOrigins.inside22++
        }
        if (pr) {
          pr.tries++
          pr.rugbyPoints += 5
          pr.totalActions++
          pr.successfulActions++
        }
        if (r.secondaryPlayerName || r.secondaryPlayerSlot) {
          const assister = ensurePlayer(side, r.secondaryPlayerSlot, r.secondaryPlayerName)?.row
          if (assister) {
            assister.assists++
            assister.totalActions++
            assister.successfulActions++
          }
        }
        globalEvents.push({
          type: 'try',
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          secondarySquadPlayerId: r.secondarySquadPlayerId,
          secondaryPlayerName: r.secondaryPlayerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'conversion' || r.eventType === 'penalty-goal' || r.eventType === 'drop-goal') {
        const made = r.outcome !== 'missed'
        const pts = r.eventType === 'conversion' ? 2 : 3
        if (made) {
          if (side === 'home') homeScore += pts
          else awayScore += pts
          if (r.eventType === 'conversion') inc(tot, 'conversionsMade')
          else if (r.eventType === 'penalty-goal') inc(tot, 'penaltiesMade')
          else inc(tot, 'dropGoalsMade')
        } else {
          if (r.eventType === 'conversion') inc(tot, 'conversionsMissed')
          else if (r.eventType === 'penalty-goal') inc(tot, 'penaltiesMissed')
          else inc(tot, 'dropGoalsMissed')
        }
        if (typeof r.pitchX === 'number' && typeof r.pitchY === 'number') {
          kickMap.push({
            eventUuid: r.eventUuid,
            teamSide: side,
            eventType: r.eventType,
            playerName: String(r.playerName || 'Kicker'),
            minute: r.minute,
            made,
            scoreAfter: `${homeScore}-${awayScore}`,
            x: r.pitchX,
            y: r.pitchY,
          })
        }
        if (pr) {
          pr.totalActions++
          if (made) {
            pr.successfulActions++
            pr.rugbyPoints += pts
            if (r.eventType === 'conversion') pr.conversionsMade++
            else if (r.eventType === 'penalty-goal') pr.penaltiesMade++
            else pr.dropGoalsMade++
          } else {
            if (r.eventType === 'conversion') pr.conversionsMissed++
            else if (r.eventType === 'penalty-goal') pr.penaltiesMissed++
            else pr.dropGoalsMissed++
          }
        }
        const gType =
          r.eventType === 'conversion'
            ? made
              ? 'conversion'
              : 'conversion-missed'
            : r.eventType === 'penalty-goal'
              ? made
                ? 'penalty'
                : 'penalty-missed'
              : made
                ? 'drop-goal'
                : 'drop-goal-missed'
        globalEvents.push({
          type: gType,
          teamSide: side,
          squadPlayerId: r.squadPlayerId,
          playerName: r.playerName,
          minute: r.minute,
        })
      } else if (r.eventType === 'ball-carry') {
        inc(tot, 'carries')
        if (pr) {
          pr.carries++
          pr.totalActions++
          if (r.outcome !== 'no-gain') pr.successfulActions++
        }
      } else if (r.eventType === 'tackle-break') {
        inc(tot, 'tackleBreaks')
        if (pr) {
          pr.tackleBreaks++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'line-break') {
        inc(tot, 'lineBreaks')
        if (pr) {
          pr.lineBreaks++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'offload') {
        const ok = r.outcome !== 'incomplete'
        inc(tot, 'offloadsTotal')
        if (ok) inc(tot, 'offloads')
        if (pr) {
          pr.totalActions++
          if (ok) {
            pr.offloads++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'rugby-pass') {
        const bad = r.outcome === 'bad-pass'
        inc(tot, 'passesTotal')
        if (bad) inc(tot, 'badPasses')
        else inc(tot, 'passesComplete')
        rb.passUnits[rugbyUnitOf(pPos, pr?.shirtNumber)]++
        if (pr) {
          pr.passesTotal++
          pr.totalActions++
          if (!bad) {
            pr.passesComplete++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'kick-from-hand') {
        inc(tot, 'kicksFromHand')
        if (r.subType === '50-22') inc(tot, 'kicks5022')
        if (r.outcome === 'retained') inc(tot, 'kickPossessionsWon')
        if (pr) {
          pr.kicksFromHand++
          pr.totalActions++
          if (r.outcome === 'retained') pr.successfulActions++
        }
      } else if (r.eventType === 'restart') {
        inc(tot, 'restartsTotal')
        if (r.outcome === 'won') inc(tot, 'restartsWon')
      } else if (r.eventType === 'ruck') {
        inc(tot, 'rucksTotal')
        if (r.outcome === 'won') {
          inc(tot, 'rucksWon')
          const spd = classifyRuckSpeed(r.videoStartMs, r.videoEndMs, r.subType)
          if (spd === 'under-3s') {
            rb.ruckSpeed.under3s++
            inc(tot, 'rucksUnder3s')
          } else {
            rb.ruckSpeed.over3s++
            inc(tot, 'rucksOver3s')
          }
        } else inc(tot, 'rucksLost')
      } else if (r.eventType === 'maul') {
        inc(tot, 'maulsTotal')
        if (r.outcome === 'won') inc(tot, 'maulsWon')
      } else if (r.eventType === 'lineout') {
        if (r.outcome === 'steal' || r.subType === 'opp-throw') {
          if (r.outcome === 'steal' || r.outcome === 'won') rb.lineoutOutcomes.steals++
        } else {
          inc(tot, 'lineoutsTotal')
          if (r.outcome === 'won') {
            inc(tot, 'lineoutsWon')
            rb.lineoutOutcomes.ownWon++
          } else {
            rb.lineoutOutcomes.ownLost++
          }
          if (r.subType === 'own-maul') rb.lineoutOutcomes.driveMaul++
          else rb.lineoutOutcomes.release++
        }
      } else if (r.eventType === 'scrum') {
        inc(tot, 'scrumsTotal')
        if (r.outcome === 'won' || r.outcome === 'penalty-won' || r.outcome === 'tighthead') {
          inc(tot, 'scrumsWon')
          rb.scrumOutcomes.won++
          if (r.outcome === 'penalty-won') rb.scrumOutcomes.penaltyWon++
          if (r.outcome === 'tighthead') {
            rb.tightheads++
            inc(tot, 'tightheads')
          }
        } else if (r.outcome === 'collapsed') {
          rb.scrumOutcomes.collapsed++
        } else if (r.outcome === 'penalty-conceded') {
          rb.scrumOutcomes.penaltyConceded++
          rb.scrumOutcomes.lost++
        } else if (r.outcome === 'free-kick') {
          rb.scrumOutcomes.freeKick++
        } else {
          rb.scrumOutcomes.lost++
        }
      } else if (r.eventType === 'turnover-won') {
        inc(tot, 'turnoversWon')
        inc(rb.turnoversWon, r.subType || 'breakdown')
        hs.recoveries++
        if (pr) {
          pr.recoveries++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'turnover-conceded' || r.eventType === 'handling-error') {
        inc(tot, 'turnoversConceded')
        if (r.eventType === 'handling-error') inc(tot, 'handlingErrors')
        inc(rb.turnoversConceded, r.subType || (r.eventType === 'handling-error' ? 'knock-on' : 'other'))
        hs.losses++
        if (pr) {
          pr.losses++
          pr.totalActions++
        }
      } else if (r.eventType === 'entry-22') {
        inc(tot, 'entries22')
      } else if (r.eventType === 'penalty-conceded' || r.eventType === 'free-kick-conceded') {
        if (r.eventType === 'penalty-conceded') inc(tot, 'penaltiesConceded')
        else inc(tot, 'freeKicksConceded')
        inc(rb.penaltyByFacet, r.subType || 'general')
        if (r.outcome) inc(rb.penaltyOptions, r.outcome)
        hs.fouls++
        if (pr) pr.foulsCommitted++
      } else if (r.eventType === 'tackle') {
        const won = r.outcome !== 'missed'
        inc(tot, 'tacklesTotal')
        if (won) inc(tot, 'tacklesWon')
        else inc(tot, 'tacklesMissed')
        if (won && r.subType === 'dominant') inc(tot, 'dominantTackles')
        if (won && r.subType === 'turnover-tackle') inc(tot, 'turnoverTackles')
        hs.duelsTotal++
        if (won) hs.duelsWon++
        if (pr) {
          pr.tacklesTotal++
          pr.totalActions++
          if (won) {
            pr.tacklesWon++
            pr.successfulActions++
            if (r.subType === 'dominant') pr.dominantTackles++
            if (r.subType === 'turnover-tackle') pr.turnoverTackles++
          }
        }
      } else if (r.eventType === 'held-up') {
        inc(tot, 'heldUp')
        if (pr) {
          pr.totalActions++
          if (r.subType === 'defending') pr.successfulActions++
        }
      } else if (r.eventType === 'score-against') {
        inc(tot, 'scoresAgainst')
      } else if (r.eventType === 'penalty-gain') {
        inc(tot, 'penaltyGains')
        if (r.subType === 'goalable-not-taken') rb.goalableNotTaken++
        if (pr) {
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'knock-on') {
        rb.knockOns++
        inc(tot, 'knockOns')
        inc(tot, 'handlingErrors')
        inc(tot, 'turnoversConceded')
        inc(rb.turnoversConceded, 'knock-on')
        hs.losses++
        if (pr) {
          pr.losses++
          pr.totalActions++
        }
      } else if (r.eventType === 'lost-in-tackle') {
        rb.lostInTackle++
        inc(tot, 'lostInTackle')
        inc(tot, 'turnoversConceded')
        inc(rb.turnoversConceded, 'tackle-lost')
        hs.losses++
        if (pr) {
          pr.losses++
          pr.totalActions++
        }
      } else if (r.eventType === 'assist-tackle') {
        rb.assistTackles++
        inc(tot, 'assistTackles')
        if (pr) {
          pr.tacklesTotal++
          pr.tacklesWon++
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'no8-pickup') {
        rb.no8Pickups++
        inc(tot, 'no8Pickups')
        if (pr) {
          pr.carries++
          pr.totalActions++
          if (r.outcome === 'gain') pr.successfulActions++
        }
      } else if (r.eventType === 'base-pass') {
        const ok = r.outcome !== 'incomplete'
        rb.basePasses.total++
        if (ok) rb.basePasses.complete++
        if (r.subType === 'scrum') rb.basePasses.scrum++
        else if (r.subType === 'lineout') rb.basePasses.lineout++
        else if (r.subType === 'maul') rb.basePasses.maul++
        else rb.basePasses.ruck++
        inc(tot, 'passesTotal')
        if (ok) inc(tot, 'passesComplete')
        if (pr) {
          pr.passesTotal++
          pr.totalActions++
          if (ok) {
            pr.passesComplete++
            pr.successfulActions++
          }
        }
      } else if (r.eventType === 'charge-down') {
        const ok = r.outcome === 'won' || r.outcome === 'regathered'
        inc(tot, 'chargeDowns')
        if (ok) {
          inc(tot, 'chargeDownsWon')
          hs.recoveries++
        }
        if (pr) {
          pr.totalActions++
          if (ok) {
            pr.successfulActions++
            pr.recoveries++
          }
        }
      } else if (r.eventType === 'step-out') {
        inc(tot, 'stepOuts')
        inc(tot, 'turnoversConceded')
        inc(rb.turnoversConceded, 'step-out')
        hs.losses++
        if (pr) {
          pr.losses++
          pr.totalActions++
        }
      } else if (r.eventType === 'kick-reception') {
        const ok = r.outcome !== 'lost'
        inc(tot, 'kickReceptionsTotal')
        if (ok) {
          inc(tot, 'kickReceptionsWon')
          inc(tot, 'kickPossessionsWon')
          hs.recoveries++
        } else {
          hs.losses++
        }
        if (pr) {
          pr.totalActions++
          if (ok) {
            pr.successfulActions++
            pr.recoveries++
          } else {
            pr.losses++
          }
        }
      } else if (r.eventType === 'lineout-throw') {
        inc(tot, 'lineoutThrowsTotal')
        if (r.outcome === 'accurate') inc(tot, 'lineoutThrowsAccurate')
        if (pr) {
          pr.totalActions++
          if (r.outcome === 'accurate') pr.successfulActions++
        }
      } else if (r.eventType === 'lineout-jumper') {
        const ok = r.outcome === 'won' || r.outcome === 'steal'
        inc(tot, 'lineoutJumpsTotal')
        if (ok) inc(tot, 'lineoutJumpsWon')
        if (pr) {
          pr.totalActions++
          if (ok) pr.successfulActions++
        }
      } else if (r.eventType === 'restart-reception') {
        const ok = r.outcome === 'won'
        inc(tot, 'restartReceptionsTotal')
        if (ok) {
          inc(tot, 'restartReceptionsWon')
          inc(tot, 'restartsWon')
        }
        if (pr) {
          pr.totalActions++
          if (ok) pr.successfulActions++
        }
      } else if (r.eventType === 'restart-retrieval') {
        const ok = r.outcome === 'won'
        inc(tot, 'restartRetrievalsTotal')
        if (ok) {
          inc(tot, 'restartRetrievalsWon')
          inc(tot, 'restartsWon')
          hs.recoveries++
        }
        if (pr) {
          pr.totalActions++
          if (ok) {
            pr.successfulActions++
            pr.recoveries++
          }
        }
      } else if (r.eventType === 'advantage-gained') {
        inc(tot, 'advantagesGained')
        if (pr) {
          pr.totalActions++
          pr.successfulActions++
        }
      } else if (r.eventType === 'rugby-assist') {
        inc(tot, 'rugbyAssists')
        if (pr) {
          pr.assists++
          pr.totalActions++
          pr.successfulActions++
        }
      }
    }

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
      const onPlayer = ensurePlayer(side, r.playerSlot, r.playerName)?.row ?? null
      const offPlayer =
        r.secondaryPlayerName || r.secondaryPlayerSlot
          ? (ensurePlayer(side, r.secondaryPlayerSlot, r.secondaryPlayerName)?.row ?? null)
          : null
      if (onPlayer) {
        const list = intervals.get(onPlayer.key) ?? []
        list.push({ on: r.minute, off: duration })
        intervals.set(onPlayer.key, list)
      }
      if (offPlayer) {
        const list = intervals.get(offPlayer.key) ?? [{ on: 0, off: r.minute }]
        list[list.length - 1].off = r.minute
        intervals.set(offPlayer.key, list)
      }
      substitutions.push({
        teamSide: side,
        minute: r.minute,
        playerOn: onPlayer?.playerName || r.playerName || 'Sub On',
        playerOff: offPlayer?.playerName || r.secondaryPlayerName || 'Sub Off',
      })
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

  for (const p of players.values()) {
    const ivs = intervals.get(p.key) ?? []
    const mp = ivs.reduce((sum, iv) => sum + Math.max(0, iv.off - iv.on), 0)
    p.minutesPlayed = mp || (p.totalActions > 0 ? duration : 0)
    if (p.minutesPlayed > 0) {
      p.pointsPer80 = Number(((p.rugbyPoints / p.minutesPlayed) * 80).toFixed(1))
    }
    const rawRating =
      6.0 +
      p.goals * 1.1 +
      p.assists * 0.7 +
      p.shotsOnTarget * 0.25 +
      p.keyPasses * 0.35 +
      p.tacklesWon * 0.2 +
      p.interceptions * 0.2 +
      p.clearances * 0.1 +
      p.saves * 0.4 +
      p.tries * 1.2 -
      p.losses * 0.1 -
      p.yellowCards * 0.4 -
      p.redCards * 1.5
    p.rating = Number(Math.min(10, Math.max(4, rawRating)).toFixed(1))
  }

  // Possession & Territory integration from possession-state timestamps
  let homePossSec = 0
  let awayPossSec = 0
  let homeOppHalfSec = 0
  let awayOppHalfSec = 0
  for (let i = 0; i < possEvents.length; i++) {
    const cur = possEvents[i]
    if (cur.outcome === 'dead') continue
    const startSec = cur.minute * 60 + (cur.second ?? 0)
    const next = possEvents[i + 1]
    const endSec = next ? next.minute * 60 + (next.second ?? 0) : duration * 60
    const delta = Math.max(0, endSec - startSec)
    if (cur.teamSide === 'home') {
      homePossSec += delta
      if (cur.subType === 'opp-half') homeOppHalfSec += delta
    } else {
      awayPossSec += delta
      if (cur.subType === 'opp-half') awayOppHalfSec += delta
    }
  }
  const totalPossSec = homePossSec + awayPossSec
  const totalOppHalf = homeOppHalfSec + awayOppHalfSec
  const possession: PossessionSummary = {
    tracked: possEvents.length > 0 && totalPossSec > 0,
    homePossessionPct: totalPossSec > 0 ? Math.round((homePossSec / totalPossSec) * 100) : 50,
    awayPossessionPct: totalPossSec > 0 ? Math.round((awayPossSec / totalPossSec) * 100) : 50,
    homeTerritoryPct: totalOppHalf > 0 ? Math.round((homeOppHalfSec / totalOppHalf) * 100) : 50,
    awayTerritoryPct: totalOppHalf > 0 ? Math.round((awayOppHalfSec / totalOppHalf) * 100) : 50,
    ballInPlaySeconds: totalPossSec,
  }

  const teamStats: CompiledTeamStat[] =
    sportKind === 'football'
      ? [
          ...(possession.tracked
            ? [{ key: 'possession', home: possession.homePossessionPct, away: possession.awayPossessionPct }]
            : []),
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
          ...(possession.tracked
            ? [{ key: 'possession', home: possession.homePossessionPct, away: possession.awayPossessionPct }]
            : []),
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
    halfSplits,
    zones,
    shotMap,
    passMap,
    eventMap,
    heatGrid,
    kickMap,
    substitutions,
    possession,
    rugby,
    playerStats: Array.from(players.values()),
    sideTotals,
  }
}