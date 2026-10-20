/**
 * seo.ts
 * pageMeta(): builds a page's metadata (title, description, canonical address, Open Graph and
 * Twitter cards) in one call. Without an image it falls back to the generated brand card
 * (/og), with the page title on it. clip() trims text to a description length.
 */
import type { Metadata } from 'next'
import { SITE_NAME, absUrl } from './site'
import { OG_IMAGES } from './ogImages'

export const clip = (s: string | null | undefined, n = 160) => {
  const t = (s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

type Meta = {
  title: string
  description?: string | null
  path: string
  image?: string | null
  type?: 'website' | 'article'
  publishedTime?: string | null
  modifiedTime?: string | null
  authors?: string[]
}

export function pageMeta(o: Meta): Metadata {
  const description = clip(o.description) || undefined
  const url = absUrl(o.path)
  const image = absUrl(
    o.image || OG_IMAGES[o.path] || `/og?title=${encodeURIComponent(o.title.slice(0, 110))}`,
  )

  return {
    title: o.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: o.title,
      description,
      url,
      siteName: SITE_NAME,
      type: o.type ?? 'website',
      images: [image],
      ...(o.type === 'article'
        ? {
            publishedTime: o.publishedTime ?? undefined,
            modifiedTime: o.modifiedTime ?? undefined,
            authors: o.authors,
          }
        : {}),
    },
    twitter: { card: 'summary_large_image', title: o.title, description, images: [image] },
  }
}
