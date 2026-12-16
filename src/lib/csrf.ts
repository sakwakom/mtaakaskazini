/**
 * csrf.ts
 * Cross-site write check for the API (used by the root middleware.ts).
 * Only a browser can be tricked into a CSRF request, and only because it attaches its cookies.
 * So a write is rejected only when it carries cookies AND comes from another site. Calls without
 * cookies (cron with a bearer secret, the CV webhook, curl) are never blocked.
 * Payload's login cookie is SameSite=Lax, which already stops most cross-site POSTs; this is the second layer.
 */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

export function isCrossSiteWrite(
  method: string,
  pathname: string,
  headers: Pick<Headers, 'get'>,
): boolean {
  if (SAFE_METHODS.has(method.toUpperCase())) return false
  if (!pathname.startsWith('/api/')) return false
  if (!headers.get('cookie')) return false

  const fetchSite = headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite === 'cross-site'

  // older browsers send only Origin
  const origin = headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host !== (headers.get('host') ?? '')
  } catch {
    return true
  }
}
