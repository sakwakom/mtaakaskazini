import { getEventDef, type EngineSportKind } from './dictionary'

export interface ValidatableEvent {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerSlot?: string | null
  playerName?: string | null
  secondaryPlayerSlot?: string | null
  secondaryPlayerName?: string | null
  eventType: string
  outcome?: string | null
  subType?: string | null
  minute: number
  second?: number | null
  period?: string | null
  pitchX?: number | null
  pitchY?: number | null
  linkedEventUuid?: string | null
  revokesEventUuid?: string | null
  supersedesEventUuid?: string | null
  ledgerStatus?: string | null
  verificationStatus?: string | null
  recordedAt?: string | null
}

export interface ValidationRosterSlot {
  slotId: string
  name: string
  position?: string | null
  isStarter?: boolean
}

export type HardRefuseCode =
  | 'CLOCK_BOUNDS'
  | 'PLAYER_SENT_OFF'
  | 'PLAYER_SUBBED_OFF'
  | 'SELF_ASSIST'
  | 'TEAM_MISMATCH_ASSIST'
  | 'DUPLICATE_EVENT'
  | 'UNKNOWN_LINK'
  | 'OUT_OF_SCOPE_OUTCOME'
  | 'BLOCK_NO_SHOT'
  | 'GK_SAVE_NO_SHOT'
  | 'GOAL_DOUBLE_RESOLUTION'
  | 'GOAL_FROM_OWN_GOAL'
  | 'SECOND_YELLOW_NO_FIRST'
  | 'DOUBLE_YELLOW'
  | 'ASSIST_ON_NON_GOAL'
  | 'CONVERSION_NO_TRY'
  | 'DOUBLE_CONVERSION'
  | 'RUGBY_ASSIST_NO_PARENT'

export type SoftQaCode =
  | 'UNASSIGNED_KEY_EVENT'
  | 'OUTFIELD_GK_ACTION'
  | 'SIN_BIN_ACTIVITY'
  | 'SAME_TEAM_TURNOVER'
  | 'MISSING_PITCH_COORDS'
  | 'OUT_OF_ORDER_TIMESTAMP'
  | 'RAPID_OPPOSING_SCORES'
  | 'SHOT_SAVE_MISMATCH'
  | 'DANGLING_SHOT_ON_TARGET'
  | 'PENALTY_TRY_MISMATCH'
  | 'LINEOUT_RECONCILIATION_MISMATCH'
  | 'LINEOUT_NO_CONTEXT'
  | 'ACTIVE_PLAYER_COUNT'

export interface ValidationError {
  code: HardRefuseCode
  message: string
}

export interface ValidationResult {
  ok: boolean
  errors: ValidationError[]
}

export interface QaWarning {
  code: SoftQaCode
  severity: 'warning'
  message: string
  eventUuid?: string
  minute?: number
  period?: string
}

const PERIOD_RANK: Record<string, number> = {
  '1H': 1,
  '2H': 2,
  ET1: 3,
  ET2: 4,
}

const FOOTBALL_BLOCK_SOURCES = new Set(['shot-in-box', 'shot-out-box', 'cross-left', 'cross-right'])
const FOOTBALL_SHOT_TYPES = new Set(['shot-in-box', 'shot-out-box'])
const KEY_EVENTS_REQUIRE_PLAYER = new Set([
  'goal',
  'own-goal',
  'try',
  'yellow-card',
  'red-card',
  'second-yellow',
])
const COORD_REQUIRED_EVENTS = new Set([
  'shot-in-box',
  'shot-out-box',
  'goal',
  'try',
  'penalty-goal',
  'drop-goal',
])
const RUGBY_SIN_BIN_FLAG_SEC = 540 // 10:00 (600s) minus 60s grassroots clock-drift grace buffer

function periodOf(ev: { period?: string | null }): string {
  return ev.period || '1H'
}

function periodRank(period?: string | null): number {
  return PERIOD_RANK[period || '1H'] ?? 1
}

function clockSec(ev: { minute: number; second?: number | null }): number {
  return Number(ev.minute) * 60 + Number(ev.second ?? 0)
}

