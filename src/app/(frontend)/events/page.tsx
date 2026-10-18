/**
 * events/page.tsx
 * The events listing at /events. Filters (all optional): search, focus (Tech, Sports, Other),
 * event type, location (a city from the listed events, or Online), charges (Free or Paid) and
 * when (upcoming, next 7 days, next 30 days, past). Events with active paid pinning are shown
 * first under "Featured". Upcoming events are grouped by month.
 */
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { EVENT_TYPES, FOCUS, TZ, toEvent, type EventRow } from '@/lib/events'
import { EventCard } from '@/components/EventCard'
import { AdSlot } from '@/components/AdSlot'
import { FlashNotice } from '@/components/FlashNotice'
import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const e: any = (
    await (
      await getPayloadClient()
    ).find({
      collection: 'events',
      where: { and: [{ slug: { equals: slug } }, { status: { in: ['live', 'cancelled'] } }] },
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  if (!e) return {}
  return pageMeta({
    title: e.title,
    description: e.description,
    path: `/events/${e.slug}`,
    image: typeof e.image === 'object' && e.image ? e.image.url : null,
  })
}
export const metadata = pageMeta({
  title: 'Events',
  description: 'Tech and sports events, with calendar links.',
  path: '/events',
})
export const dynamic = 'force-dynamic'
const PAGE = 20
const sel = 'w-full border border-ink p-2 text-sm'
const WHEN = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'month', label: 'Next 30 days' },
  { value: 'past', label: 'Past events' },
]
const ok = (v: string | undefined, list: { value: string }[]) =>
  v && list.some((o) => o.value === v) ? v : ''

type SP = {
  q?: string
  focus?: string
  type?: string
  city?: string
  price?: string
  when?: string
  page?: string
  msg?: string
}

export default async function EventsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const user = await getCurrentUser()
  const payload = await getPayloadClient()

  const focus = ok(sp.focus, FOCUS)
  const type = ok(sp.type, EVENT_TYPES)
  const when = ok(sp.when, WHEN) || 'upcoming'
  const price = sp.price === 'free' || sp.price === 'paid' ? sp.price : ''
  const q = (sp.q ?? '').trim().slice(0, 60)

  const now = Date.now()
  const nowIso = new Date(now).toISOString()
  const earlier = new Date(now - 3 * 3_600_000).toISOString()
  const upcoming: Where = {
    or: [
      { endsAt: { greater_than_equal: nowIso } },
      { and: [{ endsAt: { exists: false } }, { startsAt: { greater_than_equal: earlier } }] },
    ],
  }

  // the cities offered in the location filter come from upcoming live events
  const cityRes = await payload.find({
    collection: 'events',
    where: { and: [{ status: { equals: 'live' } }, upcoming] },
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  const cities = [
    ...new Set((cityRes.docs as any[]).map((d) => d.city).filter(Boolean)),
  ].sort() as string[]
  const city = sp.city === 'online' || (sp.city && cities.includes(sp.city)) ? sp.city! : ''

  const and: Where[] = [{ status: { equals: 'live' } }]
  if (when === 'past') and.push({ startsAt: { less_than: earlier } })
  else {
    and.push(upcoming)
    if (when === 'week')
      and.push({ startsAt: { less_than_equal: new Date(now + 7 * 86_400_000).toISOString() } })
    if (when === 'month')
      and.push({ startsAt: { less_than_equal: new Date(now + 30 * 86_400_000).toISOString() } })
  }
  if (q) and.push({ or: [{ title: { like: q } }, { organiser: { like: q } }] })
  if (focus) and.push({ focus: { equals: focus } })
  if (type) and.push({ type: { equals: type } })
  if (city === 'online') and.push({ format: { equals: 'online' } })
  else if (city) and.push({ city: { equals: city } })
  if (price === 'free') and.push({ isFree: { equals: true } })
  if (price === 'paid') and.push({ isFree: { not_equals: true } })

  const res = await payload.find({
    collection: 'events',
    where: { and },
    sort: when === 'past' ? '-startsAt' : 'startsAt',
    limit: 300,
    depth: 1,
    overrideAccess: true,
  })
  let rows: EventRow[] = (res.docs as any[]).map(toEvent)
  const featured = when === 'past' ? [] : rows.filter((r) => r.pinned)
  if (featured.length) rows = rows.filter((r) => !r.pinned)

  const page = Math.max(1, Number(sp.page) || 1)
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)
  const groups = new Map<string, EventRow[]>()
  for (const r of shown) {
    const m = new Date(r.start).toLocaleDateString('en-GB', {
      month: 'long',
      year: 'numeric',
      timeZone: TZ,
    })
    groups.set(m, [...(groups.get(m) ?? []), r])
  }

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      q,
      focus,
      type,
      city,
      price,
      when: when === 'upcoming' ? '' : when,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/events?${s}` : '/events'
  }
  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`
  const filtered = !!(q || focus || type || city || price || when !== 'upcoming')

  return (
    <div className="py-10">
      <p className="kicker">What&apos;s on Mtaani?</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">Events</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Tech, sports events,and community events too.
        <b>
          <strong></strong> Listing an event is free.
          <strong />
        </b>
      </p>
      <FlashNotice msg={sp.msg} />
      <p className="kicker mb-4">
        <Link href="/events/submit" className="bg-ink px-4 py-3 text-white hover:bg-accent">
          Add your event (free)
        </Link>
        {isEditorOrAdmin(user) && (
          <Link href="/admin/collections/events" className="ml-4 underline">
            Manage events
          </Link>
        )}
      </p>
      <AdSlot slot="category-top" />

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ focus: undefined, page: undefined })} className={chip(!focus)}>
          All
        </Link>
        {FOCUS.map((f) => (
          <Link
            key={f.value}
            href={href({ focus: f.value, page: undefined })}
            className={chip(focus === f.value)}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <form action="/events" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {focus && <input type="hidden" name="focus" value={focus} />}
        <input name="q" defaultValue={q} placeholder="Search title or organiser" className={sel} />
        <select name="type" defaultValue={type} className={sel} aria-label="Event type">
          <option value="">All event types</option>
          {EVENT_TYPES.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="city" defaultValue={city} className={sel} aria-label="Location">
          <option value="">Anywhere</option>
          <option value="online">Online</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="price" defaultValue={price} className={sel} aria-label="Charges">
          <option value="">Free and with paid tiers</option>
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
        <select name="when" defaultValue={when} className={sel} aria-label="When">
          {WHEN.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/events" className="kicker underline">
              Clear filters
            </Link>
          )}
        </div>
      </form>

      {featured.length > 0 && (
        <section className="mb-6">
          <h2 className="kicker mb-1 inline-block bg-ink px-2 py-1 text-white">Featured</h2>
          {featured.map((e) => (
            <EventCard key={e.id} e={e} />
          ))}
        </section>
      )}

      {rows.length === 0 && featured.length === 0 ? (
        <p className="kicker">No events match these filters.</p>
      ) : (
        [...groups.entries()].map(([month, list]) => (
          <section key={month} className="mb-4">
            <h2 className="headline mb-1 mt-4 text-3xl">{month}</h2>
            {list.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </section>
        ))
      )}

      <div className="mt-6 flex gap-2">
        {page > 1 && (
          <Link href={href({ page: String(page - 1) })} className={chip(false)}>
            Previous
          </Link>
        )}
        {rows.length > page * PAGE && (
          <Link href={href({ page: String(page + 1) })} className={chip(false)}>
            Next
          </Link>
        )}
      </div>
    </div>
  )
}
