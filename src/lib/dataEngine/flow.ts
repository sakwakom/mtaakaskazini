import {
  getEventDef,
  newEventUuid,
  type EngineSportKind,
  type EventDef,
  type NextLogicalAction,
} from './dictionary'
import type { QueuedEventPayload } from './offlineQueue'

const PASS_BUILDERS = new Set([
  'pass',
  'progressive-pass',
  'through-pass',
  'key-pass',
  'cross-left',
  'cross-right',
  'set-piece-chance',
])

const RUGBY_ASSIST_BUILDERS = new Set(['rugby-pass', 'base-pass', 'line-break', 'offload'])

export function resolveTapAction(
  def: EventDef,
  tapCount: 1 | 2,
): { eventType: string; outcome?: string } {
  if (tapCount === 2) {
    if (def.oppositeEventType) {
      const opp = getEventDef(def.sport, def.oppositeEventType)
      return { eventType: def.oppositeEventType, outcome: opp?.outcomes?.[0] }
    }
    return {
      eventType: def.eventType,
      outcome: def.doubleTapOutcome || def.outcomes?.[1] || def.outcomes?.[0],
    }
  }
  return {
    eventType: def.eventType,
    outcome: def.singleTapOutcome || def.outcomes?.[0],
  }
}

export function classifyRuckSpeed(
  videoStartMs?: number | null,
  videoEndMs?: number | null,
  subType?: string | null,
): 'under-3s' | 'over-3s' {
  if (subType === 'under-3s' || subType === 'over-3s') return subType
  if (typeof videoStartMs === 'number' && typeof videoEndMs === 'number' && videoEndMs > videoStartMs) {
    return videoEndMs - videoStartMs <= 3000 ? 'under-3s' : 'over-3s'
  }
  return 'under-3s'
}

export function getNextLogicalActions(
  sport: EngineSportKind,
  eventType: string,
): NextLogicalAction[] {
  return getEventDef(sport, eventType)?.nextActions ?? []
}

/**
 * Logical auto-chaining:
 * - Football: Pass (Player X) -> Shot/Goal (Player Y) within 2 minutes automatically attributes
 *   secondaryPlayer (assister) on the Goal + emits an `assist` ledger row on Player X (and
 *   a `key-pass` if the builder was a regular pass).
 * - Rugby: Pass/LineBreak (Player X) -> Try (Player Y) within 2 minutes auto-attributes
 *   `rugby-assist` on Player X.
 */
export function deriveAutoChainedEvents(
  sport: EngineSportKind,
  primary: QueuedEventPayload,
  recentFeed: {
    eventUuid: string
    teamSide: 'home' | 'away'
    playerSlot?: string | null
    squadPlayerId?: number | string | null
    playerName?: string | null
    eventType: string
    outcome?: string | null
    minute: number
    second?: number | null
  }[],
): { enrichedPrimary: QueuedEventPayload; extraEvents: QueuedEventPayload[] } {
  const enrichedPrimary: QueuedEventPayload = { ...primary }
  const extraEvents: QueuedEventPayload[] = []
  const nowSec = primary.minute * 60 + (primary.second ?? 0)

  const findLastBuilder = (allowedTypes: Set<string>) => {
    const ordered = [...recentFeed].sort((a, b) => {
      const at = a.minute * 60 + (a.second ?? 0)
      const bt = b.minute * 60 + (b.second ?? 0)
      return bt - at || b.eventUuid.localeCompare(a.eventUuid)
    })
    for (let i = 0; i < ordered.length; i++) {
      const cand = ordered[i]
      if (cand.teamSide !== primary.teamSide) continue
      if (!allowedTypes.has(cand.eventType)) continue
      if (cand.outcome === 'incomplete' || cand.outcome === 'bad-pass' || cand.outcome === 'blocked') continue
      const candSec = cand.minute * 60 + (cand.second ?? 0)
      if (nowSec - candSec < 0 || nowSec - candSec > 120) continue
      const samePlayer =
        (cand.playerSlot && primary.playerSlot && cand.playerSlot === primary.playerSlot) ||
        (cand.playerName &&
          primary.playerName &&
          cand.playerName.trim().toLowerCase() === primary.playerName.trim().toLowerCase())
      if (samePlayer) continue
      if (cand.playerName || cand.playerSlot) return cand
    }
    return null
  }

  if (sport === 'football' && primary.eventType === 'goal') {
    const builder = !primary.secondaryPlayerName ? findLastBuilder(PASS_BUILDERS) : null
    if (builder) {
      enrichedPrimary.secondaryPlayerSlot = builder.playerSlot ?? undefined
      enrichedPrimary.secondaryPlayerName = builder.playerName ?? undefined
      extraEvents.push({
        eventUuid: newEventUuid(),
        teamSide: primary.teamSide,
        playerSlot: builder.playerSlot ?? undefined,
        squadPlayerId: builder.squadPlayerId ?? undefined,
        playerName: builder.playerName ?? undefined,
        secondaryPlayerSlot: primary.playerSlot,
        secondaryPlayerName: primary.playerName,
        eventType: 'assist',
        outcome: 'complete',
        minute: primary.minute,
        second: primary.second,
        period: primary.period,
        linkedEventUuid: primary.eventUuid,
        note: `Auto-assist from ${builder.eventType} -> ${primary.playerName || 'goal'}`,
        recordedAt: new Date().toISOString(),
      })
      if (builder.eventType === 'pass' || builder.eventType === 'progressive-pass') {
        extraEvents.push({
          eventUuid: newEventUuid(),
          teamSide: primary.teamSide,
          playerSlot: builder.playerSlot ?? undefined,
          squadPlayerId: builder.squadPlayerId ?? undefined,
          playerName: builder.playerName ?? undefined,
          eventType: 'key-pass',
          outcome: 'complete',
          minute: primary.minute,
          second: primary.second,
          period: primary.period,
          linkedEventUuid: primary.eventUuid,
          recordedAt: new Date().toISOString(),
        })
      }
    }
  } else if (sport === 'rugby' && primary.eventType === 'try') {
    const builder = !primary.secondaryPlayerName ? findLastBuilder(RUGBY_ASSIST_BUILDERS) : null
    if (builder) {
      enrichedPrimary.secondaryPlayerSlot = builder.playerSlot ?? undefined
      enrichedPrimary.secondaryPlayerName = builder.playerName ?? undefined
      extraEvents.push({
        eventUuid: newEventUuid(),
        teamSide: primary.teamSide,
        playerSlot: builder.playerSlot ?? undefined,
        squadPlayerId: builder.squadPlayerId ?? undefined,
        playerName: builder.playerName ?? undefined,
        secondaryPlayerSlot: primary.playerSlot,
        secondaryPlayerName: primary.playerName,
        eventType: 'rugby-assist',
        subType: builder.eventType === 'line-break' ? 'line-break-assist' : 'try-assist',
        outcome: 'complete',
        minute: primary.minute,
        second: primary.second,
        period: primary.period,
        linkedEventUuid: primary.eventUuid,
        note: `Auto-assist from ${builder.eventType}`,
        recordedAt: new Date().toISOString(),
      })
    }
  }

  return { enrichedPrimary, extraEvents }
}
