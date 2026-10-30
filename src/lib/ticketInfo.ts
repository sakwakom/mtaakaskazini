/**
 * ticketInfo.ts
 * Pure helpers (no database) that decide what ticket information a FIXTURE shows to the public.
 * Everything here belongs to the time before kickoff: once the kickoff time is reached, or the
 * match is postponed, the ticket prices, "Free entry", the open offers, the fixture note and the
 * Buy ticket button all disappear (isUpcoming is false). The result note is not touched.
 * buyTicket() returns the button only when the match has a ticket link, tickets are sold online
 * (or both online and at the gate) and entry is not free; it returns the platform name and the
 * website host so the button can say it leads to an external site. The link itself is never
 * returned: the button goes through /go/ticket/[id], which counts the click and redirects.
 * openOffers() lists the early bird and flash sale offers that are open right now.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { safeHttp } from './events'
import { kesText } from './money'

export type BuyTicket = { host: string; platform: string }

const TIER: Record<string, string> = { regular: 'Regular', vip: 'VIP', vvip: 'VVIP' }
const OFFERS = [
  ['earlyBird', 'Early bird'],
  ['flashSale', 'Flash sale'],
] as const

const ms = (v: unknown) => {
  const t = new Date(String(v)).getTime()
  return Number.isNaN(t) ? null : t
}

const when = (t: number) =>
  new Date(t).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

/** True while the match is still to be played: saved status "scheduled" and kickoff not yet reached. */
export function isUpcoming(m: any, now: number = Date.now()): boolean {
  const k = ms(m?.kickoff)
  return m?.status === 'scheduled' && k !== null && k > now
}

/** The Buy ticket button for a fixture, or null. */
export function buyTicket(m: any, now: number = Date.now()): BuyTicket | null {
  if (!isUpcoming(m, now) || m?.freeEntry || m?.saleChannel === 'gate') return null
  const url = safeHttp(m?.ticketUrl)
  if (!url) return null
  let host = ''
  try {
    host = new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
  const p = m?.ticketPlatform
  const platform = p && typeof p === 'object' ? String(p.name ?? '').trim() : ''
  return { host, platform }
}

/** The fixture note, only until kickoff. */
export function fixtureNoteOf(m: any, now: number = Date.now()): string {
  return isUpcoming(m, now) ? String(m?.fixtureNote ?? '').trim() : ''
}

/** Early bird and flash sale offers open right now, e.g. "Early bird: Regular KES 300 until Tue 3 Nov, 14:00 (200 tickets)". */
export function openOffers(m: any, now: number = Date.now()): string[] {
  if (!isUpcoming(m, now) || m?.freeEntry) return []
  const out: string[] = []
  for (const [key, label] of OFFERS) {
    const o = m?.[key]
    const price = Number(o?.price)
    if (!o || !Number.isFinite(price) || price <= 0) continue
    const open = ms(o.opensAt)
    const close = ms(o.closesAt)
    if (open === null || close === null || now < open || now >= close) continue
    const tier = TIER[String(o.appliesTo || 'regular')] ?? 'Regular'
    const qty = Number(o.quantity)
    out.push(
      `${label}: ${tier} ${kesText(price)} until ${when(close)}${
        Number.isFinite(qty) && qty > 0 ? ` (${qty.toLocaleString('en-US')} tickets)` : ''
      }`,
    )
  }
  return out
}