function playerKey(side: 'home' | 'away', slot?: string | null, name?: string | null): string | null {
  const s = String(slot ?? '').trim()
  if (s) return `${side}:slot:${s}`
  const n = String(name ?? '').trim().toLowerCase()
  if (n) return `${side}:name:${n}`
  return null
}

function sameEventPlayer(
  a: { teamSide: 'home' | 'away'; playerSlot?: string | null; playerName?: string | null },
  b: { teamSide: 'home' | 'away'; playerSlot?: string | null; playerName?: string | null },
): boolean {
  if (a.teamSide !== b.teamSide) return false
  if (a.playerSlot && b.playerSlot) return a.playerSlot === b.playerSlot
  if (a.playerName && b.playerName) {
    return a.playerName.trim().toLowerCase() === b.playerName.trim().toLowerCase()
  }
  return false
}

function isBeforeOrSame(a: ValidatableEvent, b: ValidatableEvent): boolean {
  const pa = periodRank(a.period)
  const pb = periodRank(b.period)
  if (pa !== pb) return pa < pb
  return clockSec(a) <= clockSec(b)
}

function isStrictlyBefore(a: ValidatableEvent, b: ValidatableEvent): boolean {
  const pa = periodRank(a.period)
  const pb = periodRank(b.period)
  if (pa !== pb) return pa < pb
  return clockSec(a) < clockSec(b)
}

export function sortEventsChronologically<T extends ValidatableEvent>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const pd = periodRank(a.period) - periodRank(b.period)
    if (pd !== 0) return pd
    const td = clockSec(a) - clockSec(b)
    if (td !== 0) return td
    const ra = a.recordedAt || ''
    const rb = b.recordedAt || ''
    if (ra !== rb) return ra.localeCompare(rb)
    return a.eventUuid.localeCompare(b.eventUuid)
  })
}

export function getActiveLedgerEvents<T extends ValidatableEvent>(rows: T[]): T[] {
  const revoked = new Set<string>()
  const amendments = new Map<string, T>()

  for (const r of rows) {
    if (r.revokesEventUuid) revoked.add(r.revokesEventUuid)
    if (r.ledgerStatus === 'revoked') revoked.add(r.eventUuid)
    if (r.supersedesEventUuid) {
      const prev = amendments.get(r.supersedesEventUuid)
      const rt = r.recordedAt || ''
      const pt = prev?.recordedAt || ''
      if (!prev || rt > pt || (rt === pt && r.eventUuid.localeCompare(prev.eventUuid) >= 0)) {
        amendments.set(r.supersedesEventUuid, r)
      }
    }
  }

  return sortEventsChronologically(
    rows
      .filter(
        (r) =>
          !r.revokesEventUuid &&
          !r.supersedesEventUuid &&
          r.eventType !== 'revoke' &&
          !revoked.has(r.eventUuid),
      )
      .map((r) => {
        const am = amendments.get(r.eventUuid)
        if (!am) return r
        return {
          ...r,
          playerSlot: am.playerSlot ?? r.playerSlot,
          playerName: am.playerName ?? r.playerName,
          verificationStatus: am.verificationStatus ?? r.verificationStatus,
        }
      })
      .filter((r) => r.verificationStatus !== 'rejected'),
  )
}

/**
 * Synchronous hard-refuse validator for event ingestion (`POST /api/data-engine/events/sync`).
 * Rejects impossible match states while remaining safe for idempotent retries, revokes,
 * and append-only amendments.
 */
