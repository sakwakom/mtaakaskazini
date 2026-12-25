/**
 * requestSecurity.ts
 * Pure request-path security helpers used by Next.js middleware.
 */

const ADMIN_PATH = '/Kaskazini'

/**
 * Returns true if the URL pathname contains any hidden dot-file/folder segment
 * (e.g. /.env, /.git/config, /uploads/.htaccess), except /.well-known/ which is
 * required for ACME/TLS validation, security.txt, and app-link manifests.
 */
export function isHiddenDotfilePath(pathname: string): boolean {
  let decoded = pathname
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    // Fall back to raw pathname if malformed percent-encoding is sent
  }
  const normalized = decoded.replace(/\\/g, '/')
  const segments = normalized.split('/').filter(Boolean)
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i]
    if (i === 0 && seg === '.well-known') return false
    if (seg.startsWith('.')) return true
  }
  return false
}

/**
 * Matches the custom Payload CMS admin route (and subpaths) without exposing it in robots.txt.
 */
export function isAdminPanelPath(pathname: string): boolean {
  return pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`)
}
