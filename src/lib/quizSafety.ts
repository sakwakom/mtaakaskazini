/**
 * quizSafety.ts
 * Neutral Age-Band Gate & Zero-PII Safe Play rules (COPPA under-13 floor + Kenyan 13-17 minor tier).
 * Integrates cleanly with existing minorSafeguarding.ts rules.
 */

export type AgeBand = 'under13' | '13-17' | '18+'

const ADJECTIVES = ['Swift', 'Bold', 'Clever', 'Golden', 'Steady', 'Bright', 'Keen', 'Mighty']
const ANIMALS = ['Cheetah', 'Simba', 'Flamingo', 'Eagle', 'Oryx', 'Rhino', 'Kudu', 'Zebra']

/**
 * Classifies a user's birth year neutrally without leaking eligibility warnings.
 * Returns null if birthYear is missing or outside plausible range.
 */
export function resolveAgeBand(birthYear: unknown, now: Date = new Date()): AgeBand | null {
  const y = Number(birthYear)
  const currentYear = now.getUTCFullYear()
  if (!Number.isInteger(y) || y < 1910 || y > currentYear) return null
  const age = currentYear - y
  if (age < 13) return 'under13'
  if (age < 18) return '13-17'
  return '18+'
}

/**
 * Generates a zero-PII friendly nickname for Guest / Safe Play mode (e.g. "Swift Cheetah #42").
 */
export function generateSafePlayNickname(seed?: number): string {
  const n = Number.isFinite(Number(seed)) ? Math.abs(Math.floor(Number(seed))) : Math.floor(Math.random() * 10000)
  const adj = ADJECTIVES[n % ADJECTIVES.length]
  const animal = ANIMALS[Math.floor(n / ADJECTIVES.length) % ANIMALS.length]
  const tag = (n % 90) + 10
  return `${adj} ${animal} #${tag}`
}

export function isMinorAgeBand(band?: AgeBand | string | null): boolean {
  return band === 'under13' || band === '13-17'
}

/**
 * Only non-minor players (or guardian-verified players with explicit opt-in) may appear on
 * public sitewide leaderboards or 1v1 Elo standings.
 */
export function canAppearOnPublicLeaderboard(player: {
  isMinor?: boolean | null
  ageBand?: string | null
  guardianVerified?: boolean | null
  publicLeaderboardOptIn?: boolean | null
}): boolean {
  const minor = Boolean(player.isMinor) || isMinorAgeBand(player.ageBand)
  if (minor) {
    return Boolean(player.guardianVerified) && player.publicLeaderboardOptIn === true
  }
  return player.publicLeaderboardOptIn !== false
}

/**
 * Under-13 players can NEVER hold prize/1v1-challenge eligibility without verified guardian consent;
 * unverified 13-17 players are likewise restricted to Safe Play mode.
 */
export function canParticipateInCompetitiveOrPrize(player: {
  isMinor?: boolean | null
  ageBand?: string | null
  guardianVerified?: boolean | null
}): boolean {
  const minor = Boolean(player.isMinor) || isMinorAgeBand(player.ageBand)
  if (!minor) return true
  return Boolean(player.guardianVerified)
}

/**
 * Safe default flags written to `quiz-players` at registration time.
 * Always forces `publicLeaderboardOptIn: false` for any minor.
 */
export function derivePlayerSafetyDefaults(ageBand: AgeBand | null, hasVerifiedGuardianTeam = false): {
  isMinor: boolean
  publicLeaderboardOptIn: boolean
  guardianVerified: boolean
  routeToSafePlay: boolean
} {
  if (ageBand === 'under13') {
    return {
      isMinor: true,
      publicLeaderboardOptIn: false,
      guardianVerified: false,
      routeToSafePlay: true,
    }
  }
  if (ageBand === '13-17') {
    return {
      isMinor: true,
      publicLeaderboardOptIn: false,
      guardianVerified: hasVerifiedGuardianTeam,
      routeToSafePlay: !hasVerifiedGuardianTeam,
    }
  }
  return {
    isMinor: false,
    publicLeaderboardOptIn: true,
    guardianVerified: false,
    routeToSafePlay: false,
  }
}