export function validateEventIngestion(
  sportKind: EngineSportKind,
  candidate: ValidatableEvent,
  existingLedger: ValidatableEvent[],
): ValidationResult {
  const errors: ValidationError[] = []
  const push = (code: HardRefuseCode, message: string) => {
    errors.push({ code, message })
  }

  // 1. Clock bounds (always enforced)
  const minute = Number(candidate.minute)
  const second = Number(candidate.second ?? 0)
  if (!Number.isFinite(minute) || minute < 0 || minute > 150) {
    push('CLOCK_BOUNDS', 'Minute must be between 0 and 150.')
  }
  if (!Number.isFinite(second) || second < 0 || second > 59) {
    push('CLOCK_BOUNDS', 'Second must be between 0 and 59.')
  }

  // Skip structural/sequence checks for revokes & amendments (preserve append-only audit trail)
  if (candidate.revokesEventUuid || candidate.eventType === 'revoke' || candidate.supersedesEventUuid) {
    return { ok: errors.length === 0, errors }
  }

  // 2. Dictionary enum integrity (allows deprecated tags so historical/offline retries stay readable)
  const def = getEventDef(sportKind, candidate.eventType)
  if (!def) {
    push('OUT_OF_SCOPE_OUTCOME', `Unknown ${sportKind} eventType "${candidate.eventType}".`)
    return { ok: false, errors }
  }
  if (candidate.outcome != null && candidate.outcome !== '' && def.outcomes && !def.outcomes.includes(candidate.outcome)) {
    push(
      'OUT_OF_SCOPE_OUTCOME',
      `Invalid outcome "${candidate.outcome}" for eventType "${candidate.eventType}".`,
    )
  }
  if (candidate.subType != null && candidate.subType !== '' && def.subTypes && !def.subTypes.includes(candidate.subType)) {
    push(
      'OUT_OF_SCOPE_OUTCOME',
      `Invalid subType "${candidate.subType}" for eventType "${candidate.eventType}".`,
    )
  }

  // Possession-state meta markers don't participate in player/sequence rules
  if (candidate.eventType === 'possession-state') {
    return { ok: errors.length === 0, errors }
  }

  // Idempotent retry by eventUuid — defer to DB duplicate handling
  if (existingLedger.some((r) => r.eventUuid === candidate.eventUuid)) {
    return { ok: errors.length === 0, errors }
  }

  const active = getActiveLedgerEvents(existingLedger)
  const byUuid = new Map<string, ValidatableEvent>(active.map((r) => [r.eventUuid, r]))
  const candPeriod = periodOf(candidate)
  const candSec = clockSec(candidate)
  const candPlayerKey = playerKey(candidate.teamSide, candidate.playerSlot, candidate.playerName)
  const candSecPlayerKey = playerKey(
    candidate.teamSide,
    candidate.secondaryPlayerSlot,
    candidate.secondaryPlayerName,
  )

  // 3. UNKNOWN_LINK
  const linkedEvent = candidate.linkedEventUuid ? byUuid.get(candidate.linkedEventUuid) : null
  if (candidate.linkedEventUuid && !linkedEvent) {
    push('UNKNOWN_LINK', `linkedEventUuid "${candidate.linkedEventUuid}" does not reference an active event.`)
  }

  // 4. DUPLICATE_EVENT (double-tap / hotkey bounce within 1s)
  if (candidate.eventType !== 'sub' && candidate.eventType !== 'red-card') {
    const dup = active.find(
      (r) =>
        r.eventUuid !== candidate.eventUuid &&
        r.teamSide === candidate.teamSide &&
        r.eventType === candidate.eventType &&
        (r.outcome ?? '') === (candidate.outcome ?? '') &&
        periodOf(r) === candPeriod &&
        playerKey(r.teamSide, r.playerSlot, r.playerName) === candPlayerKey &&
        Math.abs(clockSec(r) - candSec) <= 1,
    )
    if (dup) {
      push('DUPLICATE_EVENT', `Duplicate "${candidate.eventType}" within 1 second for the same player.`)
    }
  }

  // 5. PLAYER_SENT_OFF
  // Allow an auto-chained `red-card` (`subType: 'second-yellow'`) linked directly to the `second-yellow`
  const isDismissalChainRed =
    candidate.eventType === 'red-card' &&
    candidate.subType === 'second-yellow' &&
    linkedEvent?.eventType === 'second-yellow'

  if (!isDismissalChainRed && (candPlayerKey || (candidate.eventType === 'sub' && candSecPlayerKey))) {
    const sentOff = active.find((r) => {
      if (r.teamSide !== candidate.teamSide) return false
      if (r.eventType !== 'red-card' && r.eventType !== 'second-yellow') return false
      if (!isBeforeOrSame(r, candidate)) return false
      const rk = playerKey(r.teamSide, r.playerSlot, r.playerName)
      if (!rk) return false
      if (rk === candPlayerKey) return true
      if (candidate.eventType === 'sub' && rk === candSecPlayerKey) return true
      return false
    })
    if (sentOff) {
      push('PLAYER_SENT_OFF', 'Cannot log actions or substitutions involving a player who has been sent off.')
    }
  }

  // 6. PLAYER_SUBBED_OFF (skip for the sub event itself; Rugby allows HIA/blood roll-on re-entry)
  if (candidate.eventType !== 'sub' && candPlayerKey) {
    const subHistory = active
      .filter((r) => r.eventType === 'sub' && r.teamSide === candidate.teamSide && isStrictlyBefore(r, candidate))
    let isOffField = false
    for (const s of subHistory) {
      const outKey = playerKey(s.teamSide, s.secondaryPlayerSlot, s.secondaryPlayerName)
      const inKey = playerKey(s.teamSide, s.playerSlot, s.playerName)
      if (outKey && outKey === candPlayerKey) isOffField = true
      if (sportKind === 'rugby' && inKey && inKey === candPlayerKey) isOffField = false
    }
    if (isOffField) {
      push('PLAYER_SUBBED_OFF', 'Player has already been substituted off before this timestamp.')
    }
  }

  // 7. SELF_ASSIST & TEAM_MISMATCH_ASSIST
  if (candidate.eventType === 'assist' || candidate.eventType === 'rugby-assist') {
    if (candPlayerKey && candSecPlayerKey && candPlayerKey === candSecPlayerKey) {
      push('SELF_ASSIST', 'A player cannot assist themselves.')
    }
    if (linkedEvent && linkedEvent.teamSide !== candidate.teamSide) {
      push('TEAM_MISMATCH_ASSIST', 'Assist must belong to the same team as the linked scoring/break event.')
    }
    if (
      linkedEvent &&
      sameEventPlayer(
        { teamSide: candidate.teamSide, playerSlot: candidate.playerSlot, playerName: candidate.playerName },
        linkedEvent,
      )
    ) {
      push('SELF_ASSIST', 'A player cannot assist their own goal, try, or line break.')
    }
  }

  // 8. Football-specific hard refusals
  if (sportKind === 'football') {
    if (candidate.eventType === 'block') {
      const validThreat =
        (linkedEvent &&
          linkedEvent.teamSide !== candidate.teamSide &&
          FOOTBALL_BLOCK_SOURCES.has(linkedEvent.eventType) &&
          periodOf(linkedEvent) === candPeriod &&
          candSec - clockSec(linkedEvent) >= 0 &&
          candSec - clockSec(linkedEvent) <= 5) ||
        active.some(
          (r) =>
            r.teamSide !== candidate.teamSide &&
            FOOTBALL_BLOCK_SOURCES.has(r.eventType) &&
            periodOf(r) === candPeriod &&
            candSec - clockSec(r) >= 0 &&
            candSec - clockSec(r) <= 5,
        )
      if (!validThreat) {
        push('BLOCK_NO_SHOT', 'Block requires an opponent shot or cross within the preceding 5 seconds.')
      }
    }

    if (candidate.eventType === 'gk-save') {
      const isSaveable = (r: ValidatableEvent) =>
        r.teamSide !== candidate.teamSide &&
        periodOf(r) === candPeriod &&
        candSec - clockSec(r) >= 0 &&
        candSec - clockSec(r) <= 10 &&
        (FOOTBALL_SHOT_TYPES.has(r.eventType) ||
          (r.eventType === 'penalty-missed' && r.outcome === 'saved'))
      const hasShot = (linkedEvent && isSaveable(linkedEvent)) || active.some(isSaveable)
      if (!hasShot) {
        push('GK_SAVE_NO_SHOT', 'GK save requires an opponent shot (or saved penalty) within the preceding 10 seconds.')
      }
      if (candidate.linkedEventUuid) {
        const alreadySaved = active.some(
          (r) => r.eventType === 'gk-save' && r.linkedEventUuid === candidate.linkedEventUuid,
        )
        if (alreadySaved) {
          push('GOAL_DOUBLE_RESOLUTION', 'Shot already has a linked GK save.')
        }
      }
    }

    if (candidate.eventType === 'goal' && candidate.linkedEventUuid) {
      const alreadyScored = active.some(
        (r) => r.eventType === 'goal' && r.linkedEventUuid === candidate.linkedEventUuid,
      )
      if (alreadyScored) {
        push('GOAL_DOUBLE_RESOLUTION', 'Shot already has a linked goal.')
      }
    }

    if (
      (candidate.eventType === 'assist' || candidate.eventType === 'key-pass') &&
      linkedEvent?.eventType === 'own-goal'
    ) {
      push('GOAL_FROM_OWN_GOAL', 'Own goals cannot have an assist or key pass.')
    }

    if (candidate.eventType === 'assist') {
      if (linkedEvent && linkedEvent.eventType !== 'goal') {
        push('ASSIST_ON_NON_GOAL', 'Football assist must be linked to a goal event.')
      } else if (!candidate.linkedEventUuid) {
        const nearGoal = active.some(
          (r) =>
            r.eventType === 'goal' &&
            r.teamSide === candidate.teamSide &&
            periodOf(r) === candPeriod &&
            Math.abs(candSec - clockSec(r)) <= 5,
        )
        if (!nearGoal) {
          push('ASSIST_ON_NON_GOAL', 'Football assist requires a linked or concurrent same-team goal.')
        }
      }
    }

    if (candidate.eventType === 'second-yellow' && candPlayerKey) {
      const priorYellows = active.filter(
        (r) =>
          r.teamSide === candidate.teamSide &&
          r.eventType === 'yellow-card' &&
          isBeforeOrSame(r, candidate) &&
          playerKey(r.teamSide, r.playerSlot, r.playerName) === candPlayerKey,
      ).length
      if (priorYellows === 0) {
        push('SECOND_YELLOW_NO_FIRST', 'Cannot log a second yellow card without a prior yellow card.')
      }
    }

    if (candidate.eventType === 'yellow-card' && candPlayerKey) {
      const priorYellows = active.filter(
        (r) =>
          r.teamSide === candidate.teamSide &&
          r.eventType === 'yellow-card' &&
          isBeforeOrSame(r, candidate) &&
          playerKey(r.teamSide, r.playerSlot, r.playerName) === candPlayerKey,
      ).length
      if (priorYellows >= 1) {
        push('DOUBLE_YELLOW', 'Player already has a yellow card; log "second-yellow" instead.')
      }
    }
  }

  // 9. Rugby-specific hard refusals
  if (sportKind === 'rugby') {
    if (candidate.eventType === 'conversion') {
      if (linkedEvent && linkedEvent.eventType === 'try') {
        const alreadyConverted = active.some(
          (r) => r.eventType === 'conversion' && r.linkedEventUuid === linkedEvent.eventUuid,
        )
        if (alreadyConverted) {
          push('DOUBLE_CONVERSION', 'This try already has a conversion recorded.')
        }
        if (linkedEvent.subType === 'penalty-try') {
          push('CONVERSION_NO_TRY', 'A penalty try awards 7 points automatically and has no conversion kick.')
        }
      } else {
        const unconvertedTry = active.find((r) => {
          if (r.eventType !== 'try' || r.teamSide !== candidate.teamSide) return false
          if (r.subType === 'penalty-try') return false
          if (periodOf(r) !== candPeriod) return false
          const delta = candSec - clockSec(r)
          if (delta < 0 || delta > 180) return false
          const used = active.some(
            (c) =>
              c.eventType === 'conversion' &&
              c.teamSide === candidate.teamSide &&
              (c.linkedEventUuid === r.eventUuid ||
                (!c.linkedEventUuid &&
                  periodOf(c) === periodOf(r) &&
                  clockSec(c) >= clockSec(r) &&
                  clockSec(c) - clockSec(r) <= 180)),
          )
          return !used
        })
        if (!unconvertedTry) {
          push('CONVERSION_NO_TRY', 'Conversion requires an unconverted same-team try within the preceding 180 seconds.')
        }
      }
    }

    if (candidate.eventType === 'rugby-assist') {
      if (candidate.subType === 'try-assist') {
        const ok =
          linkedEvent?.eventType === 'try' ||
          (!candidate.linkedEventUuid &&
            active.some(
              (r) =>
                r.eventType === 'try' &&
                r.teamSide === candidate.teamSide &&
                periodOf(r) === candPeriod &&
                Math.abs(candSec - clockSec(r)) <= 10,
            ))
        if (!ok) push('RUGBY_ASSIST_NO_PARENT', 'Try assist requires a linked or concurrent same-team try.')
      } else if (candidate.subType === 'line-break-assist') {
        const ok =
          linkedEvent?.eventType === 'line-break' ||
          (!candidate.linkedEventUuid &&
            active.some(
              (r) =>
                r.eventType === 'line-break' &&
                r.teamSide === candidate.teamSide &&
                periodOf(r) === candPeriod &&
                Math.abs(candSec - clockSec(r)) <= 10,
            ))
        if (!ok) {
          push('RUGBY_ASSIST_NO_PARENT', 'Line-break assist requires a linked or concurrent same-team line break.')
        }
      }
    }
  }

  return { ok: errors.length === 0, errors }
}

