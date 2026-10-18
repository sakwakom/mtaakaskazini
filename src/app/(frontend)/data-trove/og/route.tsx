/**
 * og/route.tsx
 * Generates the 1200x630 brand card used for link previews when a page has no image of its own:
 * brand-green background, the KASKAZINI wordmark, and either the page title (?title=...) or the
 * tagline. Text is drawn as text, so nothing in the address can inject markup.
 */
import { ImageResponse } from 'next/og'
import { SITE_NAME, TAGLINE } from '@/lib/site'

export async function GET(req: Request) {
  const title = (new URL(req.url).searchParams.get('title') ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110)
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#002d04',
          color: '#ffffff',
          padding: 64,
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: 64,
            fontWeight: 700,
            color: '#0a7cff',
            letterSpacing: 2,
          }}
        >
          {SITE_NAME.toUpperCase()}
        </div>
        <div style={{ display: 'flex', fontSize: 60, fontWeight: 700, lineHeight: 1.1 }}>
          {title || TAGLINE}
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#9fd0a3' }}>
          {title ? TAGLINE : 'Sports · Tech · People'}
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  )
}
