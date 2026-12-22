import {
  ASSIST_TYPES,
  EVENTS_FOR_SPORT,
  LEGACY_EVENT_TYPES,
  sportKind,
} from '../matchLists'
import {
  MAX_EVENT_MINUTE,
  MIN_EVENT_MINUTE,
  isValidEventMinute,
} from './constants'
import { normalizePlayerName } from './normalizer'

export type ImportedEventType =
  | 'goal'
  | 'own-goal'
  | 'penalty'
  | 'penalty-missed'
  | 'try'
  | 'conversion'
  | 'conversion-missed'
  | 'drop-goal'
  | 'drop-goal-missed'
  | 'field-goal'
  | 'three-pointer'
  | 'free-throw'
  | 'assist'
  | 'yellow'
  | 'second-yellow'
  | 'red'
  | 'sub'

export interface RawImportedEvent {
  side: 'home' | 'away'
  minute?: number | null
  type: ImportedEventType
  player: string
  playerOff?: string
  assist?: string
}

export interface PreviewEventRow {
  type: string
  teamSide: 'home' | 'away'
  teamRef: string | number
  minute: number | null
  player: string
  playerRef: string | number | null
  assist: string
  assistRef: string | number | null
  playerOff: string
  offRef: string | number | null
  isDuplicate: boolean
  errors: string[]
  warnings: string[]
}

const ASSIST_ELIGIBLE_TYPES = new Set<string>(ASSIST_TYPES)

export function allowedEventTypesForSport(sportSlug: string): string[] {
  const kind = sportKind(String(sportSlug ?? ''))
  return [...EVENTS_FOR_SPORT[kind]]
}

export function selectableEventTypesForSport(sportSlug: string): ImportedEventType[] {
  const allowed = allowedEventTypesForSport(sportSlug)
  return allowed.filter((t) => !LEGACY_EVENT_TYPES.includes(t)) as ImportedEventType[]
}

export function isNoiseEventLine(line: string): boolean {
  const s = line.trim()
  if (!s) return true
  if (
    /^(first half|second half|kick-?off|half-?time|full-?time|details|stats|line\s*ups?|table|match\s*info|preview|ft|ht)$/i.test(
      s,
    )
  ) {
    return true
  }
  if (/^\d+\s*[-\u2013\u2014]\s*\d+$/.test(s)) return true
  return false
}

