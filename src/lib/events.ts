/**
 * events.ts
 * Shared helpers for events: option lists (type, focus, format, currency), the EventRow shape
 * used by the pages, a mapper from the database record (it also works out whether the event
 * is currently pinned, on the banner or in the ticker), readable dates in Nairobi time, and
 * the "Add to calendar" tools: links for Google Calendar, Microsoft 365 and Outlook, and a
 * standards-compliant .ics file builder (Apple Calendar, Outlook desktop and any iCal app).
 * No imports from the app, so the admin config can use it too.
 */
export type Opt = { value: string; label: string }
export const labelOf = (list: Opt[], v?: string | null) =>
  list.find((o) => o.value === v)?.label ?? ''

export const EVENT_TYPES: Opt[] = [
  { value: 'conference', label: 'Conference' },
  { value: 'meetup', label: 'Meetup' },
  { value: 'workshop', label: 'Workshop or training' },
  { value: 'hackathon', label: 'Hackathon' },
  { value: 'match', label: 'Match or tournament' },
  { value: 'race', label: 'Race or athletics' },
  { value: 'education', label: 'Education' },
  { value: 'music', label: 'Music' },
  { value: 'networking', label: 'Networking' },
  { value: 'expo', label: 'Expo or fair' },
  { value: 'community', label: 'Community' },
  { value: 'other', label: 'Other' },
]
export const FOCUS: Opt[] = [
  { value: 'tech', label: 'Tech' },
  { value: 'sports', label: 'Sports' },
  { value: 'other', label: 'Other' },
]
export const FORMATS: Opt[] = [
  { value: 'in-person', label: 'In person' },
  { value: 'online', label: 'Online' },
  { value: 'hybrid', label: 'Hybrid' },
]
export const EVENT_CURRENCIES: Opt[] = [
  'KES',
  'USD',
  'EUR',
  'GBP',
  'UGX',
  'TZS',
  'RWF',
  'NGN',
  'ZAR',
].map((c) => ({ value: c, label: c }))

export const TZ = 'Africa/Nairobi'
export const safeHttp = (v: unknown): string | null => {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}
export const newSlug = (title: string) => {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
  return `${base || 'event'}-${Math.random().toString(36).slice(2, 6)}`
}

export type EventRow = {
  id: number
  slug: string
  title: string
  description: string
  type: string
  focus: string
  format: string
  venue: string | null
  city: string | null
  country: string | null
  onlineUrl: string | null
  start: string
  end: string | null
  isFree: boolean
  price: string | null
  ticketUrl: string | null
  organiser: string
  organiserUrl: string | null
  image: string | null
  pinned: boolean
  banner: boolean
  ticker: boolean
  tickerText: string | null
  status: string
  address: string | null
  mapUrl: string | null
}

const active = (v?: string | null) => !!v && new Date(v).getTime() > Date.now()

/* eslint-disable @typescript-eslint/no-explicit-any */
export function toEvent(d: any): EventRow {
  const img = d.image && typeof d.image === 'object' ? (d.image.url ?? null) : null
  const n = (x: number) => x.toLocaleString('en-US')
  return {
    id: d.id,
    slug: d.slug,
    title: d.title,
    description: d.description ?? '',
    type: d.type,
    focus: d.focus,
    format: d.format,
    venue: d.venue ?? null,
    city: d.city ?? null,
    country: d.country ?? null,
    onlineUrl: safeHttp(d.onlineUrl),
    start: d.startsAt,
    end: d.endsAt ?? null,
    isFree: !!d.isFree,
    price: d.isFree
      ? 'Free'
      : d.priceFrom != null
        ? `From ${d.priceCurrency || 'KES'} ${n(d.priceFrom)}`
        : 'Paid',
    ticketUrl: safeHttp(d.ticketUrl),
    organiser: d.organiser,
    organiserUrl: safeHttp(d.organiserUrl),
    image: img,
    pinned: active(d.pinnedUntil),
    banner: active(d.bannerUntil),
    ticker: active(d.tickerUntil),
    tickerText: d.tickerText ?? null,
    status: d.status,
    address: d.address ?? null,
    mapUrl: isMapUrl(d.mapUrl) ? String(d.mapUrl).trim() : null,
  }
}

