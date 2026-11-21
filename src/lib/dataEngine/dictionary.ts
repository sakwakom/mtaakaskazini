export type EngineSportKind = 'football' | 'rugby'

export interface EventDef {
  eventType: string
  label: string
  category: string
  sport: EngineSportKind
  outcomes?: string[]
  subTypes?: string[]
  /** Triggers dual-entry prompt for the opposing agent when outcome matches. */
  pendingOnOutcome?: string
  /** Events that can resolve an opponent's pending_outcome event. */
  resolvesOpponent?: boolean
  supportsAssist?: boolean
  supportsSecondaryPlayer?: boolean
}

export const FOOTBALL_EVENTS: EventDef[] = [
  {
    eventType: 'goal',
    label: 'Goal',
    category: 'goal',
    sport: 'football',
    subTypes: ['open-play', 'corner', 'freekick', 'throw-in', 'penalty'],
    outcomes: ['scored'],
    supportsAssist: true,
    resolvesOpponent: true,
  },
  {
    eventType: 'own-goal',
    label: 'Own Goal',
    category: 'goal',
    sport: 'football',
    outcomes: ['scored'],
  },
  {
    eventType: 'penalty-missed',
    label: 'Penalty Missed',
    category: 'goal',
    sport: 'football',
    outcomes: ['missed', 'saved'],
  },
  {
    eventType: 'shot-in-box',
    label: 'Shot (In Box)',
    category: 'shot',
    sport: 'football',
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
  },
  {
    eventType: 'shot-out-box',
    label: 'Shot (Out Box)',
    category: 'shot',
    sport: 'football',
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
  },
  {
    eventType: 'cross-left',
    label: 'Cross Left',
    category: 'cross',
    sport: 'football',
    outcomes: ['complete', 'incomplete', 'blocked'],
  },
  {
    eventType: 'cross-right',
    label: 'Cross Right',
    category: 'cross',
    sport: 'football',
    outcomes: ['complete', 'incomplete', 'blocked'],
  },
  {
    eventType: 'gk-save',
    label: 'GK Save',
    category: 'gk',
    sport: 'football',
    outcomes: ['saved', 'conceded'],
    resolvesOpponent: true,
  },
  {
    eventType: 'gk-claim',
    label: 'GK Claim',
    category: 'gk',
    sport: 'football',
    outcomes: ['catch', 'punch', 'miss', 'drop'],
  },
  {
    eventType: 'gk-goal-kick',
    label: 'Goal Kick',
    category: 'gk',
    sport: 'football',
    subTypes: ['short', 'long'],
    outcomes: ['complete', 'incomplete'],
  },
  {
    eventType: 'gk-throw-out',
    label: 'GK Throw-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
  },
  {
    eventType: 'gk-kick-out',
    label: 'GK Kick-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
  },
  {
    eventType: 'gk-run-out',
    label: 'GK Run-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['successful', 'unsuccessful'],
  },
  {
    eventType: 'progressive-pass',
    label: 'Progressive Pass',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
  },
  {
    eventType: 'key-pass',
    label: 'Key Pass',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete'],
  },
  {
    eventType: 'assist',
    label: 'Assist',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete'],
  },
  {
    eventType: 'ball-won',
    label: 'Ball Won',
    category: 'distribution',
    sport: 'football',
    outcomes: ['won'],
  },
  {
    eventType: 'ball-lost',
    label: 'Ball Lost',
    category: 'distribution',
    sport: 'football',
    outcomes: ['lost'],
  },
  {
    eventType: 'tackle',
    label: 'Tackle',
    category: 'defense',
    sport: 'football',
    outcomes: ['won', 'lost'],
  },
  {
    eventType: 'interception',
    label: 'Interception',
    category: 'defense',
    sport: 'football',
    subTypes: ['own-half', 'opp-half'],
    outcomes: ['won'],
  },
  {
    eventType: 'clearance',
    label: 'Clearance',
    category: 'defense',
    sport: 'football',
    outcomes: ['complete'],
  },
  {
    eventType: 'aerial-duel',
    label: 'Aerial Duel',
    category: 'defense',
    sport: 'football',
    outcomes: ['won', 'lost'],
  },
  {
    eventType: 'block',
    label: 'Block',
    category: 'defense',
    sport: 'football',
    outcomes: ['complete'],
  },
  { eventType: 'box-touch', label: 'Box Touch', category: 'other', sport: 'football' },
  { eventType: 'box-carry', label: 'Box Carry', category: 'other', sport: 'football' },
  {
    eventType: 'foul',
    label: 'Foul',
    category: 'other',
    sport: 'football',
    outcomes: ['committed', 'won'],
  },
  { eventType: 'corner', label: 'Corner', category: 'other', sport: 'football' },
  { eventType: 'offside', label: 'Offside', category: 'other', sport: 'football' },
  { eventType: 'yellow-card', label: 'Yellow Card', category: 'discipline', sport: 'football' },
  { eventType: 'second-yellow', label: 'Second Yellow', category: 'discipline', sport: 'football' },
  { eventType: 'red-card', label: 'Red Card', category: 'discipline', sport: 'football' },
  {
    eventType: 'sub',
    label: 'Substitution',
    category: 'sub',
    sport: 'football',
    supportsSecondaryPlayer: true,
  },
]

