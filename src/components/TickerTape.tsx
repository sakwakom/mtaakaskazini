/**
 * TickerTape.tsx (server component)
 * Builds the scrolling ticker from two sources: (1) the manual items in Admin > Data > Ticker
 * (only when the ticker is switched on, and only items that are on and inside their start and
 * end times, with published linked articles), and (2) events whose paid ticker promotion is
 * active. Returns nothing at all when there is nothing to show.
 */
import type { Article } from '@/payload-types'
import { getPayloadClient } from '@/lib/articles'
import { toEvent, whenText } from '@/lib/events'
import { TickerBar, type TickerItem } from './TickerBar'

const BADGE: Record<string, string> = {
  breaking: 'Breaking',
  offer: 'Offer',
  story: 'Read',
  notice: 'New',
}
const SECONDS_PER_CHAR = { slow: 0.32, normal: 0.22, fast: 0.14 } as const

export async function TickerTape() {
  const payload = await getPayloadClient()
  // the .catch keeps the site working before the tables exist
  const s = await payload
    .findGlobal({ slug: 'ticker-settings', depth: 1, overrideAccess: true })
    .catch(() => null)

  const now = Date.now()
  const nowIso = new Date(now).toISOString()
  const items: TickerItem[] = []

  if (s?.enabled) {
    for (const it of s.items ?? []) {
      if (it.active === false) continue
      if (it.startsAt && new Date(it.startsAt).getTime() > now) continue
      if (it.endsAt && new Date(it.endsAt).getTime() < now) continue

      const art = typeof it.article === 'object' && it.article ? (it.article as Article) : null
      if (
        it.article &&
        (!art ||
          art.status !== 'published' ||
          (art.publishedAt && new Date(art.publishedAt).getTime() > now))
      )
        continue

      const text = (it.text ?? '').trim() || art?.title || ''
      if (!text) continue

      const raw = (it.url ?? '').trim()
      const href = art ? `/article/${art.slug}` : raw || null
      items.push({
        id: String(it.id ?? items.length),
        badge: BADGE[it.kind] ?? 'New',
        text,
        href,
        external: !!href && /^https?:\/\//i.test(href),
        sponsored: it.kind === 'offer',
      })
    }
  }

  // paid event promotions
  const ev = await payload
    .find({
      collection: 'events',
      where: {
        and: [
          { status: { equals: 'live' } },
          { tickerUntil: { greater_than: nowIso } },
          {
            or: [
              { endsAt: { greater_than_equal: nowIso } },
              {
                and: [{ endsAt: { exists: false } }, { startsAt: { greater_than_equal: nowIso } }],
              },
            ],
          },
        ],
      },
      sort: 'startsAt',
      limit: 6,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  for (const d of (ev?.docs ?? []) as any[]) {
    const e = toEvent(d)
    items.push({
      id: `event-${e.id}`,
      badge: 'Event',
      text:
        e.tickerText?.trim() ||
        `${e.title} · ${new Date(e.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Nairobi' })} · ${e.city || 'Online'}`,
      href: `/events/${e.slug}`,
      external: false,
      sponsored: true,
    })
  }

  if (items.length === 0) return null

  const chars = items.reduce((n, i) => n + i.text.length + 12, 0)
  const duration = Math.max(15, Math.round(chars * SECONDS_PER_CHAR[s?.speed ?? 'normal']))

  return (
    <TickerBar
      items={items}
      style={s?.style ?? 'brand'}
      duration={duration}
      dismissible={s ? s.dismissible !== false : true}
    />
  )
}
