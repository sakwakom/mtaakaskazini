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

const KEY_PASS_UPGRADABLE = new Set(['pass', 'progressive-pass', 'through-pass', 'cross-left', 'cross-right'])
const RUGBY_ASSIST_BUILDERS = new Set(['rugby-pass', 'base-pass', 'line-break', 'offload'])
const BLOCKABLE_OPP_EVENTS = new Set(['shot-in-box', 'shot-out-box', 'cross-left', 'cross-right'])

const PERIOD_RANK: Record<string, number> = {
  '1H': 1,
  '2H': 2,
  ET1: 3,
  ET2: 4,
}

export interface FlowFeedItem {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerSlot?: string | null
  squadPlayerId?: number | string | null
  playerName?: string | null
  eventType: string
  outcome?: string | null
  subType?: string | null
  minute: number
  second?: number | null
  period?: string | null
  linkedEventUuid?: string | null
}

function periodRank(period?: string | null): number {
  return PERIOD_RANK[period || '1H'] ?? 1
}

function clockSec(ev: { minute: number; second?: number | null }): number {
  return ev.minute * 60 + (ev.second ?? 0)
}

function samePeriod(aPeriod?: string | null, bPeriod?: string | null): boolean {
  return (aPeriod || '1H') === (bPeriod || '1H')
}

function samePlayer(
  a: { playerSlot?: string | null; playerName?: string | null },
  b: { playerSlot?: string | null; playerName?: string | null },
): boolean {
  if (a.playerSlot && b.playerSlot) return a.playerSlot === b.playerSlot
  if (a.playerName && b.playerName) {
    return a.playerName.trim().toLowerCase() === b.playerName.trim().toLowerCase()
  }
  return false
}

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
 * Logical auto-chaining (strictly chronological & period-bounded; child -> parent link direction):
 * - Football `goal`: links preceding same-team builder (<=120s, same period, different player) as `assist`
 *   and `key-pass` (unless already a `key-pass`). Penalty goals link to preceding `penalty` (`won`, <=60s).
 * - Football `shot-in-box` / `shot-out-box`: upgrades preceding same-team completed pass (<=10s, same period,
 *   different player) to `key-pass` linked to the shot, and links `shot-in-box` to preceding completed cross (<=4s).
 * - Football `box-touch`: links to preceding same-team completed `cross-left`/`cross-right` (<=4s, same period).
 * - Football `block`: links to preceding opponent `shot-*` or `cross-*` (<=5s, same period).
 * - Football `second-yellow`: auto-logs `red-card` (`subType: 'second-yellow'`, linked to the second-yellow)
 *   when the player has 1 active `yellow-card` and no existing `red-card`.
 * - Rugby `try` (excluding `penalty-try`): links preceding same-team builder (<=120s, same period, different player)
 *   as `rugby-assist`.
 * - Rugby `ruck`: auto-classifies `subType` (`under-3s` / `over-3s`) when video timing exists.
 * - Rugby `lineout-throw` / `lineout-jumper`: auto-links to preceding same-team `lineout` (<=10s, same period).
 * Note: Rugby `knock-on`/`lost-in-tackle`/`step-out` do NOT auto-emit `turnover-conceded` because
 * `compiler.ts` already counts those events directly in `turnoversConceded` and `losses`.
 */
