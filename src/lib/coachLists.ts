/**
 * coachLists.ts
 * Shared option lists for coaches: the role a person holds at a team and why a stint ended. No
 * imports, so collections, pages and the coach maths can all use it. The stored values must match
 * the options on the Coach stints collection. HEAD_ROLES are the roles that occupy the head
 * coach slot of a team (a team has one at a time).
 */
export type Option = { label: string; value: string }

export const COACH_ROLES: Option[] = [
  { label: 'Head coach', value: 'head-coach' },
  { label: 'Caretaker (interim) head coach', value: 'caretaker' },
  { label: 'Assistant coach', value: 'assistant' },
]

export const END_REASONS: Option[] = [
  { label: 'Dismissed (sacked)', value: 'dismissed' },
  { label: 'Resigned', value: 'resigned' },
  { label: 'Mutual consent', value: 'mutual-consent' },
  { label: 'Contract ended or not renewed', value: 'contract-ended' },
  { label: 'Left for another job', value: 'moved' },
  { label: 'Interim spell ended', value: 'interim-ended' },
  { label: 'Other', value: 'other' },
]

export const HEAD_ROLES: string[] = ['head-coach', 'caretaker']

export const labelOf = (list: Option[], v: unknown) => list.find((x) => x.value === v)?.label ?? ''
