/**
 * social.ts
 * Turns the social fields on a user (X/Twitter handle, LinkedIn, Facebook, Bluesky) into
 * safe links. Handles are validated with strict patterns and links must be https on the
 * right website, so nothing unexpected (such as a javascript: link) can ever be rendered.
 */
export type SocialUser = {
  twitter?: string | null
  linkedin?: string | null
  facebook?: string | null
  bluesky?: string | null
}

export const TWITTER_RE = /^[A-Za-z0-9_]{1,15}$/
export const BSKY_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i

export const twitterHandle = (v: unknown) =>
  String(v ?? '')
    .trim()
    .replace(/^https?:\/\/(www\.)?(x|twitter)\.com\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0]

export const blueskyHandle = (v: unknown) =>
  String(v ?? '')
    .trim()
    .replace(/^https?:\/\/bsky\.app\/profile\//i, '')
    .replace(/^@/, '')
    .split(/[/?#]/)[0]

/** Returns the address if it is https on one of the allowed websites, otherwise null. */
export function httpsOn(v: unknown, hosts: string[]): string | null {
  try {
    const u = new URL(String(v ?? '').trim())
    if (u.protocol !== 'https:') return null
    return hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)) ? u.toString() : null
  } catch {
    return null
  }
}

export function socialLinks(u: SocialUser) {
  const out: { key: string; label: string; short: string; href: string }[] = []
  const tw = twitterHandle(u.twitter)
  if (TWITTER_RE.test(tw))
    out.push({ key: 'x', label: 'X (Twitter)', short: 'X', href: `https://x.com/${tw}` })
  const li = httpsOn(u.linkedin, ['linkedin.com'])
  if (li) out.push({ key: 'linkedin', label: 'LinkedIn', short: 'in', href: li })
  const fb = httpsOn(u.facebook, ['facebook.com', 'fb.com'])
  if (fb) out.push({ key: 'facebook', label: 'Facebook', short: 'f', href: fb })
  const bs = blueskyHandle(u.bluesky)
  if (BSKY_RE.test(bs))
    out.push({
      key: 'bluesky',
      label: 'Bluesky',
      short: 'Bsky',
      href: `https://bsky.app/profile/${bs}`,
    })
  return out
}
