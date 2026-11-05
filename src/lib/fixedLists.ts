/**
 * fixedLists.ts
 * Fixed drop-down lists: match rounds (Gameweek 1 to 40, early and knockout rounds, play-offs, group
 * matchdays) and competition seasons (2018/19 to 2036/37 and calendar years). The stored value is the
 * same text as the label, so earlier entries that match stay valid. No imports.
 */
export const ROUND_VALUES: string[] = [
  ...Array.from({ length: 40 }, (_, i) => `Gameweek ${i + 1}`),
  'Preliminary round',
  'First round',
  'Second round',
  'Third round',
  'Fourth round',
  'Round of 64',
  'Round of 32',
  'Round of 16',
  'Quarter-final',
  'Semi-final',
  'Third-place play-off',
  'Final',
  'Play-off',
  'Promotion play-off',
  'Relegation play-off',
  ...Array.from({ length: 6 }, (_, i) => `Group stage, matchday ${i + 1}`),
]
export const ROUND_OPTIONS = ROUND_VALUES.map((v) => ({ label: v, value: v }))

const years = Array.from({ length: 19 }, (_, i) => 2036 - i)
export const SEASON_VALUES: string[] = years.flatMap((y) => [
  `${y}/${String((y + 1) % 100).padStart(2, '0')}`,
  String(y),
])
export const SEASON_OPTIONS = SEASON_VALUES.map((v) => ({ label: v, value: v }))
