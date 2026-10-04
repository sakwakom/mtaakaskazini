/**
 * embeds.ts
 * The allow-list for external embeds (Datawrapper, Flourish, Tableau, YouTube...).
 * Editors paste only an https address, and it must be on this list. This is checked
 * twice: when saving in the admin, and again when the page renders. Nothing outside
 * the list can ever be framed on the site.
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
