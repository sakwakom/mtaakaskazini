/**
 * feed.xml/route.ts
 * /feed.xml: an RSS 2.0 feed of the 30 most recent published stories (title, link, summary,
 * date, category). All text is escaped.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { SITE_NAME, TAGLINE, absUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

export async function GET() {
  const payload = await getPayloadClient()
  const docs = (
    await payload.find({
      collection: 'articles',
      where: publishedWhere(),
      sort: '-publishedAt',
      limit: 30,
      depth: 1,
    })
  ).docs as any[]

  const items = docs
    .map((a) => {
      const link = absUrl(`/article/${a.slug}`)
      const cat = typeof a.category === 'object' && a.category ? a.category.title : ''
      return `<item>
<title>${esc(a.title)}</title>
<link>${esc(link)}</link>
<guid isPermaLink="true">${esc(link)}</guid>
<pubDate>${new Date(a.publishedAt ?? a.createdAt).toUTCString()}</pubDate>
${cat ? `<category>${esc(cat)}</category>` : ''}
<description>${esc(a.excerpt || a.subtitle || '')}</description>
</item>`
    })
    .join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE_NAME)}</title>
<link>${esc(absUrl('/'))}</link>
<description>${esc(TAGLINE)}</description>
<language>en</language>
<atom:link href="${esc(absUrl('/feed.xml'))}" rel="self" type="application/rss+xml"/>
${items}
</channel>
</rss>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