export function extractEventMinute(raw: string): number | null {
  const stoppage = raw.match(/\b(\d{1,3})\s*\+\s*(\d{1,2})\s*['\u2019]/)
  if (stoppage) {
    const val = Number(stoppage[1]) + Number(stoppage[2])
    return val >= MIN_EVENT_MINUTE && val <= MAX_EVENT_MINUTE ? val : null
  }
  const marked = raw.match(/\b(\d{1,3})\s*['\u2019]/)
  if (marked) {
    const val = Number(marked[1])
    return val >= MIN_EVENT_MINUTE && val <= MAX_EVENT_MINUTE ? val : null
  }
  const m = raw.match(/\b(\d{1,3})\s*(?:min|m)\b/i)
  if (!m) return null
  const val = Number(m[1])
  return val >= MIN_EVENT_MINUTE && val <= MAX_EVENT_MINUTE ? val : null
}

export function cleanEventPlayerName(raw: string): string {
  return raw
    .replace(
      /\b(goal|own-goal|og|penalty-missed|penalty|pen|conversion-missed|conversion|drop-goal-missed|drop-goal|try|assist|ast|yellow|second-yellow|red|sub|for|on|in|home|away)\b/gi,
      ' ',
    )
    .replace(/\b\d{1,3}(?:\+\d{1,2})?\s*(?:['\u2019]|(?:min|m)\b|\b)/gi, ' ')
    .replace(/\b(?:wm|ml|ll|wl|4a)\b/gi, ' ')
    .replace(/[\u00b0()[\]{}\u2022|<>\u2192\u2191\u2193\u00a7\u00ab\u00bb~+*#".,:;]/g, ' ')
    .replace(/(^|\s)['\u2018\u2019]+|['\u2018\u2019]+(?=\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectExplicitEventType(raw: string): ImportedEventType | null {
  if (/\b(own-goal|own goal|\bog\b)\b/i.test(raw)) return 'own-goal'
  if (/\b(penalty-missed|pen(?:alty)?\s+miss(?:ed)?|missed\s+pen(?:alty)?)\b/i.test(raw))
    return 'penalty-missed'
  if (/\b(penalty|\bpen\b)\b/i.test(raw)) return 'penalty'
  if (/\b(conversion-missed|missed\s+conversion)\b/i.test(raw)) return 'conversion-missed'
  if (/\bconversion\b/i.test(raw)) return 'conversion'
  if (/\b(drop-goal-missed|missed\s+drop[- ]?goal)\b/i.test(raw)) return 'drop-goal-missed'
  if (/\bdrop[- ]?goal\b/i.test(raw)) return 'drop-goal'
  if (/\bthree[- ]?pointer\b/i.test(raw)) return 'three-pointer'
  if (/\bfield[- ]?goal\b/i.test(raw)) return 'field-goal'
  if (/\bfree[- ]?throw\b/i.test(raw)) return 'free-throw'
  if (/\btry\b/i.test(raw)) return 'try'
  if (/\b(assist|\bast\b)\b/i.test(raw)) return 'assist'
  if (/\b(second-yellow|second\s+yellow|2nd\s+yellow)\b/i.test(raw)) return 'second-yellow'
  if (/\bred\b/i.test(raw)) return 'red'
  if (/\byellow\b/i.test(raw)) return 'yellow'
  if (/\bsub\b/i.test(raw) || /[\u2193\u2191\u2192]|->/.test(raw)) return 'sub'
  if (/\bgoal\b/i.test(raw)) return 'goal'
  return null
}

export function parseRawEventsText(text: string): RawImportedEvent[] {
  const trimmed = String(text ?? '').trim()
  if (!trimmed) return []
  if (trimmed.startsWith('[')) {
    const arr = JSON.parse(trimmed)
    return Array.isArray(arr) ? (arr as RawImportedEvent[]) : []
  }

  type Candidate = {
    side: 'home' | 'away'
    minute: number | null
    explicitType: ImportedEventType | null
    player: string
    playerOff?: string
    isIncomingArrow: boolean
    isOutgoingArrow: boolean
  }

  const candidates: Candidate[] = []
  let activeSide: 'home' | 'away' = 'home'
  let carryMinute: number | null = null

  for (const rawLine of trimmed.split(/\r?\n/)) {
    let line = rawLine.trim()
    if (!line) continue

    let lineSide: 'home' | 'away' | null = null
    const bracketSide = line.match(/^\[(home|away)\]\s*(.*)$/i)
    if (bracketSide) {
      lineSide = bracketSide[1].toLowerCase() as 'home' | 'away'
      activeSide = lineSide
      line = bracketSide[2].trim()
    }

    if (isNoiseEventLine(line)) continue

    if (/^home$/i.test(line)) {
      activeSide = 'home'
      continue
    }
    if (/^away$/i.test(line)) {
      activeSide = 'away'
      continue
    }

    const sideMatch = line.match(/^(home|away)\b\s*(.*)$/i)
    const side: 'home' | 'away' = sideMatch
      ? (sideMatch[1].toLowerCase() as 'home' | 'away')
      : (lineSide ?? activeSide)
    const body = sideMatch ? sideMatch[2].trim() : line

    const explicitMin = extractEventMinute(body)
    if (explicitMin !== null) {
      carryMinute = explicitMin
    }
    const minute = explicitMin ?? carryMinute

    const explicitType = detectExplicitEventType(body)
    const isOutgoingArrow = /\u2193/.test(body)
    const isIncomingArrow = /\u2191/.test(body) || /^(?:for|on|in)\b/i.test(body)

    const arrowSep = body.includes('->') ? '->' : body.includes('\u2192') ? '\u2192' : null
    if (arrowSep) {
      const parts = body.split(arrowSep)
      if (parts.length >= 2) {
        const pOff = cleanEventPlayerName(parts[0])
        const pOn = cleanEventPlayerName(parts.slice(1).join(' '))
        if (pOff && pOn) {
          candidates.push({
            side,
            minute,
            explicitType: 'sub',
            player: pOn,
            playerOff: pOff,
            isIncomingArrow: false,
            isOutgoingArrow: false,
          })
          continue
        }
      }
    }

    const player = cleanEventPlayerName(body)
    if (!player || player.length < 2) continue

    candidates.push({
      side,
      minute,
      explicitType,
      player,
      isIncomingArrow,
      isOutgoingArrow,
    })
  }

  const out: RawImportedEvent[] = []
  for (const targetSide of ['home', 'away'] as const) {
    const sideList = candidates.filter((c) => c.side === targetSide)
    let idx = 0
    while (idx < sideList.length) {
      const cur = sideList[idx]
      const next = sideList[idx + 1]

      const minutesClose =
        Boolean(next) &&
        cur.minute !== null &&
        next.minute !== null &&
        Math.abs(cur.minute - next.minute) <= 1

      // Require explicit directional cues (arrow or "for/on/in") before pairing
      // two lines into a substitution — never pair random consecutive rows.
      const hasSubCue =
        Boolean(next) &&
        ((cur.isOutgoingArrow && next.isIncomingArrow) ||
          (cur.isIncomingArrow && next.isOutgoingArrow) ||
          (cur.isOutgoingArrow && !next.isOutgoingArrow) ||
          (!cur.isIncomingArrow && next.isIncomingArrow))

      const curSubCandidate =
        !cur.playerOff && (!cur.explicitType || cur.explicitType === 'sub')
      const nextSubCandidate =
        Boolean(next) &&
        !next.playerOff &&
        (!next.explicitType || next.explicitType === 'sub')

      const canPairSub =
        curSubCandidate && nextSubCandidate && minutesClose && hasSubCue

      if (canPairSub && next) {
        const off = cur.isIncomingArrow && next.isOutgoingArrow ? next.player : cur.player
        const on = cur.isIncomingArrow && next.isOutgoingArrow ? cur.player : next.player
        out.push({
          side: targetSide,
          minute: cur.minute ?? next.minute,
          type: 'sub',
          player: on,
          playerOff: off,
        })
        idx += 2
        continue
      }

      out.push({
        side: targetSide,
        minute: cur.minute,
        type: cur.explicitType ?? 'yellow',
        player: cur.player,
        playerOff: cur.playerOff,
      })
      idx += 1
    }
  }

  return out.sort((a, b) => {
    const ma = typeof a.minute === 'number' ? a.minute : Number.MAX_SAFE_INTEGER
    const mb = typeof b.minute === 'number' ? b.minute : Number.MAX_SAFE_INTEGER
    return ma - mb
  })
}

export function pairAssistsWithGoals(rawEvents: RawImportedEvent[]): RawImportedEvent[] {
  const nonAssists: RawImportedEvent[] = []
  const assists: RawImportedEvent[] = []

  for (const ev of rawEvents) {
    if (ev.type === 'assist') assists.push({ ...ev })
    else nonAssists.push({ ...ev })
  }

  for (const a of assists) {
    const aMin = typeof a.minute === 'number' ? a.minute : null
    let bestIdx = -1
    let bestDiff = Number.POSITIVE_INFINITY

    nonAssists.forEach((g, idx) => {
      if (g.side !== a.side) return
      if (!ASSIST_ELIGIBLE_TYPES.has(g.type)) return
      if (g.assist?.trim()) return

      const gMin = typeof g.minute === 'number' ? g.minute : null
      if (aMin !== null && gMin !== null) {
        const diff = Math.abs(aMin - gMin)
        if (diff <= 5 && diff < bestDiff) {
          bestDiff = diff
          bestIdx = idx
        }
      } else if (bestIdx === -1) {
        bestIdx = idx
      }
    })

    if (bestIdx !== -1) {
      nonAssists[bestIdx].assist = a.player.trim()
    } else {
      // Keep unmatched assist visible so operators never silently lose an extracted line
      nonAssists.push({ ...a })
    }
  }

  return nonAssists
}

const actorKeyOf = (ev: {
  playerRef?: string | number | null
  player?: string | null
}): string => {
  if (ev.playerRef != null && String(ev.playerRef) !== '') {
    return `ref:${String(ev.playerRef)}`
  }
  return `txt:${normalizePlayerName(ev.player ?? '')}`
}

const idStr = (v: unknown): string => {
  if (v && typeof v === 'object') {
    const o = v as { id?: unknown; value?: unknown }
    return String(o.id ?? o.value ?? '')
  }
  return v == null ? '' : String(v)
}

export function isDuplicateMatchEvent(
  candidate: {
    type: string
    minute: number | null
    teamRef?: string | number | null
    playerRef?: string | number | null
    player?: string | null
  },
  existing: Array<{
    type?: unknown
    minute?: unknown
    teamRef?: unknown
    playerRef?: unknown
    player?: unknown
  }>,
): boolean {
  const cActor = actorKeyOf(candidate)
  const cTeam = candidate.teamRef != null ? String(candidate.teamRef) : ''
  return existing.some((ce) => {
    const eType = String(ce.type ?? '')
    const eMin = ce.minute == null ? null : Number(ce.minute)
    const eTeam = idStr(ce.teamRef)
    const eActor = actorKeyOf({
      playerRef: idStr(ce.playerRef) || null,
      player: typeof ce.player === 'string' ? ce.player : null,
    })
    return (
      eType === candidate.type &&
      eMin === candidate.minute &&
      (!cTeam || !eTeam || eTeam === cTeam) &&
      eActor === cActor
    )
  })
}

export function validateEventBatch(params: {
  rows: Array<{
    type: string
    teamSide: 'home' | 'away'
    teamRef: string | number
    minute: number | null
    player: string
    playerRef: string | number | null
    assist: string
    assistRef: string | number | null
    playerOff: string
    offRef: string | number | null
    isDuplicate?: boolean
  }>
  sportSlug: string
  existingEvents?: Array<{
    type?: unknown
    minute?: unknown
    teamRef?: unknown
    playerRef?: unknown
    player?: unknown
  }>
}): {
  rows: PreviewEventRow[]
  blockingErrors: string[]
  warnings: string[]
} {
  const { rows, sportSlug, existingEvents = [] } = params
  const allowed = new Set<string>([
    ...allowedEventTypesForSport(sportSlug),
    ...LEGACY_EVENT_TYPES,
  ])

  const existingMapped = existingEvents.map((e) => ({
    type: String(e.type ?? ''),
    teamRef: idStr(e.teamRef),
    minute: e.minute == null ? null : Number(e.minute),
    playerRef: idStr(e.playerRef) || null,
    player: typeof e.player === 'string' ? e.player : '',
  }))

  // Combined discipline context: existing saved match events + incoming non-duplicate rows
  const combinedDiscipline = [
    ...existingMapped,
    ...rows
      .filter((r) => !isDuplicateMatchEvent(r, existingMapped))
      .map((r) => ({
        type: r.type,
        teamRef: String(r.teamRef),
        minute: r.minute,
        playerRef: r.playerRef != null ? String(r.playerRef) : null,
        player: r.player,
      })),
  ]

  const blockingErrors: string[] = []
  const warnings: string[] = []
  const seenSecondYellow = new Set<string>()
  const seenIncomingKey = new Set<string>()

  const validatedRows: PreviewEventRow[] = rows.map((r, idx) => {
    const rowErrors: string[] = []
    const rowWarnings: string[] = []
    const label = `Event #${idx + 1} (${r.type}${r.minute != null ? ` ${r.minute}'` : ''})`

    if (!r.player.trim() && !r.playerRef) {
      rowErrors.push(`${label}: player name is required.`)
    }

    if (!allowed.has(r.type)) {
      rowErrors.push(
        `${label}: "${r.type}" is not allowed for ${sportSlug || 'this sport'}.`,
      )
    }

    if (r.type === 'assist') {
      rowWarnings.push(
        `${label}: standalone assist could not be paired with a nearby scoring event.`,
      )
    }

    if (r.minute !== null && !isValidEventMinute(r.minute)) {
      rowErrors.push(
        `${label}: minute must be a whole number between ${MIN_EVENT_MINUTE} and ${MAX_EVENT_MINUTE}.`,
      )
    }

    if (r.type === 'sub') {
      if (!r.playerOff.trim() && !r.offRef) {
        rowErrors.push(`${label}: substitution requires the player coming OFF.`)
      } else if (
        (r.playerRef && r.offRef && String(r.playerRef) === String(r.offRef)) ||
        (!r.playerRef &&
          !r.offRef &&
          normalizePlayerName(r.player) === normalizePlayerName(r.playerOff))
      ) {
        rowErrors.push(`${label}: player coming OFF cannot be the same as player coming ON.`)
      }
      if (r.minute === null) {
        rowErrors.push(`${label}: substitution requires a minute.`)
      }
    }

    if (r.assist.trim() || r.assistRef) {
      if (!ASSIST_ELIGIBLE_TYPES.has(r.type)) {
        rowErrors.push(
          `${label}: assist can only be attached to ${ASSIST_TYPES.join(', ')}.`,
        )
      } else if (
        (r.playerRef && r.assistRef && String(r.playerRef) === String(r.assistRef)) ||
        (!r.playerRef &&
          !r.assistRef &&
          normalizePlayerName(r.player) === normalizePlayerName(r.assist))
      ) {
        rowErrors.push(`${label}: scorer cannot assist their own score.`)
      }
    }

    if (!r.playerRef && r.player.trim()) {
      rowWarnings.push(`${label}: "${r.player}" was not matched to a squad player.`)
    }
    if (r.assist.trim() && !r.assistRef) {
      rowWarnings.push(`${label}: assist "${r.assist}" was not matched to a squad player.`)
    }
    if (r.type === 'sub' && r.playerOff.trim() && !r.offRef) {
      rowWarnings.push(`${label}: player off "${r.playerOff}" was not matched to a squad player.`)
    }

    const key = `${String(r.teamRef)}|${actorKeyOf(r)}`
    if (r.type === 'second-yellow') {
      const priorYellows = combinedDiscipline.filter(
        (d) =>
          d.type === 'yellow' &&
          `${d.teamRef}|${actorKeyOf(d)}` === key,
      )
      const hasRed = combinedDiscipline.some(
        (d) =>
          d.type === 'red' &&
          `${d.teamRef}|${actorKeyOf(d)}` === key,
      )
      if (priorYellows.length === 0) {
        rowErrors.push(
          `${label}: "${r.player}" has no prior yellow card in this match.`,
        )
      } else if (
        typeof r.minute === 'number' &&
        priorYellows.every((y) => typeof y.minute === 'number' && y.minute > r.minute!)
      ) {
        rowErrors.push(
          `${label}: "${r.player}" yellow card (${priorYellows[0].minute}') is later than second yellow (${r.minute}').`,
        )
      }
      if (hasRed) {
        rowErrors.push(
          `${label}: "${r.player}" already has a red card in this match.`,
        )
      }
      if (seenSecondYellow.has(key)) {
        rowErrors.push(
          `${label}: "${r.player}" cannot receive two second yellows in one match.`,
        )
      }
      seenSecondYellow.add(key)
    }

    const dupExisting = isDuplicateMatchEvent(r, existingMapped)
    const incomingSig = `${r.type}|${String(r.teamRef)}|${r.minute ?? 'x'}|${actorKeyOf(r)}`
    const dupIncoming = seenIncomingKey.has(incomingSig)
    seenIncomingKey.add(incomingSig)

    const isDuplicate = dupExisting || dupIncoming
    if (dupExisting) {
      rowWarnings.push(`${label}: already exists on this match (will be skipped on save).`)
    } else if (dupIncoming) {
      rowWarnings.push(`${label}: duplicate row in this import batch (will be skipped on save).`)
    }

    blockingErrors.push(...rowErrors)
    warnings.push(...rowWarnings)

    return {
      ...r,
      isDuplicate,
      errors: rowErrors,
      warnings: rowWarnings,
    }
  })

  return {
    rows: validatedRows,
    blockingErrors: Array.from(new Set(blockingErrors)),
    warnings: Array.from(new Set(warnings)),
  }
}
