/**
 * coachLicences.ts
 * Pure maths (no database) for the coaches table. rowsOf() turns coaches and their stints into one
 * row per coach: the CURRENT CLUBS (every open stint, a stint with no end date, head roles first),
 * whether the coach is UNATTACHED (no open stint), the sport and gender of those clubs, and the
 * highest valid licence (see lib/licences.ts; CAF and UEFA licences are parallel and share tiers;
 * an all-expired set returns the highest expired one, marked expired). filterRows() applies the
 * licence TIER, club status, sport, gender and name filters: "that tier or higher", or exactly
 * that tier, so equivalent licences (CAF A and UEFA A) are treated alike. byLicence() counts the
 * coaches per highest valid tier, split into attached and unattached. Dates are day-only, read in
 * Nairobi time, the same way the Coach stints collection reads them.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { COACH_ROLES, HEAD_ROLES, labelOf } from './coachLists'
import {
  TIERS,
  TIER_LABEL,
  heldLicences,
  highestLicence,
  topTierLabel,
  type HeldLicence,
} from './licences'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export type Club = {
  teamId: number
  team: string
  sportId: string | null
  sport: string
  gender: 'men' | 'women' | null
  role: string
  roleLabel: string
  head: boolean
}

export type CoachRow = {
  id: number
  name: string
  gender: string | null
  nationality: string
  clubs: Club[] // empty = unattached
  unattached: boolean
  held: HeldLicence[]
  highest: HeldLicence | null
  highestLabel: string // every licence at the highest valid tier, e.g. "CAF A / UEFA A"
}

const ROLE_ORDER = ['head-coach', 'caretaker', 'assistant']

/** coaches from the coaches collection; stints read at depth 2 (team as an object, with its sport). */
export function rowsOf(coaches: any[], stints: any[]): CoachRow[] {
  const open = new Map<string, Club[]>()
  for (const s of stints) {
    if (s.endDate) continue // an ended stint is not a current club
    const cid = String(idOf(s.coach))
    const t = s.team && typeof s.team === 'object' ? s.team : null
    if (!t) continue
    const sid = idOf(t.sport)
    const club: Club = {
      teamId: t.id,
      team: String(t.name),
      sportId: sid != null ? String(sid) : null,
      sport: t.sport && typeof t.sport === 'object' ? String(t.sport.name ?? '') : '',
      gender: t.gender === 'men' || t.gender === 'women' ? t.gender : null,
      role: String(s.role ?? ''),
      roleLabel: labelOf(COACH_ROLES, s.role),
      head: HEAD_ROLES.includes(String(s.role)),
    }
    open.set(cid, [...(open.get(cid) ?? []), club])
  }
  return coaches.map((c) => {
    const clubs = (open.get(String(c.id)) ?? []).sort(
      (a, b) =>
        ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role) || a.team.localeCompare(b.team),
    )
    const held = heldLicences(c)
    return {
      id: c.id,
      name: String(c.name),
      gender: c.gender ?? null,
      nationality: String(c.nationality ?? '').trim(),
      clubs,
      unattached: clubs.length === 0,
      held,
      highest: highestLicence(c),
      highestLabel: topTierLabel(held),
    }
  })
}

export type Filters = {
  tier?: number // 1 to 5
  exact?: boolean // the highest valid tier is exactly this one, not this one or higher
  club?: 'attached' | 'unattached'
  sportId?: string
  gender?: 'men' | 'women'
  q?: string
}

/** The tier a coach counts at for the level filter: the highest VALID licence's tier, else -1 (none valid). */
const validTier = (r: CoachRow) => {
  const v = r.held.find((h) => !h.expired)
  return v ? v.tier : -1
}

export function filterRows(rows: CoachRow[], f: Filters): CoachRow[] {
  const q = (f.q ?? '').trim().toLowerCase()
  return rows.filter((r) => {
    if (q && !r.name.toLowerCase().includes(q)) return false
    if (f.club === 'attached' && r.unattached) return false
    if (f.club === 'unattached' && !r.unattached) return false
    if (f.sportId && !r.clubs.some((c) => c.sportId === f.sportId)) return false
    if (f.gender && !r.clubs.some((c) => c.gender === f.gender)) return false
    if (f.tier !== undefined) {
      const have = validTier(r)
      if (have < 0) return false
      if (f.exact ? have !== f.tier : have < f.tier) return false
    }
    return true
  })
}

export function sortRows(rows: CoachRow[], by: 'licence' | 'name' | 'club'): CoachRow[] {
  const clubName = (r: CoachRow) => r.clubs[0]?.team ?? '\uffff' // unattached last
  const score = (r: CoachRow) => (r.highest ? (r.highest.expired ? -0.5 : r.highest.tier) : -1)
  return [...rows].sort((a, b) => {
    if (by === 'name') return a.name.localeCompare(b.name)
    if (by === 'club') return clubName(a).localeCompare(clubName(b)) || a.name.localeCompare(b.name)
    return score(b) - score(a) || a.name.localeCompare(b.name)
  })
}

export type TierCount = {
  tier: number
  label: string
  attached: number
  unattached: number
  total: number
}

/** How many coaches have each tier as their highest VALID one, split into attached and unattached. */
export function byTier(rows: CoachRow[]): {
  counts: TierCount[]
  none: { attached: number; unattached: number; total: number } // no valid licence on record
} {
  const counts: TierCount[] = [...TIERS, { tier: 0, label: TIER_LABEL[0] }].map((t) => ({
    tier: t.tier,
    label: t.label,
    attached: 0,
    unattached: 0,
    total: 0,
  }))
  const none = { attached: 0, unattached: 0, total: 0 }
  for (const r of rows) {
    const v = r.held.find((h) => !h.expired)
    const slot = v ? counts.find((c) => c.tier === v.tier) : null
    const target = slot ?? none
    if (r.unattached) target.unattached++
    else target.attached++
    target.total++
  }
  return { counts: counts.filter((c) => c.total > 0), none }
}
