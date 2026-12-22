import type { EngineSportKind, EventDef } from './dictionary'

export type MatchPeriod = '1H' | '2H' | 'ET1' | 'ET2'

export interface FormattedClock {
  label: string
  stoppage: boolean
  baseMinute: number
  displaySec: string
}

/**
 * Format match clock as mm:ss with stoppage-time notation (e.g. 45+2:14, 90+1:05).
 */
export function formatMatchClock(
  minute: number,
  second: number,
  period: MatchPeriod,
  sportKind: EngineSportKind,
): FormattedClock {
  const safeMin = Math.max(0, Math.floor(minute))
  const safeSec = Math.max(0, Math.min(59, Math.floor(second)))
  const displaySec = String(safeSec).padStart(2, '0')
  const halfLen = sportKind === 'rugby' ? 40 : 45
  const capMin =
    period === '1H'
      ? halfLen
      : period === '2H'
        ? halfLen * 2
        : period === 'ET1'
          ? halfLen * 2 + 15
          : halfLen * 2 + 30

  if (safeMin > capMin) {
    const added = safeMin - capMin
    return {
      label: `${capMin}+${added}:${displaySec}`,
      stoppage: true,
      baseMinute: capMin,
      displaySec,
    }
  }
  return {
    label: `${String(safeMin).padStart(2, '0')}:${displaySec}`,
    stoppage: false,
    baseMinute: safeMin,
    displaySec,
  }
}

/**
 * Returns true when an event implies possession cleanly switched to the logging team
 * (or back to the opposite team on a loss/turnover), so the UI can auto-flip activeSide.
 */
export function shouldAutoFlipPossession(
  sportKind: EngineSportKind,
  eventType: string,
  outcome?: string,
): 'flip-to-opponent' | null {
  const t = eventType.toLowerCase()
  const o = (outcome || '').toLowerCase()

  if (sportKind === 'rugby') {
    if (t === 'turnover' && (o === 'lost' || o === 'conceded')) return 'flip-to-opponent'
    if (t === 'penalty-conceded') return 'flip-to-opponent'
    if (t === 'rugby-pass' && (o === 'bad-pass' || o === 'intercepted')) return 'flip-to-opponent'
    if (t === 'lineout' && o === 'lost') return 'flip-to-opponent'
    if (t === 'scrum' && o === 'lost') return 'flip-to-opponent'
    if (t === 'tackle' && (o === 'won' || o === 'dominant' || o === 'turnover')) return 'flip-to-opponent'
    return null
  }

  // Football: clear defensive wins or turnovers imply next action belongs to the other side
  if (t === 'interception' || t === 'ball-recovery' || t === 'dispossessed') {
    return 'flip-to-opponent'
  }
  if (t === 'tackle' && (o === 'won' || o === '' || o === 'complete')) {
    return 'flip-to-opponent'
  }
  if (t === 'pass' && o === 'incomplete') {
    return 'flip-to-opponent'
  }
  if (t === 'gk-save' && (o === 'saved' || o === 'claimed' || o === 'punched' || o === 'caught')) {
    return 'flip-to-opponent'
  }
  if (t === 'clearance' && o !== 'failed') {
    return 'flip-to-opponent'
  }
  return null
}

export interface SwappableSlot {
  slotId: string
  isStarter: boolean
}

/**
 * Immutably swaps starter/bench flags between an on-pitch starter and a bench player.
 * Returns null if either player is missing or they are not starter vs bench.
 */
export function applySubstitutionSwap<T extends SwappableSlot>(
  roster: T[],
  playerOutSlotId: string,
  playerInSlotId: string,
): T[] | null {
  if (!playerOutSlotId || !playerInSlotId || playerOutSlotId === playerInSlotId) return null
  const outIdx = roster.findIndex((p) => p.slotId === playerOutSlotId)
  const inIdx = roster.findIndex((p) => p.slotId === playerInSlotId)
  if (outIdx === -1 || inIdx === -1) return null
  if (!roster[outIdx].isStarter || roster[inIdx].isStarter) return null

  return roster.map((p, idx) => {
    if (idx === outIdx) return { ...p, isStarter: false }
    if (idx === inIdx) return { ...p, isStarter: true }
    return p
  })
}

export interface PitchCoord {
  x: number
  y: number
}

function clamp100(val: number): number {
  return Math.round(Math.max(0, Math.min(100, val)) * 10) / 10
}

/**
 * Mirrors pitch coordinates when a team is attacking right-to-left (e.g., 2H auto-flip),
 * keeping values normalized and clamped inside [0, 100].
 */
export function flipPitchCoords(point: PitchCoord, shouldFlip: boolean): PitchCoord {
  if (!shouldFlip) {
    return { x: clamp100(point.x), y: clamp100(point.y) }
  }
  return { x: clamp100(100 - point.x), y: clamp100(100 - point.y) }
}

/**
 * Maps the top N high-frequency events to single-key numeric shortcuts ('1'..'9').
 */
export function getNumericShortcutDefs(
  eventsList: EventDef[],
  limit = 9,
): Array<{ key: string; def: EventDef }> {
  const cap = Math.max(1, Math.min(9, limit))
  return eventsList.slice(0, cap).map((def, idx) => ({
    key: String(idx + 1),
    def,
  }))
}

/**
 * Safely triggers a brief tactile pulse on touch devices without throwing in SSR/desktop.
 */
export function triggerTapHaptic(ms = 20): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms)
    }
  } catch {
    // Ignore vibration permission errors silently
  }
}

/**
 * Compact display name for mobile chip buttons (e.g. "Benson Omala" -> "Omala").
 */
export function shortSurname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length <= 1) return parts[0] || ''
  return parts[parts.length - 1]
}
