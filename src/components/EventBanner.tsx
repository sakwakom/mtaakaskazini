/**
 * EventBanner.tsx (server component)
 * The paid event banner shown above the footer. Picks one of the events whose banner promotion
 * is currently active (set by an editor after payment, with an end date), is live and has not
 * finished. Marked "Promoted event". Shows nothing when there is none.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { locationLine, toEvent, whenText } from '@/lib/events'

export async function EventBanner() {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()
  const res = await payload
    .find({
      collection: 'events',
      where: {
        and: [
          { status: { equals: 'live' } },
          { bannerUntil: { greater_than: now } },
          {
            or: [
              { endsAt: { greater_than_equal: now } },
              { and: [{ endsAt: { exists: false } }, { startsAt: { greater_than_equal: now } }] },
            ],
          },
        ],
      },
      limit: 10,
      depth: 1,
      overrideAccess: true,
    })
    .catch(() => null)
  const docs = (res?.docs ?? []) as any[]
  if (docs.length === 0) return null
  const e = toEvent(docs[Math.floor(Math.random() * docs.length)])

  return (
    <aside aria-label="Promoted event" className="my-6 border border-ink bg-brand text-white">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
        {e.image && <img src={e.image} alt="" className="h-24 w-full object-cover sm:w-44" />}
        <div className="min-w-0 flex-1">
          <p className="kicker text-white/70">Promoted event</p>
          <p className="headline text-2xl md:text-3xl">{e.title}</p>
          <p className="text-sm text-white/80">
            {whenText(e)} EAT · {locationLine(e)} · {e.price}
          </p>
        </div>
        <Link
          href={`/events/${e.slug}`}
          className="kicker shrink-0 bg-white px-5 py-3 text-center"
          style={{ color: '#002d04' }}
        >
          View event
        </Link>
      </div>
    </aside>
  )
}
