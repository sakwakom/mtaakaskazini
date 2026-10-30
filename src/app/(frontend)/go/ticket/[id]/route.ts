/**
 * go/ticket/[id]/route.ts
 * The Buy ticket button goes through here: /go/ticket/<match id>?from=livescores|competition. It
 * records the click and redirects (302) to the ticket link saved on THAT match, and nowhere else,
 * so it cannot be used as an open redirect. It redirects only when the match has a link, tickets
 * are sold online (or both ways) and entry is not free; otherwise it sends the visitor to the
 * livescores page. Counting rules: one click per browser per match per 30 minutes (a cookie holds
 * the window); crawlers, link previews, prefetches and HEAD requests are not counted; and a match
 * records at most 60 clicks a minute, so a script cannot inflate the figures. No IP address and no
 * user is stored: a click is the match, its competition, the ticket platform, the website the
 * visitor was sent to and where the button was. A failure to record a click never stops the
 * redirect. The response is never cached and is marked noindex.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'
import { safeHttp } from '@/lib/events'
import { absUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

const WINDOW_SECONDS = 30 * 60
const MAX_PER_MINUTE = 60
const SOURCES = ['livescores', 'competition']
const BOT =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|monitor/i
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

const go = (to: string, cookie?: string) => {
  const h = new Headers({
    Location: to,
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  if (cookie) h.append('Set-Cookie', cookie)
  return new Response(null, { status: 302, headers: h })
}

async function respond(
  req: Request,
  params: Promise<{ id: string }>,
  count: boolean,
): Promise<Response> {
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) return new Response('Not found', { status: 404 })

  const payload = await getPayloadClient()
  const m: any = await payload
    .findByID({ collection: 'matches', id, depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!m || m.hidden) return new Response('Not found', { status: 404 })

  const back = absUrl('/livescores')
  const target = m.freeEntry || m.saleChannel === 'gate' ? null : safeHttp(m.ticketUrl)
  if (!target) return go(back)

  let host = ''
  try {
    host = new URL(target).hostname.replace(/^www\./, '')
  } catch {
    return go(back)
  }

  const ua = req.headers.get('user-agent') ?? ''
  const purpose = `${req.headers.get('purpose') ?? ''} ${req.headers.get('sec-purpose') ?? ''}`
  const cookieName = `mk_tc_${id}`
  const seen = (req.headers.get('cookie') ?? '')
    .split(';')
    .some((c) => c.trim().startsWith(`${cookieName}=`))
  const countable =
    count && !seen && ua !== '' && !BOT.test(ua) && !/prefetch|prerender/i.test(purpose)

  if (!countable) return go(target)

  try {
    const since = new Date(Date.now() - 60_000).toISOString()
    const recent = await payload.count({
      collection: 'ticket-clicks',
      where: { and: [{ match: { equals: id } }, { createdAt: { greater_than: since } }] },
      overrideAccess: true,
    })
    if (recent.totalDocs < MAX_PER_MINUTE) {
      const from = new URL(req.url).searchParams.get('from') ?? ''
      await payload.create({
        collection: 'ticket-clicks',
        data: {
          match: id,
          competition: idOf(m.competition) ?? undefined,
          platform: idOf(m.ticketPlatform) ?? undefined,
          host,
          source: SOURCES.includes(from) ? from : 'other',
        } as any,
        overrideAccess: true,
      })
    }
  } catch (e) {
    payload.logger.error(`Ticket click not recorded: ${String(e)}`)
  }

  const secure = new URL(req.url).protocol === 'https:'
  const cookie = `${cookieName}=1; Max-Age=${WINDOW_SECONDS}; Path=/go/ticket; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`
  return go(target, cookie)
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return respond(req, ctx.params, true)
}

// link checkers and previews often send HEAD: redirect, but never count
export async function HEAD(req: Request, ctx: { params: Promise<{ id: string }> }) {
  return respond(req, ctx.params, false)
}
