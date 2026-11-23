export type EngineSportKind = 'football' | 'rugby'

export interface EventDef {
  eventType: string
  label: string
  category: string
  sport: EngineSportKind
  outcomes?: string[]
  subTypes?: string[]
  pendingOnOutcome?: string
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
    subTypes: ['open-play', 'counter', 'transition', 'corner', 'freekick', 'throw-in', 'penalty', 'penalty-rebound'],
    outcomes: ['scored'],
    supportsAssist: true,
    resolvesOpponent: true,
  },
  { eventType: 'own-goal', label: 'Own Goal', category: 'goal', sport: 'football', outcomes: ['scored'] },
  { eventType: 'penalty', label: 'Penalty', category: 'goal', sport: 'football', subTypes: ['won', 'conceded'] },
  { eventType: 'penalty-missed', label: 'Penalty Missed', category: 'goal', sport: 'football', outcomes: ['missed', 'saved'] },
  {
    eventType: 'shot-in-box',
    label: 'Shot (In Box)',
    category: 'shot',
    sport: 'football',
    subTypes: ['open-play', 'counter', 'set-piece', 'header'],
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
  },
  {
    eventType: 'shot-out-box',
    label: 'Shot (Out Box)',
    category: 'shot',
    sport: 'football',
    subTypes: ['open-play', 'counter', 'set-piece'],
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
  },
  {
    eventType: 'set-piece-chance',
    label: 'Set-Piece Chance',
    category: 'shot',
    sport: 'football',
    subTypes: ['corner', 'freekick', 'throw-in'],
    outcomes: ['created'],
    supportsAssist: true,
  },
  { eventType: 'cross-left', label: 'Cross Left', category: 'cross', sport: 'football', outcomes: ['complete', 'incomplete', 'blocked'] },
  { eventType: 'cross-right', label: 'Cross Right', category: 'cross', sport: 'football', outcomes: ['complete', 'incomplete', 'blocked'] },
  {
    eventType: 'gk-save',
    label: 'GK Save',
    category: 'gk',
    sport: 'football',
    subTypes: ['normal', 'penalty'],
    outcomes: ['saved', 'conceded'],
    resolvesOpponent: true,
  },
  { eventType: 'gk-claim', label: 'GK Claim', category: 'gk', sport: 'football', outcomes: ['catch', 'punch', 'miss', 'drop'] },
  { eventType: 'gk-goal-kick', label: 'Goal Kick', category: 'gk', sport: 'football', subTypes: ['short', 'long'], outcomes: ['complete', 'incomplete'] },
  { eventType: 'gk-throw-out', label: 'GK Throw-out', category: 'gk', sport: 'football', outcomes: ['complete', 'incomplete'] },
  { eventType: 'gk-kick-out', label: 'GK Kick-out', category: 'gk', sport: 'football', outcomes: ['complete', 'incomplete'] },
  { eventType: 'gk-run-out', label: 'GK Run-out', category: 'gk', sport: 'football', outcomes: ['successful', 'unsuccessful'] },
  { eventType: 'pass', label: 'Pass', category: 'distribution', sport: 'football', subTypes: ['short', 'medium', 'long'], outcomes: ['complete', 'incomplete'] },
  { eventType: 'progressive-pass', label: 'Progressive Pass', category: 'distribution', sport: 'football', outcomes: ['complete', 'incomplete'] },
  { eventType: 'through-pass', label: 'Through Pass', category: 'distribution', sport: 'football', outcomes: ['complete', 'incomplete'] },
  { eventType: 'key-pass', label: 'Key Pass', category: 'distribution', sport: 'football', outcomes: ['complete', 'incomplete'] },
  { eventType: 'assist', label: 'Assist', category: 'distribution', sport: 'football', outcomes: ['complete'] },
  { eventType: 'dribble', label: 'Dribble', category: 'distribution', sport: 'football', outcomes: ['won', 'lost'] },
  { eventType: 'second-ball', label: 'Second Ball', category: 'distribution', sport: 'football', outcomes: ['won', 'lost'] },
  { eventType: 'ball-won', label: 'Ball Won', category: 'distribution', sport: 'football', outcomes: ['won'] },
  { eventType: 'ball-lost', label: 'Ball Lost', category: 'distribution', sport: 'football', outcomes: ['lost'] },
  { eventType: 'ball-recovery', label: 'Ball Recovery', category: 'defense', sport: 'football', subTypes: ['positioning', 'counterpressing'], outcomes: ['won'] },
  { eventType: 'tackle', label: 'Tackle', category: 'defense', sport: 'football', outcomes: ['won', 'lost'] },
  { eventType: 'interception', label: 'Interception', category: 'defense', sport: 'football', subTypes: ['own-half', 'opp-half'], outcomes: ['won'] },
  { eventType: 'clearance', label: 'Clearance', category: 'defense', sport: 'football', outcomes: ['complete'] },
  { eventType: 'aerial-duel', label: 'Aerial Duel', category: 'defense', sport: 'football', outcomes: ['won', 'lost'] },
  { eventType: 'block', label: 'Block', category: 'defense', sport: 'football', outcomes: ['complete'] },
  { eventType: 'box-touch', label: 'Box Touch', category: 'other', sport: 'football' },
  { eventType: 'box-carry', label: 'Box Carry', category: 'other', sport: 'football' },
  { eventType: 'corner', label: 'Corner', category: 'other', sport: 'football', subTypes: ['short', 'in-swinging', 'out-swinging'] },
  { eventType: 'throw-in', label: 'Throw-in', category: 'other', sport: 'football', subTypes: ['normal', 'long'], outcomes: ['complete', 'incomplete'] },
  { eventType: 'freekick', label: 'Freekick (Final 1/3)', category: 'other', sport: 'football', subTypes: ['won', 'taker'] },
  { eventType: 'foul', label: 'Foul', category: 'discipline', sport: 'football', outcomes: ['committed', 'won'] },
  { eventType: 'offside', label: 'Offside', category: 'discipline', sport: 'football' },
  { eventType: 'yellow-card', label: 'Yellow Card', category: 'discipline', sport: 'football' },
  { eventType: 'second-yellow', label: 'Second Yellow', category: 'discipline', sport: 'football' },
  { eventType: 'red-card', label: 'Red Card', category: 'discipline', sport: 'football' },
  { eventType: 'sub', label: 'Substitution', category: 'sub', sport: 'football', supportsSecondaryPlayer: true },
  { eventType: 'possession-state', label: 'Possession State', category: 'meta', sport: 'football', subTypes: ['own-half', 'opp-half'], outcomes: ['in-play', 'dead'] },
]

