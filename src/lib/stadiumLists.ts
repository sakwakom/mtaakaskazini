/**
 * stadiumLists.ts
 * Shared option lists for stadiums: ownership (public or private) and the type of managing
 * authority. No imports, so pages and tables can all use it. The stored values must match the
 * options on the Stadiums collection.
 */
export type Option = { label: string; value: string }

export const OWNERSHIP: Option[] = [
  { label: 'Public', value: 'public' },
  { label: 'Private', value: 'private' },
]

export const AUTHORITY_TYPES: Option[] = [
  { label: 'County government', value: 'county-government' },
  { label: 'National government', value: 'national-government' },
  { label: 'Government Body', value: 'government-body' },
  { label: 'Public school', value: 'public-school' },
  { label: 'Private owner', value: 'private-owner' },
]

export const labelOf = (list: Option[], v: unknown) => list.find((x) => x.value === v)?.label ?? ''

