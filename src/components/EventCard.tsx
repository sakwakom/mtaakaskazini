/**
 * EventCard.tsx
 * One event in the list: a date block, optional image, title (links to the event), labels for
 * type, focus, format and price, the place and time, and a "Featured" mark when it is pinned.
 */
import Link from 'next/link'
import { EVENT_TYPES, FORMATS, TZ, labelOf, locationLine, type EventRow } from '@/lib/events'

export function EventCard({ e }: { e: EventRow }) {
  const s = new Date(e.start)
  const day = s.toLocaleDateString('en-GB', { day: 'numeric', timeZone: TZ })
  const mon = s.toLocaleDateString('en-GB', { month: 'short', timeZone: TZ })
  const time = s.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
  const chip = 'kicker border border-ink px-2 py-1'
  return (
    <article
      className={`flex gap-4 border-b border-rule py-5 ${e.pinned ? 'bg-neutral-50 px-3' : ''}`}
    >
      <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center bg-ink text-white">
        <span className="headline text-3xl leading-none">{day}</span>
        <span className="kicker">{mon}</span>
      </div>
      <div className="min-w-0 flex-1">
        {e.pinned && <p className="kicker text-accent">Featured</p>}
        <Link href={`/events/${e.slug}`}>
          <h2 className="headline text-2xl hover:underline">{e.title}</h2>
        </Link>
        <p className="mt-1 text-sm text-neutral-700">
          {time} EAT · {locationLine(e)}
        </p>
        <ul className="mt-2 flex flex-wrap gap-2">
          <li className={chip}>{labelOf(EVENT_TYPES, e.type)}</li>
          <li className={chip}>{labelOf(FORMATS, e.format)}</li>
          <li className={`${chip} ${e.isFree ? 'bg-ink text-white' : ''}`}>{e.price}</li>
        </ul>
      </div>
      {e.image && (
        <img src={e.image} alt="" className="hidden h-20 w-32 shrink-0 object-cover sm:block" />
      )}
    </article>
  )
}
