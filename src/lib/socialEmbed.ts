/**
 * socialEmbed.ts
 * Turns a link an editor pastes (a YouTube watch link, an X post, an Instagram post,
 * a Spotify episode...) into the safe embed address for that service.
 * Returns null for anything unrecognised, so only known services can ever be framed.
 * Every result is re-checked against the allow-list in embeds.ts.
 */
import { isAllowedEmbed } from './embeds'

export type ResolvedEmbed = { src: string; height: number; provider: string }

const YT_ID = /^[\w-]{11}$/
const DIGITS = /^\d+$/
const SLUG = /^[\w-]+$/

function finish(r: ResolvedEmbed): ResolvedEmbed | null {
  return isAllowedEmbed(r.src) ? r : null
}

export function resolveEmbed(raw: string): ResolvedEmbed | null {
  let u: URL
  try {
    u = new URL(raw.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'https:') return null

  const host = u.hostname.replace(/^(www|m|mobile)\./, '')
  const parts = u.pathname.split('/').filter(Boolean)

  // YouTube
  if (host === 'youtube.com') {
    let id = u.searchParams.get('v')
    if (!id && ['shorts', 'live', 'embed'].includes(parts[0])) id = parts[1]
    if (id && YT_ID.test(id))
      return finish({
        src: `https://www.youtube-nocookie.com/embed/${id}`,
        height: 420,
        provider: 'YouTube',
      })
  }
  if (host === 'youtu.be' && YT_ID.test(parts[0] ?? '')) {
    return finish({
      src: `https://www.youtube-nocookie.com/embed/${parts[0]}`,
      height: 420,
      provider: 'YouTube',
    })
  }

  // Vimeo
  if (host === 'vimeo.com' && DIGITS.test(parts[0] ?? '')) {
    return finish({
      src: `https://player.vimeo.com/video/${parts[0]}`,
      height: 420,
      provider: 'Vimeo',
    })
  }

  // X (Twitter) post
  if (
    (host === 'x.com' || host === 'twitter.com') &&
    parts[1] === 'status' &&
    DIGITS.test(parts[2] ?? '')
  ) {
    return finish({
      src: `https://platform.twitter.com/embed/Tweet.html?id=${parts[2]}`,
      height: 560,
      provider: 'X',
    })
  }

  // Instagram post or reel
  if (host === 'instagram.com') {
    const i = parts.findIndex((p) => p === 'p' || p === 'reel' || p === 'tv')
    const code = i >= 0 ? parts[i + 1] : undefined
    if (code && SLUG.test(code)) {
      const kind = parts[i] === 'reel' ? 'reel' : 'p'
      return finish({
        src: `https://www.instagram.com/${kind}/${code}/embed`,
        height: 640,
        provider: 'Instagram',
      })
    }
  }

  // TikTok video
  if (host === 'tiktok.com' && parts[1] === 'video' && DIGITS.test(parts[2] ?? '')) {
    return finish({
      src: `https://www.tiktok.com/embed/v2/${parts[2]}`,
      height: 740,
      provider: 'TikTok',
    })
  }

  // Spotify (podcast episodes, shows, tracks, albums, playlists)
  if (host === 'open.spotify.com') {
    const kinds = ['episode', 'show', 'track', 'album', 'playlist', 'artist']
    const i = parts.findIndex((p) => kinds.includes(p))
    const id = i >= 0 ? parts[i + 1] : undefined
    if (id && /^\w+$/.test(id)) {
      return finish({
        src: `https://open.spotify.com/embed/${parts[i]}/${id}`,
        height: parts[i] === 'track' ? 152 : 232,
        provider: 'Spotify',
      })
    }
  }

  // SoundCloud
  if (host === 'soundcloud.com' && parts.length >= 2) {
    return finish({
      src: `https://w.soundcloud.com/player/?url=${encodeURIComponent(`https://soundcloud.com${u.pathname}`)}&visual=false`,
      height: 166,
      provider: 'SoundCloud',
    })
  }

  // Anything already on the allow-list (Datawrapper, Flourish, Tableau, Google Maps...)
  if (isAllowedEmbed(raw.trim()))
    return { src: raw.trim(), height: 450, provider: u.hostname.replace(/^www\./, '') }

  return null
}