export const RUGBY_EVENTS: EventDef[] = [
  {
    eventType: 'try',
    label: 'Try',
    category: 'rugby-score',
    sport: 'rugby',
    subTypes: ['lineout', 'scrum', 'turnover', 'opp-kick', 'restart', 'tap-penalty', 'penalty-try'],
    outcomes: ['scored'],
    supportsAssist: true,
  },
  { eventType: 'conversion', label: 'Conversion', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'] },
  { eventType: 'penalty-goal', label: 'Penalty Goal', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'] },
  { eventType: 'drop-goal', label: 'Drop Goal', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'] },
  { eventType: 'held-up', label: 'Held Up', category: 'rugby-score', sport: 'rugby', subTypes: ['attacking', 'defending'], outcomes: ['goal-line-dropout', '5m-scrum'] },
  { eventType: 'score-against', label: 'Score Against', category: 'rugby-score', sport: 'rugby', subTypes: ['try', 'conversion', 'penalty-goal', 'drop-goal'], outcomes: ['conceded'] },
  { eventType: 'ball-carry', label: 'Ball Carry', category: 'rugby-attack', sport: 'rugby', subTypes: ['normal', 'contact', 'kick-return'], outcomes: ['gain', 'no-gain'] },
  { eventType: 'tackle-break', label: 'Tackle Break', category: 'rugby-attack', sport: 'rugby', outcomes: ['won'] },
  { eventType: 'line-break', label: 'Line Break', category: 'rugby-attack', sport: 'rugby', outcomes: ['won'] },
  { eventType: 'offload', label: 'Offload', category: 'rugby-attack', sport: 'rugby', outcomes: ['complete', 'incomplete'] },
  { eventType: 'rugby-pass', label: 'Pass', category: 'rugby-attack', sport: 'rugby', outcomes: ['complete', 'bad-pass'] },
  { eventType: 'rugby-assist', label: 'Try / Break Assist', category: 'rugby-attack', sport: 'rugby', subTypes: ['try-assist', 'line-break-assist', 'kick-pass'], outcomes: ['complete'] },
  { eventType: 'penalty-gain', label: 'Penalty Gain', category: 'rugby-attack', sport: 'rugby', subTypes: ['kick-to-touch', 'tap-and-go', 'scrum', 'points'], outcomes: ['gained'] },
  { eventType: 'kick-reception', label: 'Kick Reception', category: 'rugby-attack', sport: 'rugby', subTypes: ['mark', 'clean-catch', 'contested', 'spilled'], outcomes: ['retained', 'lost'] },
  {
    eventType: 'kick-from-hand',
    label: 'Kick from Hand',
    category: 'rugby-attack',
    sport: 'rugby',
    subTypes: ['territorial', 'box-kick', 'grubber', 'cross-field', '50-22', 'clearance'],
    outcomes: ['retained', 'lost', 'touch'],
  },
  { eventType: 'entry-22', label: '22m Entry', category: 'rugby-attack', sport: 'rugby', outcomes: ['entered'] },
  {
    eventType: 'tackle',
    label: 'Tackle',
    category: 'rugby-defense',
    sport: 'rugby',
    subTypes: ['normal', 'dominant', 'turnover-tackle'],
    outcomes: ['completed', 'missed'],
  },
  {
    eventType: 'turnover-won',
    label: 'Turnover Won',
    category: 'rugby-defense',
    sport: 'rugby',
    subTypes: ['breakdown', 'tackle', 'intercept', 'open-play'],
    outcomes: ['won'],
  },
  {
    eventType: 'turnover-conceded',
    label: 'Turnover Conceded',
    category: 'rugby-defense',
    sport: 'rugby',
    subTypes: ['knock-on', 'forward-pass', 'ruck-lost', 'tackle-lost', 'lineout-lost', 'other'],
  },
  { eventType: 'handling-error', label: 'Handling Error', category: 'rugby-defense', sport: 'rugby', outcomes: ['error'] },
  { eventType: 'charge-down', label: 'Charge Down', category: 'rugby-defense', sport: 'rugby', subTypes: ['box-kick', 'clearance', 'conversion', 'drop-goal'], outcomes: ['won', 'regathered', 'lost'] },
  { eventType: 'step-out', label: 'Step Out (Touch)', category: 'rugby-defense', sport: 'rugby', subTypes: ['carried-into-touch', 'forced-out'], outcomes: ['lost'] },
  { eventType: 'ruck', label: 'Ruck', category: 'rugby-play', sport: 'rugby', outcomes: ['won', 'lost'] },
  { eventType: 'maul', label: 'Maul', category: 'rugby-play', sport: 'rugby', outcomes: ['won', 'lost'] },
  { eventType: 'advantage-gained', label: 'Advantage Gained', category: 'rugby-play', sport: 'rugby', subTypes: ['penalty', 'knock-on', 'scrum'], outcomes: ['played-on', 'called-back'] },
  { eventType: 'lineout', label: 'Lineout', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['own-release', 'own-maul', 'opp-throw'], outcomes: ['won', 'lost', 'steal'] },
  { eventType: 'lineout-throw', label: 'Lineout Throw', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['front', 'middle', 'back', 'overthrow'], outcomes: ['accurate', 'not-straight', 'stolen'] },
  { eventType: 'lineout-jumper', label: 'Lineout Jumper', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['own-throw', 'opp-throw'], outcomes: ['won', 'lost', 'steal'] },
  { eventType: 'scrum', label: 'Scrum', category: 'rugby-setpiece', sport: 'rugby', outcomes: ['won', 'lost', 'collapsed', 'penalty-won', 'penalty-conceded', 'free-kick'] },
  { eventType: 'restart', label: '50m Restart', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['contestable', 'non-contestable'], outcomes: ['won', 'lost'] },
  { eventType: 'restart-reception', label: 'Restart Reception', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['clean', 'contested', 'knock-on'], outcomes: ['won', 'lost'] },
  { eventType: 'restart-retrieval', label: 'Restart Retrieval', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['chaser', 'tap-back', 'rebound'], outcomes: ['won', 'lost'] },
  {
    eventType: 'penalty-conceded',
    label: 'Penalty Conceded',
    category: 'discipline',
    sport: 'rugby',
    subTypes: ['ruck-maul', 'scrum', 'foul-play', 'offside', 'lineout-maul', 'general'],
    outcomes: ['kick-to-touch', 'kick-at-goal', 'tap', 'scrum', 'penalty-try', 'reversed'],
  },
  { eventType: 'free-kick-conceded', label: 'Free Kick Conceded', category: 'discipline', sport: 'rugby', subTypes: ['scrum', 'lineout', 'ruck-maul', 'general'], outcomes: ['tap', 'scrum', 'kick'] },
  { eventType: 'yellow-card', label: 'Yellow Card', category: 'discipline', sport: 'rugby', subTypes: ['dangerous-tackle', 'ruck-maul', 'repeated', 'foul-play', 'offside', 'deliberate-knock-on'] },
  { eventType: 'red-card', label: 'Red Card', category: 'discipline', sport: 'rugby', subTypes: ['dangerous-tackle', 'foul-play', 'repeated', 'striking'] },
  { eventType: 'sub', label: 'Substitution', category: 'sub', sport: 'rugby', supportsSecondaryPlayer: true },
  { eventType: 'possession-state', label: 'Possession State', category: 'meta', sport: 'rugby', subTypes: ['own-half', 'opp-half'], outcomes: ['in-play', 'dead'] },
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