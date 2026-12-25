/**
 * scoutingPermissions.ts
 * Dynamic resolver for the Admin Scouting Tier Permissions Global (`scouting-tier-permissions`),
 * strict co-branding validation (HTTPS URLs + PNG/JPG/WebP <= 1MB), and safeguarding linkage
 * ensuring paid Scout/Agent tiers NEVER bypass underage athlete protections.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { canViewMinorData } from './minorSafeguarding'

export type ScoutingTierKey = 'free' | 'pro' | 'enterprise'

export type ScoutingTierCapabilities = {
  tier: ScoutingTierKey
  accessAdvancedMetrics: boolean
  sideBySideCompare: boolean
  downloadCards: boolean
  coBrandCards: boolean
  whiteLabelMode: boolean
  exportRawStats: boolean
  requestCustomVideo: boolean
  /** 0 means unlimited */
  monthlyExportLimit: number
}

export const DEFAULT_SCOUTING_TIER_MATRIX: Record<ScoutingTierKey, ScoutingTierCapabilities> = {
  free: {
    tier: 'free',
    accessAdvancedMetrics: true,
    sideBySideCompare: false,
    downloadCards: true,
    coBrandCards: false,
    whiteLabelMode: false,
    exportRawStats: false,
    requestCustomVideo: false,
    monthlyExportLimit: 5,
  },
  pro: {
    tier: 'pro',
    accessAdvancedMetrics: true,
    sideBySideCompare: true,
    downloadCards: true,
    coBrandCards: true,
    whiteLabelMode: false,
    exportRawStats: true,
    requestCustomVideo: false,
    monthlyExportLimit: 50,
  },
  enterprise: {
    tier: 'enterprise',
    accessAdvancedMetrics: true,
    sideBySideCompare: true,
    downloadCards: true,
    coBrandCards: true,
    whiteLabelMode: true,
    exportRawStats: true,
    requestCustomVideo: true,
    monthlyExportLimit: 0,
  },
}

export function normalizeScoutingTier(raw: unknown): ScoutingTierKey {
  const s = String(raw ?? '').trim().toLowerCase()
  if (s === 'pro' || s === 'enterprise') return s
  return 'free'
}

export function resolveScoutingCapabilities(
  user: any,
  globalDoc?: Record<string, any> | null,
): ScoutingTierCapabilities {
  const roles: string[] = Array.isArray(user?.roles) ? user.roles : []
  const isStaffUser =
    user?.role === 'admin' ||
    user?.role === 'editor' ||
    roles.includes('admin') ||
    roles.includes('editor')

  if (isStaffUser) {
    return { ...DEFAULT_SCOUTING_TIER_MATRIX.enterprise, tier: 'enterprise' }
  }

  const tier = normalizeScoutingTier(user?.scoutingTier)
  const fallback = DEFAULT_SCOUTING_TIER_MATRIX[tier]
  const section = globalDoc?.[tier]

  if (!section || typeof section !== 'object') {
    return { ...fallback }
  }

  return {
    tier,
    accessAdvancedMetrics:
      typeof section.accessAdvancedMetrics === 'boolean'
        ? section.accessAdvancedMetrics
        : fallback.accessAdvancedMetrics,
    sideBySideCompare:
      typeof section.sideBySideCompare === 'boolean'
        ? section.sideBySideCompare
        : fallback.sideBySideCompare,
    downloadCards:
      typeof section.downloadCards === 'boolean' ? section.downloadCards : fallback.downloadCards,
    coBrandCards:
      typeof section.coBrandCards === 'boolean' ? section.coBrandCards : fallback.coBrandCards,
    whiteLabelMode:
      typeof section.whiteLabelMode === 'boolean' ? section.whiteLabelMode : fallback.whiteLabelMode,
    exportRawStats:
      typeof section.exportRawStats === 'boolean' ? section.exportRawStats : fallback.exportRawStats,
    requestCustomVideo:
      typeof section.requestCustomVideo === 'boolean'
        ? section.requestCustomVideo
        : fallback.requestCustomVideo,
    monthlyExportLimit:
      Number.isFinite(Number(section.monthlyExportLimit)) && Number(section.monthlyExportLimit) >= 0
        ? Math.floor(Number(section.monthlyExportLimit))
        : fallback.monthlyExportLimit,
  }
}

export const ALLOWED_BRAND_LOGO_MIMES: ReadonlySet<string> = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
])
export const MAX_BRAND_LOGO_BYTES = 1024 * 1024 // 1 MB

export function isValidBrandHttpsUrl(raw: unknown): boolean {
  const s = String(raw ?? '').trim()
  if (!s) return true // optional
  try {
    const u = new URL(s)
    if (u.protocol !== 'https:') return false
    const host = u.hostname.toLowerCase()
    if (!host || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export function validateBrandLogoMeta(file: { mimeType?: string | null; filesize?: number | null }): {
  ok: true
} | { ok: false; error: string } {
  const mime = String(file.mimeType ?? '').toLowerCase()
  if (!ALLOWED_BRAND_LOGO_MIMES.has(mime)) {
    return { ok: false, error: 'Brand logo must be PNG, JPG, or WebP.' }
  }
  const size = Number(file.filesize ?? 0)
  if (size > MAX_BRAND_LOGO_BYTES) {
    return { ok: false, error: 'Brand logo must be 1 MB or smaller.' }
  }
  return { ok: true }
}

/**
 * Commercial subscription tier NEVER bypasses underage athlete protections.
 * Requires verifiedPro === true AND existing minorSafeguarding authorization (canViewMinors + team scope).
 */
export function canCommercialUserViewMinorStats(
  user: any,
  opts?: { teamId?: string | number | null },
): boolean {
  if (!user) return false
  if (user.role === 'admin' || user.role === 'editor') return true
  if (user.verifiedPro !== true) return false
  return canViewMinorData(user, opts)
}

export function sanitizeBrandHandle(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/[^A-Za-z0-9._@-]/g, '')
    .slice(0, 40)
}
