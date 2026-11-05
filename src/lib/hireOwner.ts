/**
 * hireOwner.ts
 * Whether a match's venue hire is free: the match is ticked "Free use of this ground", or the home
 * team is one of the stadium's owner teams (Owner teams, and the older single Owner team). A
 * neutral match is never free this way. Read when a page is drawn, so changing a ground's owners
 * also corrects matches saved earlier. No imports.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export function ownerFree(m: any, st: any): boolean {
  if (m?.freeVenueUse === true) return true
  const home = idOf(m?.homeTeam)
  if (!home || m?.isNeutral === true || !st) return false
  const owners = [st.ownerTeam, ...(Array.isArray(st.ownerTeams) ? st.ownerTeams : [])]
    .map(idOf)
    .filter(Boolean)
  return owners.some((o) => String(o) === String(home))
}
