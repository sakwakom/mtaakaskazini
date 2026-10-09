/**
 * events/[slug]/page.tsx
 * One event: image, title, labels, date and time (Nairobi time), place or online link, price
 * with a tickets button, the "Add to calendar" menu, description, organiser and share buttons.
 * Includes schema.org Event data for Google. Editors can preview events that are not live.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { EVENT_TYPES, FOCUS, FORMATS, labelOf, locationLine, toEvent, whenText } from '@/lib/events'
import { AddToCalendar } from '@/components/AddToCalendar'
import { ShareButtons } from '@/components/ShareButtons'
import { JsonLd } from '@/components/JsonLd'
import { mapsLink } from '@/lib/events'

export const dynamic = 'force-dynamic'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const MODE: Record<string, string> = {
  online: 'OnlineEventAttendanceMode',
  hybrid: 'MixedEventAttendanceMode',
  'in-person': 'OfflineEventAttendanceMode',
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const doc: any = (
    await payload.find({
      collection: 'events',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!doc) notFound()
  const user = await getCurrentUser()
  if (!['live', 'cancelled'].includes(doc.status) && !isEditorOrAdmin(user)) notFound()

  const e = toEvent(doc)
  const cancelled = doc.status === 'cancelled'
  const past = new Date(e.end ?? e.start).getTime() < Date.now()
  const url = `${SITE}/events/${e.slug}`

  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    description: e.description.slice(0, 500),
    startDate: e.start,
    endDate: e.end ?? undefined,
    image: e.image ?? undefined,
    eventStatus: `https://schema.org/${cancelled ? 'EventCancelled' : 'EventScheduled'}`,
    eventAttendanceMode: `https://schema.org/${MODE[e.format] ?? 'OfflineEventAttendanceMode'}`,
    location:
      e.format === 'online'
        ? { '@type': 'VirtualLocation', url: e.onlineUrl ?? url }
        : {
            '@type': 'Place',
            name: e.venue ?? e.city ?? undefined,
            address: {
              '@type': 'PostalAddress',
              addressLocality: e.city ?? undefined,
              addressCountry: e.country ?? undefined,
              streetAdress: e.address ?? undefined,
            },
          },
    organizer: { '@type': 'Organization', name: e.organiser, url: e.organiserUrl ?? undefined },
    offers: e.isFree
      ? { '@type': 'Offer', price: '0', priceCurrency: 'KES', url: e.ticketUrl ?? url }
      : e.ticketUrl
        ? { '@type': 'Offer', url: e.ticketUrl }
        : undefined,
  }

  return (
    <article className="mx-auto max-w-3xl py-10">
      <JsonLd data={ld} />
      <nav className="kicker mb-4 text-neutral-500">
        <Link href="/events" className="hover:underline">
          Events
        </Link>{' '}
        › {labelOf(EVENT_TYPES, e.type)}
      </nav>
      {cancelled && (
        <p className="kicker mb-3 border-l-4 border-red-600 bg-neutral-50 p-3">
          This event has been cancelled.
        </p>
      )}
      {e.image && <img src={e.image} alt="" className="mb-5 w-full" />}
      <h1 className="headline text-5xl md:text-6xl">{e.title}</h1>
      <ul className="mt-3 flex flex-wrap gap-2">
        {[
          labelOf(EVENT_TYPES, e.type),
          labelOf(FOCUS, e.focus),
          labelOf(FORMATS, e.format),
          e.price,
        ]
          .filter(Boolean)
          .map((c) => (
            <li key={c} className="kicker border border-ink px-2 py-1">
              {c}
            </li>
          ))}
      </ul>

      <dl className="mt-5 space-y-2 text-lg">
        <div>
          <dt className="kicker text-neutral-500">When</dt>
          <dd>{whenText(e)} EAT</dd>
        </div>
        <div>
          <dt className="kicker text-neutral-500">Where</dt>
          <dd>
            {locationLine(e)}
            {e.address && <span className="block text-base text-neutral-700">{e.address}</span>}
            {e.format !== 'online' && (
              <a
                href={mapsLink(e)}
                target="_blank"
                rel="noopener noreferrer"
                className="kicker mt-1 inline-block underline"
              >
                Open in Google Maps
              </a>
            )}
          </dd>
        </div>
        {e.onlineUrl && (
          <div>
            <dt className="kicker text-neutral-500">Online</dt>
            <dd>
              <a
                href={e.onlineUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="text-accent underline"
              >
                Join link
              </a>
            </dd>
          </div>
        )}
        <div>
          <dt className="kicker text-neutral-500">Price</dt>
          <dd>{e.price}</dd>
        </div>
        <div>
          <dt className="kicker text-neutral-500">Organiser</dt>
          <dd>
            {e.organiserUrl ? (
              <a
                href={e.organiserUrl}
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="underline"
              >
                {e.organiser}
              </a>
            ) : (
              e.organiser
            )}
          </dd>
        </div>
      </dl>

      <div className="my-6 flex flex-wrap items-center gap-3">
        {e.ticketUrl && !past && !cancelled && (
          <a
            href={e.ticketUrl}
            target="_blank"
            rel="nofollow noopener noreferrer"
            className="inline-block bg-accent px-6 py-3 text-lg font-bold text-white hover:opacity-90"
          >
            {e.isFree ? 'Register' : 'Get tickets'}
          </a>
        )}
        {!cancelled && <AddToCalendar event={e} />}
      </div>

      <p className="whitespace-pre-wrap text-lg leading-relaxed">{e.description}</p>
      <ShareButtons url={url} title={e.title} />
      <p className="kicker mt-6 text-neutral-500">
        Details come from the organiser. Check with them before you travel or pay.
      </p>
    </article>
  )
}
