/**
 * hit/route.ts
 * Receives tracking messages from the browser (POST /hit):
 *   "view" creates a page view record, looks up the article from the address (so the
 *          browser cannot fake article details) and counts the article's view once per
 *          visit using a server-signed HttpOnly session cookie (`mk_sid`).
 *   "ping" updates how far the reader scrolled and how long they stayed.
 * Ignores bots, staff (if set), and anything malformed. Rate limited per trusted client IP;
 * the IP is never stored.
 */
import crypto from 'node:crypto'
import { getPayloadClient, publishedWhere } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isStaff } from '@/access/roles'
import { deviceOf, isBot, rateLimited, sourceOf } from '@/lib/analytics'
import { getClientIp } from '@/lib/requestIp'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import {
  extractCookieValue,
  signSessionValue,
  verifySignedSessionValue,
} from '@/lib/signedCookie'

export const dynamic = 'force-dynamic'

const SESSION_COOKIE = 'mk_sid'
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

function done(cookieValue?: string): Response {
  const headers = new Headers()
  if (cookieValue) {
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
    headers.set(
      'Set-Cookie',
      `${SESSION_COOKIE}=${encodeURIComponent(cookieValue)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secure}`,
    )
  }
  return new Response(null, { status: 204, headers })
}

export async function POST(req: Request) {
  const requestId = createRequestId()
  const ua = req.headers.get('user-agent') ?? ''
  if (isBot(ua)) return done()

  const ip = getClientIp(req.headers)
  if (rateLimited(`hit:${ip}`)) return new Response(null, { status: 429 })

  let b: Record<string, unknown>
  try {
    b = await req.json()
  } catch (err) {
    logRouteEvent('warn', 'hit.invalid_json', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return Response.json({ error: 'Invalid JSON body', requestId }, { status: 400 })
  }

  const pvid = String(b.pvid ?? '')
  if (!ID.test(pvid)) {
    return Response.json({ error: 'Invalid page view identifier', requestId }, { status: 400 })
  }

  const payload = await getPayloadClient()
  const s = await payload
    .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
    .catch(() => null)
  if (s && s.firstPartyEnabled === false) return done()

  // ── ping: update scroll depth and time on page ──
  if (b.t === 'ping') {
    try {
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
    } catch (err) {
      logRouteEvent('error', 'hit.ping_failed', {
        requestId,
        pvid,
        error: err instanceof Error ? err.message : String(err),
      })
    }
    return done()
  }

  if (b.t !== 'view') {
    return Response.json({ error: 'Unsupported event type', requestId }, { status: 400 })
  }

  const path = String(b.path ?? '')
  if (!path.startsWith('/') || path.length > 300 || /\s/.test(path)) {
    return Response.json({ error: 'Invalid path', requestId }, { status: 400 })
  }
  if (path.startsWith('/Kaskazini') || path.startsWith('/api')) return done()

  if (s?.excludeStaff !== false && isStaff(await getCurrentUser())) return done()

  // Server-issued & signed session cookie prevents client-minted session ID view inflation
  const rawCookie = extractCookieValue(req.headers.get('cookie'), SESSION_COOKIE)
  const verifiedSession = verifySignedSessionValue(rawCookie)
  let session = verifiedSession
  let cookieToSet: string | undefined
  if (!session) {
    session = crypto.randomUUID()
    cookieToSet = signSessionValue(session)
  }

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
  } catch (err) {
    logRouteEvent('error', 'hit.page_view_create_failed', {
      requestId,
      pvid,
      path,
      error: err instanceof Error ? err.message : String(err),
    })
    return done(cookieToSet)
  }

  // the "Most read" counter: once per server-verified session per article
  if (articleId && seen.totalDocs === 0) {
    try {
      await payload.update({
        collection: 'articles',
        id: articleId,
        data: { views: articleViews + 1 },
        overrideAccess: true,
      })
    } catch (err) {
      logRouteEvent('error', 'hit.article_view_increment_failed', {
        requestId,
        articleId,
        error: err instanceof Error ? err.message : String(err),
      })
    }
  }
  return done(cookieToSet)
}
