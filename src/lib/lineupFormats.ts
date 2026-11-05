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
}

export const FORMATS: LineupFormat[] = [
  { value: 'football-11', label: 'Football 11-a-side', starters: 11, maxSubs: 12, gk: true },
  { value: 'football-5', label: 'Football 5-a-side', starters: 5, maxSubs: 5, gk: true },
  { value: 'rugby-15', label: 'Rugby 15s', starters: 15, maxSubs: 8, gk: false },
  { value: 'rugby-7', label: 'Rugby 7s', starters: 7, maxSubs: 5, gk: false },
  { value: 'basketball', label: 'Basketball', starters: 5, maxSubs: 7, gk: false },
  { value: 'hockey', label: 'Hockey (11-a-side)', starters: 11, maxSubs: 5, gk: false },
]

export const formatByValue = (v: unknown) => FORMATS.find((f) => f.value === v) ?? null

/** The format a sport uses when the competition sets none. */
export function defaultFormat(sportSlug: string): LineupFormat {
  const s = String(sportSlug ?? '').toLowerCase()
  return s.includes('rugby')
    ? FORMATS[2]
    : s.includes('basket')
      ? FORMATS[4]
      : s.includes('hockey')
        ? FORMATS[5]
        : FORMATS[0]
}
