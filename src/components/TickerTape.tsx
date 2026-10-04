/**
 * TickerTape.tsx (server component)
 * Reads Admin > Data > Ticker, works out which items are live right now (switched on,
 * inside their start and end times, linked articles published) and passes them to the
 * TickerBar. Returns nothing at all when the ticker is off or has no live items.
 */
import type { Article } from '@/payload-types'
import { getPayloadClient } from '@/lib/articles'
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
  // the .catch keeps the site working before the settings table exists
  const s = await payload
    .findGlobal({ slug: 'ticker-settings', depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!s || !s.enabled) return null

  const now = Date.now()
  const items: TickerItem[] = []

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

  if (items.length === 0) return null

  const chars = items.reduce((n, i) => n + i.text.length + 12, 0)
  const duration = Math.max(15, Math.round(chars * SECONDS_PER_CHAR[s.speed ?? 'normal']))

  return (
    <TickerBar
      items={items}
      style={s.style ?? 'brand'}
      duration={duration}
      dismissible={s.dismissible !== false}
    />
  )
}
