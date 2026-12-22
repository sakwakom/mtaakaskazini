export type EngineSportKind = 'football' | 'rugby'

export interface NextLogicalAction {
  label: string
  eventType: string
  outcome?: string
  subType?: string
  teamSide: 'same' | 'opponent'
}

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
  singleTapOutcome?: string
  doubleTapOutcome?: string
  oppositeEventType?: string
  deprecated?: boolean
  nextActions?: NextLogicalAction[]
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
  { eventType: 'penalty-missed', label: 'Penalty Missed', category: 'goal', sport: 'football', outcomes: ['missed', 'saved'], deprecated: true },
  {
    eventType: 'shot-in-box',
    label: 'Shot (In Box)',
    category: 'shot',
    sport: 'football',
    subTypes: ['open-play', 'counter', 'set-piece', 'header', 'penalty'],
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
    singleTapOutcome: 'on-target',
    doubleTapOutcome: 'off-target',
    nextActions: [
      { label: 'Goal Scored', eventType: 'goal', outcome: 'scored', teamSide: 'same' },
      { label: 'GK Save', eventType: 'gk-save', outcome: 'saved', teamSide: 'opponent' },
      { label: 'Defender Block', eventType: 'block', outcome: 'complete', teamSide: 'opponent' },
    ],
  },
  {
    eventType: 'shot-out-box',
    label: 'Shot (Out Box)',
    category: 'shot',
    sport: 'football',
    subTypes: ['open-play', 'counter', 'set-piece'],
    outcomes: ['on-target', 'off-target', 'blocked'],
    pendingOnOutcome: 'on-target',
    singleTapOutcome: 'on-target',
    doubleTapOutcome: 'off-target',
    nextActions: [
      { label: 'Goal Scored', eventType: 'goal', outcome: 'scored', teamSide: 'same' },
      { label: 'GK Save', eventType: 'gk-save', outcome: 'saved', teamSide: 'opponent' },
      { label: 'Defender Block', eventType: 'block', outcome: 'complete', teamSide: 'opponent' },
    ],
  },
  {
    eventType: 'set-piece-chance',
    label: 'Set-Piece Chance',
    category: 'shot',
    sport: 'football',
    subTypes: ['corner', 'freekick', 'throw-in'],
    outcomes: ['created'],
    supportsAssist: true,
    nextActions: [
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
      { label: 'Goal Scored', eventType: 'goal', outcome: 'scored', teamSide: 'same' },
    ],
  },
  {
    eventType: 'cross-left',
    label: 'Cross Left',
    category: 'cross',
    sport: 'football',
    outcomes: ['complete', 'incomplete', 'blocked'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
    nextActions: [
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
      { label: 'Box Touch', eventType: 'box-touch', teamSide: 'same' },
    ],
  },
  {
    eventType: 'cross-right',
    label: 'Cross Right',
    category: 'cross',
    sport: 'football',
    outcomes: ['complete', 'incomplete', 'blocked'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
    nextActions: [
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
      { label: 'Box Touch', eventType: 'box-touch', teamSide: 'same' },
    ],
  },
  {
    eventType: 'gk-save',
    label: 'GK Save',
    category: 'gk',
    sport: 'football',
    subTypes: ['normal', 'penalty'],
    outcomes: ['saved', 'conceded'],
    singleTapOutcome: 'saved',
    doubleTapOutcome: 'conceded',
    resolvesOpponent: true,
  },
  {
    eventType: 'gk-claim',
    label: 'GK Claim',
    category: 'gk',
    sport: 'football',
    outcomes: ['catch', 'punch', 'miss', 'drop'],
    singleTapOutcome: 'catch',
    doubleTapOutcome: 'miss',
  },
  {
    eventType: 'gk-goal-kick',
    label: 'Goal Kick',
    category: 'gk',
    sport: 'football',
    subTypes: ['short', 'long'],
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
  },
  {
    eventType: 'gk-throw-out',
    label: 'GK Throw-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
  },
  {
    eventType: 'gk-kick-out',
    label: 'GK Kick-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
  },
  {
    eventType: 'gk-run-out',
    label: 'GK Run-out',
    category: 'gk',
    sport: 'football',
    outcomes: ['successful', 'unsuccessful'],
    singleTapOutcome: 'successful',
    doubleTapOutcome: 'unsuccessful',
  },
  {
    eventType: 'pass',
    label: 'Pass',
    category: 'distribution',
    sport: 'football',
    subTypes: ['short', 'medium', 'long'],
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
    supportsSecondaryPlayer: true,
  },
  {
    eventType: 'progressive-pass',
    label: 'Progressive Pass',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete'],
    singleTapOutcome: 'complete',
    supportsSecondaryPlayer: true,
    nextActions: [
      { label: 'Key Pass', eventType: 'key-pass', outcome: 'complete', teamSide: 'same' },
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
    ],
  },
  {
    eventType: 'through-pass',
    label: 'Through Pass',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
    supportsSecondaryPlayer: true,
    nextActions: [
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
      { label: 'Box Touch', eventType: 'box-touch', teamSide: 'same' },
    ],
  },
  {
    eventType: 'key-pass',
    label: 'Key Pass',
    category: 'distribution',
    sport: 'football',
    outcomes: ['complete'],
    singleTapOutcome: 'complete',
    supportsSecondaryPlayer: true,
    nextActions: [
      { label: 'Shot (In Box)', eventType: 'shot-in-box', outcome: 'on-target', teamSide: 'same' },
      { label: 'Goal Scored', eventType: 'goal', outcome: 'scored', teamSide: 'same' },
    ],
  },
  { eventType: 'assist', label: 'Assist', category: 'distribution', sport: 'football', outcomes: ['complete'], supportsSecondaryPlayer: true },
  {
    eventType: 'dribble',
    label: 'Dribble',
    category: 'distribution',
    sport: 'football',
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
    nextActions: [
      { label: 'Box Carry', eventType: 'box-carry', teamSide: 'same' },
      { label: 'Foul Won', eventType: 'foul', outcome: 'won', teamSide: 'same' },
    ],
  },
  {
    eventType: 'second-ball',
    label: 'Second Ball',
    category: 'distribution',
    sport: 'football',
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
  },
  {
    eventType: 'ball-won',
    label: 'Ball Won',
    category: 'distribution',
    sport: 'football',
    outcomes: ['won'],
    deprecated: true,
  },
  {
    eventType: 'ball-lost',
    label: 'Ball Lost',
    category: 'distribution',
    sport: 'football',
    outcomes: ['lost'],
    nextActions: [
      { label: 'Opp Recovery', eventType: 'ball-recovery', outcome: 'won', teamSide: 'opponent' },
      { label: 'Opp Interception', eventType: 'interception', outcome: 'won', teamSide: 'opponent' },
    ],
  },
  {
    eventType: 'ball',
    label: 'Ball (Duel / Loose)',
    category: 'distribution',
    sport: 'football',
    subTypes: ['own-won', 'opp-won', 'second-ball', 'own-lost', 'opp-lost'],
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
    deprecated: true,
  },
  { eventType: 'cross-against', label: 'Cross Against', category: 'defense', sport: 'football', outcomes: ['conceded'], deprecated: true },
  { eventType: 'injury', label: 'Injury', category: 'other', sport: 'football', subTypes: ['treatment', 'sub-needed'] },
  { eventType: 'ball-recovery', label: 'Ball Recovery', category: 'defense', sport: 'football', subTypes: ['positioning', 'counterpressing'], outcomes: ['won'] },
  {
    eventType: 'tackle',
    label: 'Tackle',
    category: 'defense',
    sport: 'football',
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
    nextActions: [
      { label: 'Ball Recovery', eventType: 'ball-recovery', outcome: 'won', teamSide: 'same' },
      { label: 'Foul Committed', eventType: 'foul', outcome: 'committed', teamSide: 'same' },
    ],
  },
  { eventType: 'interception', label: 'Interception', category: 'defense', sport: 'football', subTypes: ['own-half', 'opp-half'], outcomes: ['won'] },
  { eventType: 'clearance', label: 'Clearance', category: 'defense', sport: 'football', outcomes: ['complete'] },
  {
    eventType: 'aerial-duel',
    label: 'Aerial Duel',
    category: 'defense',
    sport: 'football',
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
  },
  { eventType: 'block', label: 'Block', category: 'defense', sport: 'football', outcomes: ['complete'] },
  { eventType: 'box-touch', label: 'Box Touch', category: 'other', sport: 'football' },
  { eventType: 'box-carry', label: 'Box Carry', category: 'other', sport: 'football' },
  {
    eventType: 'corner',
    label: 'Corner',
    category: 'other',
    sport: 'football',
    subTypes: ['short', 'in-swinging', 'out-swinging'],
    nextActions: [
      { label: 'Set-Piece Chance', eventType: 'set-piece-chance', subType: 'corner', teamSide: 'same' },
      { label: 'GK Claim', eventType: 'gk-claim', outcome: 'catch', teamSide: 'opponent' },
    ],
  },
  {
    eventType: 'throw-in',
    label: 'Throw-in',
    category: 'other',
    sport: 'football',
    subTypes: ['normal', 'long'],
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
  },
  { eventType: 'freekick', label: 'Freekick (Final 1/3)', category: 'other', sport: 'football', subTypes: ['won', 'taker'] },
  {
    eventType: 'foul',
    label: 'Foul',
    category: 'discipline',
    sport: 'football',
    outcomes: ['committed', 'won'],
    singleTapOutcome: 'committed',
    doubleTapOutcome: 'won',
    nextActions: [
      { label: 'Opp Foul Won', eventType: 'foul', outcome: 'won', teamSide: 'opponent' },
      { label: 'Yellow Card', eventType: 'yellow-card', teamSide: 'same' },
      { label: 'Red Card', eventType: 'red-card', teamSide: 'same' },
    ],
  },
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
    nextActions: [{ label: 'Conversion Made', eventType: 'conversion', outcome: 'made', teamSide: 'same' }],
  },
  { eventType: 'conversion', label: 'Conversion', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'], singleTapOutcome: 'made', doubleTapOutcome: 'missed' },
  { eventType: 'penalty-goal', label: 'Penalty Goal', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'], singleTapOutcome: 'made', doubleTapOutcome: 'missed' },
  { eventType: 'drop-goal', label: 'Drop Goal', category: 'rugby-score', sport: 'rugby', outcomes: ['made', 'missed'], singleTapOutcome: 'made', doubleTapOutcome: 'missed' },
  { eventType: 'held-up', label: 'Held Up', category: 'rugby-score', sport: 'rugby', subTypes: ['attacking', 'defending'], outcomes: ['goal-line-dropout', '5m-scrum'] },
  { eventType: 'score-against', label: 'Score Against', category: 'rugby-score', sport: 'rugby', subTypes: ['try', 'conversion', 'penalty-goal', 'drop-goal'], outcomes: ['conceded'], deprecated: true },
  { eventType: 'ball-carry', label: 'Ball Carry', category: 'rugby-attack', sport: 'rugby', subTypes: ['normal', 'contact', 'kick-return'], outcomes: ['gain', 'no-gain'], singleTapOutcome: 'gain', doubleTapOutcome: 'no-gain' },
  { eventType: 'tackle-break', label: 'Tackle Break', category: 'rugby-attack', sport: 'rugby', outcomes: ['won'] },
  {
    eventType: 'line-break',
    label: 'Line Break',
    category: 'rugby-attack',
    sport: 'rugby',
    outcomes: ['won'],
    nextActions: [
      { label: 'Offload', eventType: 'offload', outcome: 'complete', teamSide: 'same' },
      { label: 'Try Scored', eventType: 'try', outcome: 'scored', teamSide: 'same' },
    ],
  },
  { eventType: 'offload', label: 'Offload', category: 'rugby-attack', sport: 'rugby', outcomes: ['complete', 'incomplete'], singleTapOutcome: 'complete', doubleTapOutcome: 'incomplete' },
  { eventType: 'rugby-pass', label: 'Pass', category: 'rugby-attack', sport: 'rugby', outcomes: ['complete', 'bad-pass'], singleTapOutcome: 'complete', doubleTapOutcome: 'bad-pass', supportsSecondaryPlayer: true },
  {
    eventType: 'base-pass',
    label: 'Base Pass (Set/Ruck)',
    category: 'rugby-attack',
    sport: 'rugby',
    subTypes: ['ruck', 'scrum', 'lineout', 'maul'],
    outcomes: ['complete', 'incomplete'],
    singleTapOutcome: 'complete',
    doubleTapOutcome: 'incomplete',
    supportsSecondaryPlayer: true,
  },
  { eventType: 'rugby-assist', label: 'Try / Break Assist', category: 'rugby-attack', sport: 'rugby', subTypes: ['try-assist', 'line-break-assist', 'kick-pass'], outcomes: ['complete'] },
  {
    eventType: 'penalty-gain',
    label: 'Penalty Gain',
    category: 'rugby-attack',
    sport: 'rugby',
    subTypes: ['kick-to-touch', 'tap-and-go', 'scrum', 'points', 'goalable-not-taken'],
    outcomes: ['gained'],
  },
  { eventType: 'kick-reception', label: 'Kick Reception', category: 'rugby-attack', sport: 'rugby', subTypes: ['mark', 'clean-catch', 'contested', 'spilled'], outcomes: ['retained', 'lost'], singleTapOutcome: 'retained', doubleTapOutcome: 'lost' },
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
    singleTapOutcome: 'completed',
    doubleTapOutcome: 'missed',
    nextActions: [
      { label: 'Assist Tackle', eventType: 'assist-tackle', outcome: 'completed', teamSide: 'same' },
      { label: 'Turnover Won', eventType: 'turnover-won', outcome: 'won', teamSide: 'same' },
    ],
  },
  { eventType: 'assist-tackle', label: 'Assist Tackle', category: 'rugby-defense', sport: 'rugby', outcomes: ['completed'], supportsSecondaryPlayer: true },
  { eventType: 'knock-on', label: 'Knock On', category: 'rugby-defense', sport: 'rugby', outcomes: ['lost'] },
  { eventType: 'lost-in-tackle', label: 'Lost in Tackle', category: 'rugby-defense', sport: 'rugby', outcomes: ['lost'] },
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
  {
    eventType: 'ruck',
    label: 'Ruck',
    category: 'rugby-play',
    sport: 'rugby',
    subTypes: ['under-3s', 'over-3s'],
    outcomes: ['won', 'lost'],
    singleTapOutcome: 'won',
    doubleTapOutcome: 'lost',
  },
  { eventType: 'maul', label: 'Maul', category: 'rugby-play', sport: 'rugby', outcomes: ['won', 'lost'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  { eventType: 'advantage-gained', label: 'Advantage Gained', category: 'rugby-play', sport: 'rugby', subTypes: ['penalty', 'knock-on', 'scrum'], outcomes: ['played-on', 'called-back'] },
  { eventType: 'lineout', label: 'Lineout', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['own-release', 'own-maul', 'opp-throw', 'quick-throw', 'peel'], outcomes: ['won', 'lost', 'steal'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  { eventType: 'lineout-throw', label: 'Lineout Throw', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['front', 'middle', 'back', 'overthrow'], outcomes: ['accurate', 'not-straight', 'stolen'] },
  { eventType: 'lineout-jumper', label: 'Lineout Jumper', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['own-throw', 'opp-throw'], outcomes: ['won', 'lost', 'steal'] },
  { eventType: 'scrum', label: 'Scrum', category: 'rugby-setpiece', sport: 'rugby', outcomes: ['won', 'lost', 'tighthead', 'collapsed', 'penalty-won', 'penalty-conceded', 'free-kick'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  { eventType: 'no8-pickup', label: 'No. 8 Pick-Up', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['open', 'blind', 'middle'], outcomes: ['gain', 'no-gain', 'turnover'] },
  { eventType: 'restart', label: '50m Restart', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['contestable', 'non-contestable'], outcomes: ['won', 'lost'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  { eventType: 'restart-reception', label: 'Restart Reception', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['clean', 'contested', 'knock-on'], outcomes: ['won', 'lost'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  { eventType: 'restart-retrieval', label: 'Restart Retrieval', category: 'rugby-setpiece', sport: 'rugby', subTypes: ['chaser', 'tap-back', 'rebound'], outcomes: ['won', 'lost'], singleTapOutcome: 'won', doubleTapOutcome: 'lost' },
  {
    eventType: 'penalty-conceded',
    label: 'Penalty Conceded',
    category: 'discipline',
    sport: 'rugby',
    subTypes: [
      'not-rolling-away',
      'holding-on',
      'side-entry',
      'offside',
      'high-tackle',
      'dangerous-tackle',
      'playing-the-9',
      'hands-in-ruck',
      'scrum-collapse',
      'scrum-angle',
      'lineout-maul-collapse',
      'obstruction',
      'no-arms',
      'deliberate-knock-on',
      'dissent',
      'ruck-maul',
      'scrum',
      'foul-play',
      'general',
    ],
    outcomes: ['kick-to-touch', 'kick-at-goal', 'tap', 'scrum', 'penalty-try', 'reversed', 'kickable-not-taken'],
    nextActions: [
      { label: 'Kick to Touch', eventType: 'penalty-gain', outcome: 'gained', subType: 'kick-to-touch', teamSide: 'opponent' },
      { label: 'Tap & Go', eventType: 'penalty-gain', outcome: 'gained', subType: 'tap-and-go', teamSide: 'opponent' },
      { label: 'Scrum Option', eventType: 'penalty-gain', outcome: 'gained', subType: 'scrum', teamSide: 'opponent' },
      { label: 'Kick for Points', eventType: 'penalty-gain', outcome: 'gained', subType: 'points', teamSide: 'opponent' },
    ],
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
