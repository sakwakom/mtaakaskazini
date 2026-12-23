/* eslint-disable @typescript-eslint/no-explicit-any */
import { isEditorOrAdmin, isStaff } from '../../access/roles'

export const MINOR_AGE_THRESHOLD = 18

export const AGE_GROUP_OPTIONS = [
  { label: 'Senior', value: 'senior' },
  { label: 'U23', value: 'u23' },
  { label: 'U21', value: 'u21' },
  { label: 'U18 (Minor / Protected)', value: 'u18' },
  { label: 'U17 (Minor / Protected)', value: 'u17' },
  { label: 'U16 (Minor / Protected)', value: 'u16' },
  { label: 'U15 (Minor / Protected)', value: 'u15' },
  { label: 'U13 (Minor / Protected)', value: 'u13' },
  { label: 'U11 (Minor / Protected)', value: 'u11' },
  { label: 'School / Academy (Minor / Protected)', value: 'school' },
] as const

export type AgeGroupValue = (typeof AGE_GROUP_OPTIONS)[number]['value']

export const YOUTH_AGE_GROUPS: ReadonlySet<string> = new Set([
  'u18',
  'u17',
  'u16',
  'u15',
  'u14',
  'u13',
  'u12',
  'u11',
  'u10',
  'school',
])

const idOf = (v: unknown): string | number | null =>
  v && typeof v === 'object' ? ((v as any).id ?? (v as any).value ?? null) : ((v as any) ?? null)

/**
 * Returns YYYY-MM-DD for the exact 18th-birthday cutoff date.
 * Any player with `dateOfBirth` strictly after this date is under 18.
 */
export function getMinorCutoffIso(now: Date = new Date()): string {
  const cutoff = new Date(
    Date.UTC(now.getUTCFullYear() - MINOR_AGE_THRESHOLD, now.getUTCMonth(), now.getUTCDate()),
  )
  return cutoff.toISOString().slice(0, 10)
}

/**
 * Returns true if the given date of birth makes the person strictly under 18
 * as of `now` (UTC calendar date comparison). Returns false for missing/invalid DOB.
 */
export function isMinorByDob(
  dateOfBirth: string | Date | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!dateOfBirth) return false
  const d = dateOfBirth instanceof Date ? dateOfBirth : new Date(String(dateOfBirth))
  if (Number.isNaN(d.getTime())) return false

  let age = now.getUTCFullYear() - d.getUTCFullYear()
  const monthDiff = now.getUTCMonth() - d.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < d.getUTCDate())) {
    age -= 1
  }
  return age < MINOR_AGE_THRESHOLD
}

export function isYouthAgeGroup(ageGroup: unknown): boolean {
  if (!ageGroup) return false
  return YOUTH_AGE_GROUPS.has(String(ageGroup).trim().toLowerCase())
}

export function isYouthTeam(
  team: { isYouth?: boolean | null; ageGroup?: string | null } | null | undefined,
): boolean {
  if (!team || typeof team !== 'object') return false
  return Boolean(team.isYouth) || isYouthAgeGroup(team.ageGroup)
}

export function isMinorPlayer(
  player:
    | {
        isMinor?: boolean | null
        dateOfBirth?: string | Date | null
        team?: { isYouth?: boolean | null; ageGroup?: string | null } | string | number | null
      }
    | null
    | undefined,
  now: Date = new Date(),
): boolean {
  if (!player) return false
  if (player.isMinor === true) return true
  if (isMinorByDob(player.dateOfBirth, now)) return true
  if (player.team && typeof player.team === 'object' && isYouthTeam(player.team)) return true
  return false
}

/**
 * Strictly internal access check for under-18 player records.
 * Unauthenticated/public users are ALWAYS denied.
 * Staff/Editors/Admins have internal access.
 * External authorized persons must hold `canViewMinors === true` (granted strictly
 * via an accepted, email-bound invite link in the app). If `authorizedMinorTeams`
 * is non-empty, access is scoped strictly to those team IDs.
 */
