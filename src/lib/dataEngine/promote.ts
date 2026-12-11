/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { compileMatchLedger, type CompiledMatchResult, type LedgerRow } from './compiler'
import type { EngineSportKind } from './dictionary'
import { idOf } from './auth'

const STATUS_TO_GLOBAL: Record<string, string> = {
  scheduled: 'scheduled',
  live: 'live',
  halftime: 'halftime',
  finished: 'finished',
  cancelled: 'cancelled',
}

async function ensureFallbackCompetition(payload: Payload, sportId: number | string) {
  const name = 'Community & Friendly Matches'
  const found = await payload.find({
    collection: 'competitions',
    where: { and: [{ name: { equals: name } }, { sport: { equals: sportId } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (found.docs[0]) return found.docs[0].id
  const created = await payload.create({
    collection: 'competitions',
    data: {
      name,
      sport: sportId as any,
      format: 'friendly',
      gender: 'mixed',
      listing: 'other',
      active: true,
    } as any,
    overrideAccess: true,
  })
  return created.id
}

async function resolveGlobalCompetition(payload: Payload, am: any): Promise<number | string> {
  const directComp = idOf(am.competition)
  if (directComp) return directComp as any
  const acId = idOf(am.agentCompetition)
  if (acId) {
    const ac: any = await payload.findByID({
      collection: 'agent-competitions',
      id: acId as any,
      depth: 0,
      overrideAccess: true,
    })
    const existing = idOf(ac?.promotedCompetition)
    if (existing) return existing as any
    const created = await payload.create({
      collection: 'competitions',
      data: {
        name: ac.name,
        sport: idOf(ac.sport) as any,
        gender: ac.gender || 'men',
        format: ac.format || 'league',
        listing: 'other',
        active: true,
      } as any,
      overrideAccess: true,
    })
    await payload.update({
      collection: 'agent-competitions',
      id: ac.id,
      data: { approvalStatus: 'approved', promotedCompetition: created.id } as any,
      overrideAccess: true,
    })
    return created.id
  }
  return ensureFallbackCompetition(payload, idOf(am.sport) as any)
}

async function resolveSquadPlayer(
  payload: Payload,
  teamId: number | string | null,
  playerId: unknown,
  playerName: string | null | undefined,
): Promise<number | string | null> {
  if (playerId) return playerId as any
  const name = String(playerName ?? '').trim()
  if (!teamId || !name) return null
  const found = await payload.find({
    collection: 'squad-players',
    where: { and: [{ team: { equals: teamId } }, { name: { like: name } }] },
    limit: 5,
    depth: 0,
    overrideAccess: true,
  })
  const hit = (found.docs as any[]).find(
    (p) => String(p.name).trim().toLowerCase() === name.toLowerCase(),
  )
  if (hit) return hit.id
  const created = await payload.create({
    collection: 'squad-players',
    data: { name, team: teamId as any } as any,
    overrideAccess: true,
  })
  return created.id
}

async function loadLedgerRows(payload: Payload, am: any): Promise<LedgerRow[]> {
  const allDocs: any[] = []
  let page = 1
  let hasNext = true
  while (hasNext && page <= 20) {
    const chunk = await payload.find({
      collection: 'match-event-ledger',
      where: { agentMatch: { equals: am.id } },
      limit: 1000,
      page,
      depth: 0,
      overrideAccess: true,
    })
    allDocs.push(...(chunk.docs as any[]))
    hasNext = Boolean((chunk as any).hasNextPage)
    page++
  }
  return allDocs.map((d) => ({
    eventUuid: d.eventUuid,
    sportKind: (d.sportKind || am.sportKind || 'football') as EngineSportKind,
    teamSide: d.teamSide,
    playerSlot: d.playerSlot,
    squadPlayerId: idOf(d.squadPlayer),
    playerName: d.playerName,
    category: d.category,
    eventType: d.eventType,
    outcome: d.outcome,
    subType: d.subType,
    secondaryPlayerSlot: d.secondaryPlayerSlot,
    secondaryPlayerName: d.secondaryPlayerName,
    minute: Number(d.minute ?? 0),
    second: Number(d.second ?? 0),
    period: d.period,
    pitchX: d.pitchX,
    pitchY: d.pitchY,
    endX: d.endX,
    endY: d.endY,
    videoStartMs: d.videoStartMs,
    videoEndMs: d.videoEndMs,
    xgValue: d.xgValue,
    source: d.source,
    verificationStatus: d.verificationStatus,
    ledgerStatus: d.ledgerStatus,
    linkedEventUuid: d.linkedEventUuid,
    revokesEventUuid: d.revokesEventUuid,
    supersedesEventUuid: d.supersedesEventUuid,
    note: d.note,
    recordedAt: d.recordedAt,
  }))
}

/**
 * Compile the shadow match and persist ONLY its own compiled stats.
 * This never writes to the global `matches` collection.
 */
async function compileAndPersistShadow(
  payload: Payload,
  agentMatchId: number | string,
): Promise<{ am: any; compiled: CompiledMatchResult }> {
  const am: any = await payload.findByID({
    collection: 'agent-matches',
    id: agentMatchId as any,
    depth: 0,
    overrideAccess: true,
  })
  if (!am) throw new Error('AgentMatch not found')

  const rows = await loadLedgerRows(payload, am)
  const acId = idOf(am.agentCompetition)
  const acDoc: any = acId
    ? await payload
        .findByID({
          collection: 'agent-competitions',
          id: acId as any,
          depth: 0,
          overrideAccess: true,
        })
        .catch(() => null)
    : null
  const anonymizeMinorsPublic = Boolean(acDoc?.anonymizeMinorsPublic)
  const sportKind = (am.sportKind || 'football') as EngineSportKind
  const compiled = compileMatchLedger(rows, sportKind)

  await payload.update({
    collection: 'agent-matches',
    id: am.id,
    data: {
      homeScore: compiled.homeScore,
      awayScore: compiled.awayScore,
      compiledStats: {
        sportKind,
        anonymizeMinorsPublic,
        teamStats: compiled.teamStats,
        timeBuckets: compiled.timeBuckets,
        halfSplits: compiled.halfSplits,
        zones: compiled.zones,
        shotMap: compiled.shotMap,
        passMap: compiled.passMap,
        kickMap: compiled.kickMap,
        possession: compiled.possession,
        rugby: compiled.rugby,
        playerStats: anonymizeMinorsPublic ? [] : compiled.playerStats,
        sideTotals: compiled.sideTotals,
        pendingOutcomes: compiled.pendingOutcomes,
      },
      lastCompiledAt: new Date().toISOString(),
    } as any,
    overrideAccess: true,
  })

  return { am, compiled }
}

/**
 * Compile the shadow match for the agent's own preview.
 * NO global write. Safe to call from the agent event-sync route.
 */
export async function recompileAgentMatch(
  payload: Payload,
  agentMatchId: number | string,
): Promise<{ compiled: CompiledMatchResult }> {
  const { compiled } = await compileAndPersistShadow(payload, agentMatchId)
  return { compiled }
}

/**
 * Promote the shadow match to the global `matches` collection.
 * The ONLY function allowed to write global match data. Callers must be
 * editor/admin (enforced at the approve route).
 */
export async function promoteAgentMatch(
  payload: Payload,
  agentMatchId: number | string,
): Promise<{ compiled: CompiledMatchResult; promotedMatchId: number | string }> {
  const { am, compiled } = await compileAndPersistShadow(payload, agentMatchId)
  const existingGlobalId = idOf(am.globalMatch)
  const homeTeamId = idOf(am.homeTeam)
  const awayTeamId = idOf(am.awayTeam)
  const competitionId = await resolveGlobalCompetition(payload, am)
  const sportKind = (am.sportKind || 'football') as EngineSportKind

  const mappedEvents: any[] = []
  for (const ev of compiled.globalEvents) {
    const teamRef = ev.teamSide === 'home' ? homeTeamId : awayTeamId
    const playerRef = await resolveSquadPlayer(payload, teamRef, ev.squadPlayerId, ev.playerName)
    let offRef: number | string | null = null
    let assistRef: number | string | null = null
    if (ev.type === 'sub') {
      offRef = await resolveSquadPlayer(
        payload,
        teamRef,
        ev.secondarySquadPlayerId,
        ev.secondaryPlayerName,
      )
      if (!offRef || !playerRef) continue
    } else if (ev.secondaryPlayerName || ev.secondarySquadPlayerId) {
      assistRef = await resolveSquadPlayer(
        payload,
        teamRef,
        ev.secondarySquadPlayerId,
        ev.secondaryPlayerName,
      )
    }
    if (!playerRef && !ev.playerName) continue
    mappedEvents.push({
      type: ev.type,
      ...(teamRef ? { teamRef } : {}),
      team: ev.teamSide,
      ...(playerRef ? { playerRef } : {}),
      player: ev.playerName || 'Player',
      ...(offRef ? { offRef } : {}),
      ...(assistRef ? { assistRef } : {}),
      minute: ev.minute,
    })
  }

  const matchData: Record<string, any> = {
    competition: competitionId,
    sport: idOf(am.sport),
    kickoff: am.kickoff,
    status: STATUS_TO_GLOBAL[String(am.status ?? 'scheduled')] ?? 'scheduled',
    homeScore: compiled.homeScore,
    awayScore: compiled.awayScore,
    ...(sportKind === 'rugby'
      ? { homeTries: compiled.homeTries, awayTries: compiled.awayTries }
      : {}),
    ...(am.currentMinute ? { minute: `${am.currentMinute}'` } : {}),
    ...(homeTeamId ? { homeTeam: homeTeamId } : {}),
    ...(awayTeamId ? { awayTeam: awayTeamId } : {}),
    home: am.homeName,
    away: am.awayName,
    events: mappedEvents,
    teamStats: compiled.teamStats,
  }
  const ctx = {
    skipStadiumCheck: true,
    skipClashCheck: true,
    skipSportCheck: true,
    skipEntryCheck: true,
    skipDraftLineups: true,
    skipGateSync: true,
  }

  let promotedId: number | string
  if (existingGlobalId) {
    await payload.update({
      collection: 'matches',
      id: existingGlobalId as any,
      data: matchData as any,
      context: ctx,
      overrideAccess: true,
    })
    promotedId = existingGlobalId as any
  } else {
    const created = await payload.create({
      collection: 'matches',
      data: matchData as any,
      context: ctx,
      overrideAccess: true,
    })
    promotedId = created.id
    await payload.update({
      collection: 'agent-matches',
      id: am.id,
      data: { globalMatch: promotedId } as any,
      overrideAccess: true,
    })
  }
  return { compiled, promotedMatchId: promotedId }
}

/**
 * @deprecated Use `promoteAgentMatch` (approval path) or `recompileAgentMatch`
 * (agent preview path). Kept only so any unseen caller keeps compiling.
 * When `opts.forcePromote` is true this promotes; otherwise it compiles only.
 */
export async function recompileAndSyncAgentMatch(
  payload: Payload,
  agentMatchId: number | string,
  opts: { forcePromote?: boolean } = {},
): Promise<{ compiled: CompiledMatchResult; promotedMatchId: number | string | null }> {
  if (opts.forcePromote) {
    const res = await promoteAgentMatch(payload, agentMatchId)
    return { compiled: res.compiled, promotedMatchId: res.promotedMatchId }
  }
  const { compiled } = await recompileAgentMatch(payload, agentMatchId)
  const am: any = await payload.findByID({
    collection: 'agent-matches',
    id: agentMatchId as any,
    depth: 0,
    overrideAccess: true,
  })
  return { compiled, promotedMatchId: idOf(am?.globalMatch) }
}
