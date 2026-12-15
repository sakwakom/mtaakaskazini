const DEFAULT_ALLOWED_VIDEO_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'vimeo.com',
  'player.vimeo.com',
  'res.cloudinary.com',
  'cloudinary.com',
  'storage.googleapis.com',
  's3.amazonaws.com',
]

function isPrivateOrLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '::1' ||
    host === '0.0.0.0' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4Match) {
    const [, aStr, bStr] = ipv4Match
    const a = Number(aStr)
    const b = Number(bStr)
    if (a === 127 || a === 10 || a === 0) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
  }

  return false
}

function getAllowedVideoHosts(): Set<string> {
  const allowed = new Set(DEFAULT_ALLOWED_VIDEO_HOSTS)
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  if (siteUrl) {
    try {
      const parsed = new URL(siteUrl)
      if (parsed.hostname) allowed.add(parsed.hostname.toLowerCase())
    } catch {
      // ignore malformed NEXT_PUBLIC_SITE_URL
    }
  }
  const extra = process.env.ALLOWED_VIDEO_HOSTS || ''
  for (const part of extra.split(',')) {
    const clean = part.trim().toLowerCase()
    if (clean) allowed.add(clean)
  }
  return allowed
}

function hostMatchesAllowlist(hostname: string, allowlist: Set<string>): boolean {
  const h = hostname.toLowerCase()
  if (allowlist.has(h)) return true
  for (const allowed of allowlist) {
    if (allowed.startsWith('*.') && h.endsWith(allowed.slice(1))) return true
  }
  return false
}

export function validateFilmUrl(
  rawUrl: unknown,
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = String(rawUrl ?? '').trim()
  if (!trimmed) {
    return { ok: false, error: 'filmUrl cannot be empty.' }
  }
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return { ok: false, error: 'filmUrl must be a valid URL.' }
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'filmUrl must use the https: scheme.' }
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'filmUrl must not embed credentials.' }
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return { ok: false, error: 'filmUrl cannot point to localhost or private network addresses.' }
  }

  const allowedHosts = getAllowedVideoHosts()
  if (!hostMatchesAllowlist(parsed.hostname, allowedHosts)) {
    return {
      ok: false,
      error: `Video host "${parsed.hostname}" is not in the approved video host allowlist.`,
    }
  }

  return { ok: true, url: parsed.toString() }
}