export function canViewMinorData(
  user: any,
  opts?: { teamId?: string | number | null },
): boolean {
  if (!user) return false
  if (isEditorOrAdmin(user) || isStaff(user)) return true
  if (user.canViewMinors !== true) return false

  const authorizedTeams: (string | number)[] = Array.isArray(user.authorizedMinorTeams)
    ? user.authorizedMinorTeams.map(idOf).filter((x: string | number | null): x is string | number => x != null)
    : []

  if (authorizedTeams.length === 0) return true
  if (opts?.teamId == null) return false
  const target = String(idOf(opts.teamId))
  return authorizedTeams.some((t) => String(t) === target)
}

/**
 * Builds a Payload `where` filter that hides all under-18 players from public
 * / unauthorized queries (both flagged minors and DOB < 18).
 */
export function buildPublicSquadPlayerWhere(now: Date = new Date()): Record<string, any> {
  const cutoff = getMinorCutoffIso(now)
  return {
    and: [
      { isMinor: { not_equals: true } },
      {
        or: [
          { dateOfBirth: { exists: false } },
          { dateOfBirth: { less_than_equal: `${cutoff}T23:59:59.999Z` } },
        ],
      },
    ],
  }
}

/**
 * Builds the Payload `access.read` result for `squad-players`.
 * Enforces that under-18 player data is NEVER publicly accessible.
 */
export function squadPlayerReadAccess(user: any, now: Date = new Date()): boolean | Record<string, any> {
  if (isEditorOrAdmin(user) || isStaff(user)) return true
  const publicOnly = buildPublicSquadPlayerWhere(now)
  if (!user || user.canViewMinors !== true) {
    return publicOnly
  }
  const authorizedTeams: (string | number)[] = Array.isArray(user.authorizedMinorTeams)
    ? user.authorizedMinorTeams.map(idOf).filter((x: string | number | null): x is string | number => x != null)
    : []
  if (authorizedTeams.length === 0) return true
  return {
    or: [publicOnly, { team: { in: authorizedTeams } }],
  }
}

/**
 * Returns true if a match's public insights/events must hide individual player identities.
 */
export function shouldAnonymizeMatchMinors(
  ctx: {
    competition?: { anonymizeMinorsPublic?: boolean | null; ageGroup?: string | null } | null
    homeTeam?: { isYouth?: boolean | null; ageGroup?: string | null } | null
    awayTeam?: { isYouth?: boolean | null; ageGroup?: string | null } | null
    players?: Array<{ isMinor?: boolean | null; dateOfBirth?: string | Date | null }> | null
  },
  now: Date = new Date(),
): boolean {
  if (ctx.competition?.anonymizeMinorsPublic) return true
  if (isYouthAgeGroup(ctx.competition?.ageGroup)) return true
  if (isYouthTeam(ctx.homeTeam)) return true
  if (isYouthTeam(ctx.awayTeam)) return true
  if (Array.isArray(ctx.players) && ctx.players.some((p) => isMinorPlayer(p, now))) return true
  return false
}

export function isValidInviteEmail(raw: unknown): boolean {
  const email = String(raw ?? '').trim().toLowerCase()
  if (!email || email.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * Validates that an invite authorizing under-18 player access is strictly email-bound.
 */
export function validateMinorInviteRequirement(input: {
  canViewMinors?: boolean | null
  invitedEmail?: string | null
  requireEmailAlways?: boolean
}): { ok: true } | { ok: false; error: string } {
  const email = String(input.invitedEmail ?? '').trim().toLowerCase()
  if ((input.canViewMinors || input.requireEmailAlways) && !email) {
    return {
      ok: false,
      error: 'An invited email address is required when granting access to under-18 player data.',
    }
  }
  if (email && !isValidInviteEmail(email)) {
    return { ok: false, error: 'Enter a valid invited email address.' }
  }
  return { ok: true }
}

/**
 * Redacts personal identifiers for an under-18 player if somehow passed into a public serializer.
 */
export function redactMinorForPublic<T extends Record<string, any>>(
  player: T,
  now: Date = new Date(),
): T | null {
  if (isMinorPlayer(player, now)) return null
  return player
}
