/**
 * requestIp.ts
 * Extracts the client IP for rate limiting without blindly trusting the leftmost
 * client-spoofable x-forwarded-for hop.
 *
 * When deployed behind N trusted reverse proxies (set TRUSTED_PROXY_COUNT=1 or 2),
 * reads the rightmost non-proxy hop from x-forwarded-for, or cf-connecting-ip when
 * present from Cloudflare. Falls back to x-real-ip, then 'local'.
 */
export function getClientIp(headers?: Pick<Headers, 'get'> | null): string {
  if (!headers || typeof headers.get !== 'function') return 'local'

  const cfIp = headers.get('cf-connecting-ip')?.trim()
  if (cfIp) return cfIp

  const realIp = headers.get('x-real-ip')?.trim()
  const xff = headers.get('x-forwarded-for')
  if (xff) {
    const hops = xff
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (hops.length > 0) {
      const trustedHops = Math.max(1, Number(process.env.TRUSTED_PROXY_COUNT || 1) || 1)
      const idx = Math.max(0, hops.length - trustedHops)
      return hops[idx] || realIp || 'local'
    }
  }

  return realIp || 'local'
}
