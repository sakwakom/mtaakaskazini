/**
 * embeds.ts
 * The allow-list for external embeds (Datawrapper, Flourish, Tableau, YouTube, X,
 * Instagram...). An address must be https and on this list. It is checked in the admin
 * when saving, and again when the page renders. Nothing outside the list can be framed.
 */

type Rule = { host: string; path?: string }

const ALLOWED: Rule[] = [
  { host: 'datawrapper.dwcdn.net' },
  { host: 'www.datawrapper.de' },
  { host: 'flo.uri.sh' },
  { host: 'public.flourish.studio' },
  { host: 'public.tableau.com' },
  { host: 'e.infogram.com' },
  { host: 'lookerstudio.google.com', path: '/embed/' },
  { host: 'docs.google.com', path: '/spreadsheets/d/e/' },
  { host: 'docs.google.com', path: '/presentation/d/e/' },
  { host: 'www.google.com', path: '/maps/embed' },
  { host: 'www.openstreetmap.org', path: '/export/embed.html' },
  { host: 'www.youtube-nocookie.com', path: '/embed/' },
  { host: 'www.youtube.com', path: '/embed/' },
  { host: 'player.vimeo.com', path: '/video/' },
  { host: 'open.spotify.com', path: '/embed/' },
  { host: 'w.soundcloud.com', path: '/player/' },
  { host: 'platform.twitter.com', path: '/embed/' },
  { host: 'www.instagram.com', path: '/p/' },
  { host: 'www.instagram.com', path: '/reel/' },
  { host: 'www.tiktok.com', path: '/embed/' },
]

export function isAllowedEmbed(raw: string): boolean {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:') return false
    return ALLOWED.some((r) => u.hostname === r.host && (!r.path || u.pathname.startsWith(r.path)))
  } catch {
    return false
  }
}

export const allowedHosts = () => [...new Set(ALLOWED.map((r) => r.host))]
