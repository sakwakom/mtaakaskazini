/**
 * analytics.ts
 * Small helpers shared by the tracker, the /hit endpoint and the layout:
 *  - bot and device detection from the browser's user agent
 *  - traffic source (utm_source or referrer host)
 *  - strict patterns for the Google Analytics, Plausible, Clarity and Meta Pixel IDs
 *    (the IDs are placed into page scripts, so they must match these patterns exactly)
 *  - a simple in-memory rate limiter for the /hit endpoint
 */

export const BOT =
  /bot|crawl|spider|slurp|headless|lighthouse|pingdom|monitor|preview|facebookexternalhit|curl|wget|python-requests/i

export const isBot = (ua: string) => !ua || BOT.test(ua)

export function deviceOf(ua: string): 'mobile' | 'tablet' | 'desktop' {
  if (/ipad|tablet|kindle|silk/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)))
    return 'tablet'
  if (/mobi|iphone|ipod|android/i.test(ua)) return 'mobile'
  return 'desktop'
}

/** utm_source wins; otherwise the referrer's host. Returns '' for direct and internal visits. */
export function sourceOf(referrer: string, utm: string, siteHost: string): string {
  const u = utm
    .trim()
    .toLowerCase()
    .slice(0, 60)
    .replace(/[^a-z0-9._ -]/g, '')
  if (u) return u
  try {
    const h = new URL(referrer).hostname.replace(/^www\./, '')
    return !h || h === siteHost.replace(/^www\./, '') ? '' : h
  } catch {
    return ''
  }
}

export const GA4_RE = /^G-[A-Z0-9]{4,14}$/
export const DOMAIN_RE = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i
export const CLARITY_RE = /^[a-z0-9]{6,16}$/i
export const META_RE = /^\d{10,20}$/

/** Returns the trimmed value if it matches the pattern, otherwise null. */
export function cleanId(v: unknown, re: RegExp): string | null {
  const s = String(v ?? '').trim()
  return re.test(s) ? s : null
}

const hits = new Map<string, { n: number; t: number }>()

/** True when this key has made too many requests in the window (best effort, per server). */
export function rateLimited(key: string, max = 120, windowMs = 60_000): boolean {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v.t > windowMs) hits.delete(k)
  const h = hits.get(key)
  if (!h || now - h.t > windowMs) {
    hits.set(key, { n: 1, t: now })
    return false
  }
  h.n++
  return h.n > max
}
