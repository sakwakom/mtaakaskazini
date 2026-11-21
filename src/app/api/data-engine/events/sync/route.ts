/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { isAgent, isEditorOrAdmin } from '@/access/roles'
import { authenticateRequest, idOf, jsonError } from '@/lib/dataEngine/auth'
import { getEventDef, triggersPendingOutcome, type EngineSportKind } from '@/lib/dataEngine/dictionary'
import { recompileAndSyncAgentMatch } from '@/lib/dataEngine/promote'

interface IncomingEvent {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerSlot?: string
  squadPlayerId?: number | string
  playerName?: string
  eventType: string
  outcome?: string
  subType?: string
  secondaryPlayerSlot?: string
  secondaryPlayerName?: string
  minute: number
  second?: number
  period?: '1H' | '2H' | 'ET1' | 'ET2'
  pitchX?: number
  pitchY?: number
  linkedEventUuid?: string
  revokesEventUuid?: string
  recordedAt?: string
}

function canAccessMatch(user: any, am: any): boolean {
  if (isEditorOrAdmin(user)) return true
  const uid = String(user.id)
  return (
    String(idOf(am.createdBy)) === uid ||
    String(idOf(am.homeAgent)) === uid ||
    String(idOf(am.awayAgent)) === uid
  )
}

export async function POST(req: Request) {
  const { payload, user } = await authenticateRequest(req)
  if (!user) return jsonError('Authentication required.', 401)
  if (!isAgent(user)) return jsonError('Agent role required.', 403)

  const body = await req.json().catch(() => null)
  const agentMatchId = body?.agentMatchId
  const events: IncomingEvent[] = Array.isArray(body?.events) ? body.events : []
  if (!agentMatchId || !events.length) return jsonError('agentMatchId and events[] are required.')
  if (events.length > 200) return jsonError('Maximum 200 events per sync batch.')

  const am: any = await payload
    .findByID({ collection: 'agent-matches', id: agentMatchId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!am) return jsonError('Agent match not found.', 404)
  if (!canAccessMatch(user, am)) return jsonError('Not assigned to this match.', 403)

  const sportKind = (am.sportKind || 'football') as EngineSportKind
  const accepted: string[] = []
  const duplicates: string[] = []
  const rejected: { eventUuid?: string; reason: string }[] = []

  for (const ev of events) {
    if (!ev?.eventUuid || typeof ev.eventUuid !== 'string') {
      rejected.push({ reason: 'Missing eventUuid' })
      continue
    }

    const dup = await payload.find({
      collection: 'match-event-ledger',
      where: { eventUuid: { equals: ev.eventUuid } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (dup.docs.length) {
      duplicates.push(ev.eventUuid)
      continue
    }

    if (ev.revokesEventUuid) {
      const targetRes = await payload.find({
        collection: 'match-event-ledger',
        where: {
          and: [
            { eventUuid: { equals: ev.revokesEventUuid } },
            { agentMatch: { equals: am.id } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const target: any = targetRes.docs[0]
      if (target && target.ledgerStatus !== 'revoked') {
        await payload.update({
          collection: 'match-event-ledger',
          id: target.id,
          data: { ledgerStatus: 'revoked' } as any,
          overrideAccess: true,
        })
      }
      await payload.create({
        collection: 'match-event-ledger',
        data: {
          eventUuid: ev.eventUuid,
          agentMatch: am.id,
          sportKind,
          teamSide: ev.teamSide || 'home',
          category: 'revoke',
          eventType: 'revoke',
          minute: Number(ev.minute ?? 0),
          second: Number(ev.second ?? 0),
          period: ev.period || '1H',
          ledgerStatus: 'resolved',
          revokesEventUuid: ev.revokesEventUuid,
          recordedBy: user.id,
          recordedAt: ev.recordedAt || new Date().toISOString(),
        } as any,
        overrideAccess: true,
      })
      accepted.push(ev.eventUuid)
      continue
    }

    const def = getEventDef(sportKind, ev.eventType)
    if (!def) {
      rejected.push({ eventUuid: ev.eventUuid, reason: `Unknown ${sportKind} eventType "${ev.eventType}"` })
      continue
    }
    const minute = Number(ev.minute)
    if (!Number.isFinite(minute) || minute < 0 || minute > 150) {
      rejected.push({ eventUuid: ev.eventUuid, reason: 'Minute must be between 0 and 150.' })
      continue
    }

    const isPending = triggersPendingOutcome(sportKind, ev.eventType, ev.outcome)
    await payload.create({
      collection: 'match-event-ledger',
      data: {
        eventUuid: ev.eventUuid,
        agentMatch: am.id,
        sportKind,
        teamSide: ev.teamSide,
        playerSlot: ev.playerSlot ?? null,
        squadPlayer: ev.squadPlayerId ?? null,
        playerName: ev.playerName ?? null,
        category: def.category,
        eventType: def.eventType,
        outcome: ev.outcome ?? null,
        subType: ev.subType ?? null,
        secondaryPlayerSlot: ev.secondaryPlayerSlot ?? null,
        secondaryPlayerName: ev.secondaryPlayerName ?? null,
        minute,
        second: Number(ev.second ?? 0),
        period: ev.period || '1H',
        pitchX: ev.pitchX ?? null,
        pitchY: ev.pitchY ?? null,
        ledgerStatus: isPending ? 'pending_outcome' : 'resolved',
        linkedEventUuid: ev.linkedEventUuid ?? null,
        recordedBy: user.id,
        recordedAt: ev.recordedAt || new Date().toISOString(),
      } as any,
      overrideAccess: true,
    })

    if (ev.linkedEventUuid && def.resolvesOpponent) {
      const parentRes = await payload.find({
        collection: 'match-event-ledger',
        where: {
          and: [
            { eventUuid: { equals: ev.linkedEventUuid } },
            { agentMatch: { equals: am.id } },
            { ledgerStatus: { equals: 'pending_outcome' } },
          ],
        },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      const parent: any = parentRes.docs[0]
      if (parent) {
        await payload.update({
          collection: 'match-event-ledger',
          id: parent.id,
          data: { ledgerStatus: 'resolved' } as any,
          overrideAccess: true,
        })
      }
    }

    accepted.push(ev.eventUuid)
  }

  const { compiled, promotedMatchId } = await recompileAndSyncAgentMatch(payload, am.id)

  return NextResponse.json({
    accepted,
    duplicates,
    rejected,
    pendingOutcomes: compiled.pendingOutcomes,
    homeScore: compiled.homeScore,
    awayScore: compiled.awayScore,
    promotedMatchId,
    compiled,
  })
}