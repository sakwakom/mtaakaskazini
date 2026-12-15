/**
 * site.ts
 * The site's name, tagline and public address, defined once. Imported by the header, footer,
 * page titles, emails, calendar files, charts and the SEO helpers. NEXT_PUBLIC_SITE_URL must
 * be set in production; non-production builds and local previews fall back to localhost:3000.
 */
export const SITE_NAME = 'Kaskazini Intel'
export const TAGLINE = 'The True North for Insights'

const DEV_FALLBACK_URL = 'http://localhost:3000'

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/$/, '')
  if (raw) return raw
  const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
  if (process.env.NODE_ENV === 'production' && !isBuild) {
    console.warn('[site] NEXT_PUBLIC_SITE_URL is unset in production; falling back to localhost.')
  }
  return DEV_FALLBACK_URL
}

export const SITE_URL = getSiteUrl()

/** Turns a path ("/jobs") into a full address. Full addresses are returned unchanged. */
export const absUrl = (path: string) =>
  /^https?:\/\//i.test(path) ? path : `${getSiteUrl()}${path.startsWith('/') ? '' : '/'}${path}`
