/**
 * hit/route.ts
 * Receives tracking messages from the browser (POST /hit):
 *   "view" creates a page view record, looks up the article from the address (so the
 *          browser cannot fake article details) and counts the article's view once per
 *          visit.
 *   "ping" updates how far the reader scrolled and how long they stayed.
 * Ignores bots, staff (if set), and anything malformed. Rate limited per IP address;
 * the IP is never stored. The route is named /hit, not /analytics, so ad blockers
 * are less likely to block it.
 */
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isStaff } from '@/access/roles'
import { deviceOf, isBot, rateLimited, sourceOf } from '@/lib/analytics'

export const dynamic = 'force-dynamic'

const done = () => new Response(null, { status: 204 })
const ID = /^[\w-]{16,64}$/
const num = (v: unknown, max: number) => {
  const n = Number(v)
  return Number.isFinite(n) ? Math.min(Math.max(Math.round(n), 0), max) : 0
}
const decode = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export async function POST(req: Request) {
  const ua = req.headers.get('user-agent') ?? ''
  if (isBot(ua)) return done()

  const ip = (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  if (rateLimited(ip)) return new Response(null, { status: 429 })

  let b: Record<string, unknown>
  try {
    b = await req.json()
  } catch {
    return done()
  }

  const pvid = String(b.pvid ?? '')
  if (!ID.test(pvid)) return done()

  const payload = await getPayloadClient()
  const s = await payload
    .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
    .catch(() => null)
  if (s && s.firstPartyEnabled === false) return done()

  // ── ping: update scroll depth and time on page ──
  if (b.t === 'ping') {
    const found = await payload.find({
      collection: 'page-views',
      where: { pvid: { equals: pvid } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const row = found.docs[0]
    if (!row) return done()
    await payload.update({
      collection: 'page-views',
      id: row.id,
      data: {
        maxScroll: Math.max(row.maxScroll ?? 0, num(b.scroll, 100)),
        seconds: Math.max(row.seconds ?? 0, num(b.seconds, 1800)),
      },
      overrideAccess: true,
    })
    return done()
  }

  if (b.t !== 'view') return done()

  const session = String(b.session ?? '')
  const path = String(b.path ?? '')
  if (!ID.test(session)) return done()
  if (!path.startsWith('/') || path.length > 300 || /\s/.test(path)) return done()
  if (path.startsWith('/Kaskazini') || path.startsWith('/api')) return done()

  if (s?.excludeStaff !== false && isStaff(await getCurrentUser())) return done()

  // work out the article from the address, never from what the browser says
  let title = ''
  let articleId: number | undefined
  let articleViews = 0
  let category = ''
  let type = ''
  const m = path.match(/^\/article\/([^/]+)$/)
  if (m) {
    const r = await payload.find({
      collection: 'articles',
      where: publishedWhere([{ slug: { equals: decode(m[1]) } }]),
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
    const a = r.docs[0]
    if (a) {
      articleId = a.id
      articleViews = a.views ?? 0
      title = a.title
      type = a.type
      category = typeof a.category === 'object' && a.category ? a.category.title : ''
    }
  }

  const host = req.headers.get('host') ?? ''
  const seen = await payload.count({
    collection: 'page-views',
    where: { and: [{ session: { equals: session } }, { path: { equals: path } }] },
    overrideAccess: true,
  })

  try {
    await payload.create({
      collection: 'page-views',
      data: {
        pvid,
        session,
        path,
        title,
        articleId,
        category,
        type,
        source: sourceOf(String(b.ref ?? ''), String(b.utm ?? ''), host),
        device: deviceOf(ua),
        maxScroll: 0,
        seconds: 0,
      },
      overrideAccess: true,
    })
  } catch {
    return done() // duplicate id or bad data: ignore
  }

  // the "Most read" counter: once per visit per article
  if (articleId && seen.totalDocs === 0) {
    try {
      await payload.update({
        collection: 'articles',
        id: articleId,
        data: { views: articleViews + 1 },
        overrideAccess: true,
      })
    } catch {}
  }
  return done()
}