export const RUGBY_EVENTS: EventDef[] = [
  {
    eventType: 'try',
    label: 'Try',
    category: 'rugby-score',
    sport: 'rugby',
    outcomes: ['scored'],
    supportsAssist: true,
  },
  {
    eventType: 'conversion',
    label: 'Conversion',
    category: 'rugby-score',
    sport: 'rugby',
    outcomes: ['made', 'missed'],
  },
  {
    eventType: 'penalty-goal',
    label: 'Penalty Goal',
    category: 'rugby-score',
    sport: 'rugby',
    outcomes: ['made', 'missed'],
  },
  {
    eventType: 'drop-goal',
    label: 'Drop Goal',
    category: 'rugby-score',
    sport: 'rugby',
    outcomes: ['made', 'missed'],
  },
  {
    eventType: 'lineout',
    label: 'Lineout',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['won', 'lost'],
  },
  {
    eventType: 'scrum',
    label: 'Scrum',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['won', 'lost'],
  },
  {
    eventType: 'turnover-won',
    label: 'Turnover Won',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['won'],
  },
  {
    eventType: 'handling-error',
    label: 'Handling Error',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['error'],
  },
  {
    eventType: 'tackle',
    label: 'Tackle',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['completed', 'missed'],
  },
  {
    eventType: 'entry-22',
    label: '22m Entry',
    category: 'rugby-play',
    sport: 'rugby',
    outcomes: ['entered'],
  },
  {
    eventType: 'penalty-conceded',
    label: 'Penalty Conceded',
    category: 'discipline',
    sport: 'rugby',
  },
  { eventType: 'yellow-card', label: 'Yellow Card', category: 'discipline', sport: 'rugby' },
  { eventType: 'red-card', label: 'Red Card', category: 'discipline', sport: 'rugby' },
  {
    eventType: 'sub',
    label: 'Substitution',
    category: 'sub',
    sport: 'rugby',
    supportsSecondaryPlayer: true,
  },
]

const ALL_BY_SPORT: Record<EngineSportKind, Map<string, EventDef>> = {
  football: new Map(FOOTBALL_EVENTS.map((e) => [e.eventType, e])),
  rugby: new Map(RUGBY_EVENTS.map((e) => [e.eventType, e])),
}

export function getEventDef(sport: EngineSportKind, eventType: string): EventDef | null {
  return ALL_BY_SPORT[sport]?.get(eventType) ?? null
}

export function triggersPendingOutcome(
  sport: EngineSportKind,
  eventType: string,
  outcome?: string | null,
): boolean {
  const def = getEventDef(sport, eventType)
  if (!def?.pendingOnOutcome) return false
  return def.pendingOnOutcome === outcome
}

/** Cross-platform UUIDv7 generator (works on iOS Safari, Android, macOS, Node, React Native). */
export function newEventUuid(nowMs = Date.now()): string {
  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  const ts = BigInt(Math.max(0, Math.floor(nowMs)))
  bytes[0] = Number((ts >> 40n) & 0xffn)
  bytes[1] = Number((ts >> 32n) & 0xffn)
  bytes[2] = Number((ts >> 24n) & 0xffn)
  bytes[3] = Number((ts >> 16n) & 0xffn)
  bytes[4] = Number((ts >> 8n) & 0xffn)
  bytes[5] = Number(ts & 0xffn)
  bytes[6] = (bytes[6] & 0x0f) | 0x70
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}