/**
 * Asynchronous / Film Room Pass-2 Soft QA Audit.
 * Surfaces non-blocking amber review flags without slowing down live tagging.
 */
export function runMatchQaAudit(
  sportKind: EngineSportKind,
  ledger: ValidatableEvent[],
  rosters?: { home?: ValidationRosterSlot[]; away?: ValidationRosterSlot[] },
): QaWarning[] {
  const warnings: QaWarning[] = []
  const active = getActiveLedgerEvents(ledger)
  const add = (w: Omit<QaWarning, 'severity'>) => warnings.push({ ...w, severity: 'warning' })

  const gkSlots = new Set<string>()
  for (const side of ['home', 'away'] as const) {
    const list = rosters?.[side] ?? []
    for (const p of list) {
      if (String(p.position ?? '').toUpperCase() === 'GK') {
        gkSlots.add(`${side}:${p.slotId}`)
      }
    }
  }

  const byPeriodRecorded = new Map<string, number>()
  const recordedSorted = [...ledger]
    .filter((r) => !r.revokesEventUuid && !r.supersedesEventUuid && r.eventType !== 'revoke' && r.recordedAt)
    .sort((a, b) => (a.recordedAt || '').localeCompare(b.recordedAt || ''))

  // 6. Out-of-order timestamps (checked in recording order within same period)
  for (const r of recordedSorted) {
    if (r.eventType === 'possession-state') continue
    const p = periodOf(r)
    const t = clockSec(r)
    const last = byPeriodRecorded.get(p)
    if (last !== undefined && t < last) {
      add({
        code: 'OUT_OF_ORDER_TIMESTAMP',
        message: `${r.eventType} at ${p} ${r.minute}'${String(r.second ?? 0).padStart(2, '0')} was recorded after a later clock time.`,
        eventUuid: r.eventUuid,
        minute: r.minute,
        period: p,
      })
    }
    byPeriodRecorded.set(p, Math.max(last ?? t, t))
  }

  const linkedByType = (eventType: string) =>
    new Set(active.filter((r) => r.eventType === eventType && r.linkedEventUuid).map((r) => r.linkedEventUuid!))

  const savedShotUuids = linkedByType('gk-save')
  const goalShotUuids = linkedByType('goal')
  const blockShotUuids = linkedByType('block')

  let lastScoreEv: ValidatableEvent | null = null
  let lastPossTeam: 'home' | 'away' | null = null
  const yellowStartByPlayer = new Map<string, ValidatableEvent[]>()
  const activeCount: Record<'home' | 'away', number> = {
    home: (rosters?.home ?? []).filter((p) => p.isStarter !== false).length || (sportKind === 'rugby' ? 15 : 11),
    away: (rosters?.away ?? []).filter((p) => p.isStarter !== false).length || (sportKind === 'rugby' ? 15 : 11),
  }
  const activeLimit = sportKind === 'rugby' ? 15 : 11
  let gkSubOrRed: Record<'home' | 'away', boolean> = { home: false, away: false }

  for (let i = 0; i < active.length; i++) {
    const r = active[i]
    const p = periodOf(r)
    const pk = playerKey(r.teamSide, r.playerSlot, r.playerName)

    if (r.eventType === 'yellow-card' && sportKind === 'rugby' && pk) {
      const list = yellowStartByPlayer.get(pk) ?? []
      list.push(r)
      yellowStartByPlayer.set(pk, list)
    }

    // Track GK red card or sub for outfield GK check
    if (sportKind === 'football' && r.eventType === 'red-card' && r.playerSlot && gkSlots.has(`${r.teamSide}:${r.playerSlot}`)) {
      gkSubOrRed = { ...gkSubOrRed, [r.teamSide]: true }
    }
    if (sportKind === 'football' && r.eventType === 'sub' && r.secondaryPlayerSlot && gkSlots.has(`${r.teamSide}:${r.secondaryPlayerSlot}`)) {
      gkSubOrRed = { ...gkSubOrRed, [r.teamSide]: true }
    }

    // 1. Unassigned key event
    if (KEY_EVENTS_REQUIRE_PLAYER.has(r.eventType) && !r.playerName && !r.playerSlot) {
      add({
        code: 'UNASSIGNED_KEY_EVENT',
        message: `${r.eventType} at ${p} ${r.minute}' has no player assigned.`,
        eventUuid: r.eventUuid,
        minute: r.minute,
        period: p,
      })
    }

    // 2. Outfield GK action (soft warning — emergency reshuffles happen)
    if (
      sportKind === 'football' &&
      r.eventType.startsWith('gk-') &&
      r.playerSlot &&
      gkSlots.size > 0 &&
      !gkSlots.has(`${r.teamSide}:${r.playerSlot}`) &&
      !gkSubOrRed[r.teamSide]
    ) {
      add({
        code: 'OUTFIELD_GK_ACTION',
        message: `${r.eventType} at ${p} ${r.minute}' assigned to non-GK ${r.playerName || r.playerSlot}.`,
        eventUuid: r.eventUuid,
        minute: r.minute,
        period: p,
      })
    }

    // 3. Rugby sin-bin activity (with 60s grassroots clock-drift grace buffer)
    if (sportKind === 'rugby' && pk && r.eventType !== 'yellow-card' && r.eventType !== 'red-card' && r.eventType !== 'sub') {
      const yellows = yellowStartByPlayer.get(pk) ?? []
      const insideBin = yellows.some(
        (y) => periodOf(y) === p && clockSec(r) - clockSec(y) > 0 && clockSec(r) - clockSec(y) <= RUGBY_SIN_BIN_FLAG_SEC,
      )
      if (insideBin) {
        add({
          code: 'SIN_BIN_ACTIVITY',
          message: `${r.playerName || r.playerSlot} tagged in ${r.eventType} at ${p} ${r.minute}' during 10-min sin-bin window.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
    }

    // 4. Same-team consecutive turnover within 2s
    if ((r.eventType === 'ball-recovery' || r.eventType === 'interception') && lastPossTeam === r.teamSide) {
      const prev = active[i - 1]
      if (prev && periodOf(prev) === p && prev.teamSide === r.teamSide && clockSec(r) - clockSec(prev) <= 2) {
        add({
          code: 'SAME_TEAM_TURNOVER',
          message: `${r.eventType} at ${p} ${r.minute}' logged within 2s while ${r.teamSide} already held possession.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
    }
    if (r.eventType !== 'possession-state' && r.eventType !== 'sub' && r.eventType !== 'yellow-card' && r.eventType !== 'red-card') {
      lastPossTeam = r.teamSide
    }

    // 5. Missing pitch coordinates on key attacking events
    if (COORD_REQUIRED_EVENTS.has(r.eventType) && (r.pitchX == null || r.pitchY == null)) {
      add({
        code: 'MISSING_PITCH_COORDS',
        message: `${r.eventType} at ${p} ${r.minute}' is missing pitch X/Y coordinates.`,
        eventUuid: r.eventUuid,
        minute: r.minute,
        period: p,
      })
    }

    // 7. Rapid opposing scores (< 15s apart in same period)
    if (r.eventType === 'goal' || r.eventType === 'try') {
      if (lastScoreEv && periodOf(lastScoreEv) === p && clockSec(r) - clockSec(lastScoreEv) < 15) {
        add({
          code: 'RAPID_OPPOSING_SCORES',
          message: `Two ${r.eventType} events logged less than 15s apart around ${p} ${r.minute}'.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
      lastScoreEv = r
    }

    // 8 & 9. Shot/Save mismatch & Dangling Shot on Target
    if (sportKind === 'football' && FOOTBALL_SHOT_TYPES.has(r.eventType)) {
      if (r.outcome === 'off-target' && savedShotUuids.has(r.eventUuid)) {
        add({
          code: 'SHOT_SAVE_MISMATCH',
          message: `Off-target shot at ${p} ${r.minute}' is linked to a GK save.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
      if (
        r.outcome === 'on-target' &&
        !savedShotUuids.has(r.eventUuid) &&
        !goalShotUuids.has(r.eventUuid) &&
        !blockShotUuids.has(r.eventUuid)
      ) {
        const hasNearbyResolution = active.some(
          (cand) =>
            periodOf(cand) === p &&
            clockSec(cand) >= clockSec(r) &&
            clockSec(cand) - clockSec(r) <= 10 &&
            ((cand.teamSide !== r.teamSide && (cand.eventType === 'gk-save' || cand.eventType === 'block')) ||
              (cand.teamSide === r.teamSide && cand.eventType === 'goal')),
        )
        if (!hasNearbyResolution) {
          add({
            code: 'DANGLING_SHOT_ON_TARGET',
            message: `Shot on target at ${p} ${r.minute}' has no matching save, goal, or block.`,
            eventUuid: r.eventUuid,
            minute: r.minute,
            period: p,
          })
        }
      }
    }

    // Practical Rugby lineout context warning (instead of blocking live throw tagging)
    if (sportKind === 'rugby' && (r.eventType === 'lineout-throw' || r.eventType === 'lineout-jumper')) {
      const hasLineoutContext =
        Boolean(r.linkedEventUuid) ||
        active.some(
          (cand) =>
            cand.eventType === 'lineout' &&
            periodOf(cand) === p &&
            Math.abs(clockSec(cand) - clockSec(r)) <= 15,
        )
      if (!hasLineoutContext) {
        add({
          code: 'LINEOUT_NO_CONTEXT',
          message: `${r.eventType} at ${p} ${r.minute}' has no parent lineout event nearby.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
    }

    // 12. Active player count sanity check
    if (r.eventType === 'red-card' || r.eventType === 'second-yellow') {
      activeCount[r.teamSide] = Math.max(0, activeCount[r.teamSide] - 1)
    } else if (r.eventType === 'sub' && !r.secondaryPlayerSlot && !r.secondaryPlayerName) {
      activeCount[r.teamSide] += 1
      if (activeCount[r.teamSide] > activeLimit) {
        add({
          code: 'ACTIVE_PLAYER_COUNT',
          message: `${r.teamSide} has more than ${activeLimit} active players after unlinked sub at ${p} ${r.minute}'.`,
          eventUuid: r.eventUuid,
          minute: r.minute,
          period: p,
        })
      }
    }
  }

  // 10. Rugby penalty-try mismatch
  if (sportKind === 'rugby') {
    const penTryConceded = active.filter(
      (r) => r.eventType === 'penalty-conceded' && r.outcome === 'penalty-try',
    )
    const penTries = active.filter(
      (r) => r.eventType === 'try' && r.subType === 'penalty-try',
    )
    if (penTryConceded.length !== penTries.length) {
      add({
        code: 'PENALTY_TRY_MISMATCH',
        message: `${penTryConceded.length} penalty-try infringement(s) vs ${penTries.length} penalty-try score(s).`,
      })
    }

    // 11. Lineout reconciliation mismatch
    const lineoutsResolved = active.filter(
      (r) => r.eventType === 'lineout' && ['won', 'lost', 'steal'].includes(r.outcome || ''),
    ).length
    const lineoutThrows = active.filter((r) => r.eventType === 'lineout-throw').length
    if (lineoutsResolved > 0 && lineoutThrows > 0 && lineoutsResolved !== lineoutThrows) {
      add({
        code: 'LINEOUT_RECONCILIATION_MISMATCH',
        message: `${lineoutsResolved} lineout outcome(s) do not match ${lineoutThrows} lineout-throw event(s).`,
      })
    }
  }

  return warnings
}
