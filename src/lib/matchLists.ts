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
  { label: 'Assist', value: 'assist' },
  { label: 'Penalty missed', value: 'penalty-missed' },
  { label: 'Yellow card', value: 'yellow' },
  { label: 'Second yellow (sent off)', value: 'second-yellow' },
  { label: 'Red card', value: 'red' },
  { label: 'Substitution', value: 'sub' },
]

/** Which event types each kind of sport may use. Other sports get cards and substitutions only. */
export const EVENTS_FOR_SPORT: Record<'football' | 'rugby' | 'other', string[]> = {
  football: ['goal', 'assist', 'penalty', 'own-goal', 'penalty-missed', 'yellow', 'second-yellow', 'red', 'sub'],
  rugby: ['try', 'assist', 'conversion', 'conversion-missed', 'penalty', 'penalty-missed', 'drop-goal', 'drop-goal-missed', 'yellow', 'second-yellow', 'red', 'sub'],
  other: ['yellow', 'second-yellow', 'red', 'sub'],
}
export const sportKind = (slug: string): 'football' | 'rugby' | 'other' =>
  /^football/i.test(slug) ? 'football' : /^rugby/i.test(slug) ? 'rugby' : 'other'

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