export function locationLine(e: Pick<EventRow, 'format' | 'venue' | 'city' | 'country'>): string {
  const place = [e.venue, e.city, e.country].filter(Boolean).join(', ')
  if (e.format === 'online') return 'Online'
  return e.format === 'hybrid'
    ? `${place || 'Venue to be confirmed'} and online`
    : place || 'Venue to be confirmed'
}

/** Only Google Maps links (full or short) are accepted. */
export function isMapUrl(v: unknown): boolean {
  try {
    const u = new URL(String(v ?? '').trim())
    if (u.protocol !== 'https:') return false
    if (u.hostname === 'maps.app.goo.gl' || u.hostname === 'maps.google.com') return true
    if (u.hostname === 'goo.gl') return u.pathname.startsWith('/maps')
    return /^(www\.)?google\.com$/.test(u.hostname) && u.pathname.startsWith('/maps')
  } catch {
    return false
  }
}

export const fullPlace = (
  e: Pick<EventRow, 'format' | 'venue' | 'address' | 'city' | 'country'>,
) =>
  e.format === 'online'
    ? 'Online'
    : [e.venue, e.address, e.city, e.country].filter(Boolean).join(', ')

/** The organiser's link if given, otherwise a Google Maps search for the address. */
export const mapsLink = (
  e: Pick<EventRow, 'mapUrl' | 'format' | 'venue' | 'address' | 'city' | 'country'>,
) =>
  e.mapUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullPlace(e))}`

export function whenText(e: Pick<EventRow, 'start' | 'end'>): string {
  const s = new Date(e.start)
  const en = e.end ? new Date(e.end) : null
  const d = (x: Date) =>
    x.toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: TZ,
    })
  const t = (x: Date) =>
    x.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ })
  if (!en) return `${d(s)}, ${t(s)}`
  return d(s) === d(en) ? `${d(s)}, ${t(s)} to ${t(en)}` : `${d(s)}, ${t(s)} to ${d(en)}, ${t(en)}`
}

// ── calendar ──
export const endOf = (e: Pick<EventRow, 'start' | 'end'>) =>
  e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 2 * 3_600_000)
const z = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
const icsText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

function fold(line: string): string {
  const enc = new TextEncoder()
  const out: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = enc.encode(ch).length
    if (bytes + b > 74) {
      out.push(cur)
      cur = ` ${ch}`
      bytes = 1 + b
    } else {
      cur += ch
      bytes += b
    }
  }
  out.push(cur)
  return out.join('\r\n')
}

function detailsText(e: EventRow, site: string) {
  return `${e.description.slice(0, 400)}\n\n${site}/events/${e.slug}${e.onlineUrl ? `\nJoin online: ${e.onlineUrl}` : ''}`
}

export function buildIcs(e: EventRow, site: string): string {
  const host = (() => {
    try {
      return new URL(site).hostname
    } catch {
      return 'mtaakaskazini'
    }
  })()
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MtaaKaskazini//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:event-${e.id}@${host}`,
    `DTSTAMP:${z(new Date())}`,
    `DTSTART:${z(new Date(e.start))}`,
    `DTEND:${z(endOf(e))}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(detailsText(e, site))}`,
    `LOCATION:${icsText(fullPlace(e))}`,
    `URL:${site}/events/${e.slug}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

export function calendarLinks(e: EventRow, site: string) {
  const s = new Date(e.start)
  const en = endOf(e)
  const details = detailsText(e, site)
  const loc = fullPlace(e)
  const google = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${z(s)}/${z(en)}`,
    details,
    location: loc,
  })
  const ms = (base: string) =>
    `${base}?${new URLSearchParams({ path: '/calendar/action/compose', rru: 'addevent', subject: e.title, startdt: s.toISOString(), enddt: en.toISOString(), body: details, location: loc })}`
  return {
    google: `https://calendar.google.com/calendar/render?${google}`,
    outlook: ms('https://outlook.live.com/calendar/0/deeplink/compose'),
    office: ms('https://outlook.office.com/calendar/0/deeplink/compose'),
    icsPath: `/events/${e.slug}/calendar.ics`,
  }
}
