/**
 * site.ts
 * The site's name, tagline and public address, defined once. Imported by the header, footer,
 * page titles, emails, calendar files, charts and the SEO helpers. SITE_URL comes from
 * NEXT_PUBLIC_SITE_URL (set it to the real address before launch). No imports, so the admin
 * config can use it too.
 */
export const SITE_NAME = 'Kaskazini Intel'
export const TAGLINE = 'The True North for Insights'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(
  /\/$/,
  '',
)

/** Turns a path ("/jobs") into a full address. Full addresses are returned unchanged. */
export const absUrl = (path: string) =>
  /^https?:\/\//i.test(path) ? path : `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`
