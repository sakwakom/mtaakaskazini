/**
 * matchLists.ts
 * Shared option lists for matches and competitions: match event types (goals, penalties, cards),
 * match official roles (as on the league's referee roster) and competition formats. No imports,
 * so collections, pages and tables can all use it.
 */
export const EVENT_TYPES = [
  { label: 'Goal', value: 'goal' },
  { label: 'Penalty goal', value: 'penalty' },
  { label: 'Own goal', value: 'own-goal' },
  { label: 'Try (rugby)', value: 'try' },
  { label: 'Conversion', value: 'conversion' },
  { label: 'Missed conversion', value: 'conversion-missed' },
  { label: 'Drop goal', value: 'drop-goal' },
  { label: 'Missed drop goal', value: 'drop-goal-missed' },
  { label: 'Assist (old rows)', value: 'assist' },
  { label: 'Penalty missed', value: 'penalty-missed' },
  { label: 'Field goal', value: 'field-goal' },
  { label: 'Three-pointer', value: 'three-pointer' },
  { label: 'Free throw', value: 'free-throw' },
  { label: 'Yellow card', value: 'yellow' },
  { label: 'Second yellow (sent off)', value: 'second-yellow' },
  { label: 'Red card', value: 'red' },
  { label: 'Substitution', value: 'sub' },
]

/** Which event types each kind of sport may use. Other sports get cards and substitutions only. */
export type SportKind = 'football' | 'rugby' | 'basketball' | 'hockey' | 'other'
export const EVENTS_FOR_SPORT: Record<SportKind, string[]> = {
  football: ['goal', 'penalty', 'own-goal', 'penalty-missed', 'yellow', 'second-yellow', 'red', 'sub'],
  rugby: ['try', 'conversion', 'conversion-missed', 'penalty', 'penalty-missed', 'drop-goal', 'drop-goal-missed', 'yellow', 'second-yellow', 'red', 'sub'],
  basketball: ['field-goal', 'three-pointer', 'free-throw', 'yellow', 'second-yellow', 'red', 'sub'],
  hockey: ['goal', 'penalty', 'own-goal', 'penalty-missed', 'yellow', 'second-yellow', 'red', 'sub'],
  other: ['yellow', 'second-yellow', 'red', 'sub'],
}
/** Old stand-alone assist rows stay valid on save but are no longer offered for new rows. */
export const LEGACY_EVENT_TYPES = ['assist']
/** Scoring types that can carry an optional "Assisted by" player. */
export const ASSIST_TYPES = ['goal', 'try', 'field-goal', 'three-pointer']
export const sportKind = (slug: string): SportKind =>
  /^football/i.test(slug) ? 'football' : /rugby/i.test(slug) ? 'rugby' : /basket/i.test(slug) ? 'basketball' : /hockey/i.test(slug) ? 'hockey' : 'other'

export const OFFICIAL_ROLES = [
  { label: 'Match commissioner (MC)', value: 'mc' },
  { label: 'Centre referee (CR)', value: 'cr' },
  { label: 'Assistant referee 1 (AR1)', value: 'ar1' },
  { label: 'Assistant referee 2 (AR2)', value: 'ar2' },
  { label: 'Reserve referee (RR)', value: 'rr' },
  { label: 'Fourth official', value: 'fourth' },
  { label: 'VAR', value: 'var' },
  { label: 'Assistant VAR', value: 'avar' },
]

export const COMPETITION_FORMATS = [
  { label: 'League', value: 'league' },
  { label: 'Cup', value: 'cup' },
  { label: 'Tournament', value: 'tournament' },
  { label: 'Friendly', value: 'friendly' },
]

export const MATCH_STATUS_OPTIONS = [
  { label: 'Scheduled', value: 'scheduled' },
  { label: 'Live', value: 'live' },
  { label: 'Half time / break', value: 'halftime' },
  { label: 'Finished', value: 'finished' },
  { label: 'Postponed', value: 'postponed' },
  { label: 'Cancelled', value: 'cancelled' },
] as const

export type MatchStatusValue = (typeof MATCH_STATUS_OPTIONS)[number]['value']

export function isNonPlayedMatchStatus(status: unknown): boolean {
  return status === 'postponed' || status === 'cancelled'
}

export function normalizeGlobalMatchStatus(status: unknown): MatchStatusValue {
  const s = String(status ?? 'scheduled').toLowerCase()
  if (s === 'live' || s === 'halftime' || s === 'finished' || s === 'postponed' || s === 'cancelled') {
    return s
  }
  return 'scheduled'
}

