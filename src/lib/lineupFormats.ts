/**
 * lineupFormats.ts
 * How many players a team sheet has, by sport format: starters, the most substitutes, and whether
 * the first starter must be a goalkeeper. A competition can set its format (Rugby 7s against Rugby
 * 15s, Football 5-a-side against 11-a-side); with none set, the sport decides. No imports.
 */
export type LineupFormat = {
  value: string
  label: string
  starters: number
  maxSubs: number
  gk: boolean
  rollingSubs?: boolean
}

export const FORMATS: LineupFormat[] = [
  { value: 'football-11', label: 'Football 11-a-side', starters: 11, maxSubs: 12, gk: true, rollingSubs: false },
  { value: 'football-10', label: 'Football 10-a-side', starters: 10, maxSubs: 10, gk: true, rollingSubs: true },
  { value: 'football-9', label: 'Football 9-a-side', starters: 9, maxSubs: 9, gk: true, rollingSubs: true },
  { value: 'football-8', label: 'Football 8-a-side', starters: 8, maxSubs: 8, gk: true, rollingSubs: true },
  { value: 'football-7', label: 'Football 7-a-side', starters: 7, maxSubs: 7, gk: true, rollingSubs: true },
  { value: 'football-6', label: 'Football 6-a-side', starters: 6, maxSubs: 6, gk: true, rollingSubs: true },
  { value: 'football-5', label: 'Football 5-a-side', starters: 5, maxSubs: 5, gk: true, rollingSubs: true },
  { value: 'football-4', label: 'Football 4-a-side', starters: 4, maxSubs: 4, gk: false, rollingSubs: true },
  { value: 'football-3', label: 'Football 3-a-side', starters: 3, maxSubs: 3, gk: false, rollingSubs: true },
  { value: 'football-2', label: 'Football 2-a-side', starters: 2, maxSubs: 2, gk: false, rollingSubs: true },
  { value: 'rugby-15', label: 'Rugby 15s', starters: 15, maxSubs: 8, gk: false, rollingSubs: false },
  { value: 'rugby-7', label: 'Rugby 7s', starters: 7, maxSubs: 5, gk: false, rollingSubs: false },
  { value: 'basketball', label: 'Basketball', starters: 5, maxSubs: 7, gk: false, rollingSubs: true },
  { value: 'hockey', label: 'Hockey (11-a-side)', starters: 11, maxSubs: 5, gk: false, rollingSubs: true },
]

export const formatByValue = (v: unknown) => FORMATS.find((f) => f.value === v) ?? null

/** The format a sport uses when the competition sets none. */
export function defaultFormat(sportSlug: string): LineupFormat {
  const s = String(sportSlug ?? '').toLowerCase()
  return s.includes('rugby')
    ? formatByValue('rugby-15')!
    : s.includes('basket')
      ? formatByValue('basketball')!
      : s.includes('hockey')
        ? formatByValue('hockey')!
        : formatByValue('football-11')!
}

export function resolveLineupFormat(formatValue: unknown, sportSlug: string): LineupFormat {
  return formatByValue(formatValue) ?? defaultFormat(sportSlug)
}