export function deriveAutoChainedEvents(
  sport: EngineSportKind,
  primary: QueuedEventPayload,
  recentFeed: FlowFeedItem[],
): { enrichedPrimary: QueuedEventPayload; extraEvents: QueuedEventPayload[] } {
  const enrichedPrimary: QueuedEventPayload = { ...primary }
  const extraEvents: QueuedEventPayload[] = []
  const nowSec = clockSec(primary)
  const primPeriod = primary.period || '1H'

  const orderedDesc = [...recentFeed].sort((a, b) => {
    const pd = periodRank(b.period) - periodRank(a.period)
    if (pd !== 0) return pd
    const td = clockSec(b) - clockSec(a)
    if (td !== 0) return td
    return b.eventUuid.localeCompare(a.eventUuid)
  })

  const findLast = (
    predicate: (cand: FlowFeedItem) => boolean,
    maxWindowSec: number,
  ): FlowFeedItem | null => {
    for (let i = 0; i < orderedDesc.length; i++) {
      const cand = orderedDesc[i]
      if (!samePeriod(cand.period, primPeriod)) continue
      const delta = nowSec - clockSec(cand)
      if (delta < 0) continue
      if (delta > maxWindowSec) break
      if (predicate(cand)) return cand
    }
    return null
  }

  const findLastBuilder = (allowedTypes: Set<string>, maxWindowSec: number) =>
    findLast(
      (cand) =>
        cand.teamSide === primary.teamSide &&
        allowedTypes.has(cand.eventType) &&
        cand.outcome !== 'incomplete' &&
        cand.outcome !== 'bad-pass' &&
        cand.outcome !== 'blocked' &&
        !samePlayer(cand, primary) &&
        Boolean(cand.playerName || cand.playerSlot),
      maxWindowSec,
    )

  if (sport === 'football') {
    if (primary.eventType === 'goal') {
      if (primary.subType === 'penalty') {
        if (!enrichedPrimary.linkedEventUuid) {
          const pen = findLast(
            (cand) =>
              cand.teamSide === primary.teamSide &&
              cand.eventType === 'penalty' &&
              cand.subType === 'won',
            60,
          )
          if (pen) enrichedPrimary.linkedEventUuid = pen.eventUuid
        }
      } else {
        const builder = !primary.secondaryPlayerName ? findLastBuilder(PASS_BUILDERS, 120) : null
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
            period: primPeriod,
            linkedEventUuid: primary.eventUuid,
            note: `Auto-assist from ${builder.eventType} -> ${primary.playerName || 'goal'}`,
            recordedAt: new Date().toISOString(),
          })
          if (builder.eventType !== 'key-pass' && (builder.eventType === 'pass' || builder.eventType === 'progressive-pass')) {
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
              period: primPeriod,
              linkedEventUuid: primary.eventUuid,
              recordedAt: new Date().toISOString(),
            })
          }
        }
      }
    } else if (primary.eventType === 'shot-in-box' || primary.eventType === 'shot-out-box') {
      if (primary.eventType === 'shot-in-box' && !enrichedPrimary.linkedEventUuid) {
        const cross = findLast(
          (cand) =>
            cand.teamSide === primary.teamSide &&
            (cand.eventType === 'cross-left' || cand.eventType === 'cross-right') &&
            cand.outcome !== 'incomplete' &&
            cand.outcome !== 'blocked',
          4,
        )
        if (cross) enrichedPrimary.linkedEventUuid = cross.eventUuid
      }
      if (primary.subType !== 'penalty') {
        const builder = findLastBuilder(KEY_PASS_UPGRADABLE, 10)
        const alreadyHasKeyPass = orderedDesc.some(
          (r) =>
            r.eventType === 'key-pass' &&
            r.teamSide === primary.teamSide &&
            r.linkedEventUuid === primary.eventUuid,
        )
        if (builder && !alreadyHasKeyPass) {
          extraEvents.push({
            eventUuid: newEventUuid(),
            teamSide: primary.teamSide,
            playerSlot: builder.playerSlot ?? undefined,
            squadPlayerId: builder.squadPlayerId ?? undefined,
            playerName: builder.playerName ?? undefined,
            secondaryPlayerSlot: primary.playerSlot,
            secondaryPlayerName: primary.playerName,
            eventType: 'key-pass',
            outcome: 'complete',
            minute: primary.minute,
            second: primary.second,
            period: primPeriod,
            linkedEventUuid: primary.eventUuid,
            note: `Auto key-pass from ${builder.eventType}`,
            recordedAt: new Date().toISOString(),
          })
        }
      }
    } else if (primary.eventType === 'box-touch' && !enrichedPrimary.linkedEventUuid) {
      const cross = findLast(
        (cand) =>
          cand.teamSide === primary.teamSide &&
          (cand.eventType === 'cross-left' || cand.eventType === 'cross-right') &&
          cand.outcome !== 'incomplete' &&
          cand.outcome !== 'blocked',
        4,
      )
      if (cross) enrichedPrimary.linkedEventUuid = cross.eventUuid
    } else if (primary.eventType === 'block' && !enrichedPrimary.linkedEventUuid) {
      const threat = findLast(
        (cand) => cand.teamSide !== primary.teamSide && BLOCKABLE_OPP_EVENTS.has(cand.eventType),
        5,
      )
      if (threat) enrichedPrimary.linkedEventUuid = threat.eventUuid
    } else if (primary.eventType === 'second-yellow' && (primary.playerSlot || primary.playerName)) {
      const hasFirstYellow = orderedDesc.some(
        (r) =>
          r.teamSide === primary.teamSide &&
          r.eventType === 'yellow-card' &&
          samePlayer(r, primary),
      )
      const hasRed = orderedDesc.some(
        (r) =>
          r.teamSide === primary.teamSide &&
          r.eventType === 'red-card' &&
          samePlayer(r, primary),
      )
      if (hasFirstYellow && !hasRed) {
        extraEvents.push({
          eventUuid: newEventUuid(),
          teamSide: primary.teamSide,
          playerSlot: primary.playerSlot,
          squadPlayerId: primary.squadPlayerId,
          playerName: primary.playerName,
          eventType: 'red-card',
          subType: 'second-yellow',
          minute: primary.minute,
          second: primary.second,
          period: primPeriod,
          linkedEventUuid: primary.eventUuid,
          note: 'Auto-dismissal from second yellow card',
          recordedAt: new Date().toISOString(),
        })
      }
    }
  } else if (sport === 'rugby') {
    if (primary.eventType === 'try' && primary.subType !== 'penalty-try') {
      const builder = !primary.secondaryPlayerName ? findLastBuilder(RUGBY_ASSIST_BUILDERS, 120) : null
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
          period: primPeriod,
          linkedEventUuid: primary.eventUuid,
          note: `Auto-assist from ${builder.eventType}`,
          recordedAt: new Date().toISOString(),
        })
      }
    } else if (
      primary.eventType === 'ruck' &&
      !enrichedPrimary.subType &&
      typeof primary.videoStartMs === 'number' &&
      typeof primary.videoEndMs === 'number' &&
      primary.videoEndMs > primary.videoStartMs
    ) {
      enrichedPrimary.subType = classifyRuckSpeed(primary.videoStartMs, primary.videoEndMs)
    } else if (
      (primary.eventType === 'lineout-throw' || primary.eventType === 'lineout-jumper') &&
      !enrichedPrimary.linkedEventUuid
    ) {
      const lineout = findLast(
        (cand) => cand.eventType === 'lineout',
        10,
      )
      if (lineout) enrichedPrimary.linkedEventUuid = lineout.eventUuid
    }
  }

  return { enrichedPrimary, extraEvents }
}
