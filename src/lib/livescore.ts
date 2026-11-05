/**
 * livescore.ts
 * Reads the matches shown on the livescore for one day. Team logos come from the picked team
 * (homeTeam / awayTeam) when present, otherwise from the Teams collection by name, otherwise the
 * row has no logo. A match that is still "scheduled" after its kickoff time is reported as "live"
 * until staff mark it finished, so manual matches go live on their own. Round or gameweek labels
 * are included for league and series games. Ticket information (prices, "Free entry", open
 * offers, the fixture note and the Buy ticket button) is only included while the match is still to
 * be played: it disappears at kickoff (see lib/ticketInfo.ts). matchDays() lists the days of a
 * month that had matches (for the calendar highlights) and adjacentMatchDay() finds the previous
 * or next day that has matches (for scrolling through past and upcoming match days without
 * landing on empty days).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { buyTicket, fixtureNoteOf, isUpcoming, openOffers, type BuyTicket } from './ticketInfo'

export const NAIROBI = 'Africa/Nairobi'
export const todayNairobi = () => new Date().toLocaleDateString('en-CA', { timeZone: NAIROBI })
export const shiftDate = (date: string, days: number) =>
  new Date(new Date(`${date}T12:00:00+03:00`).getTime() + days * 86400000).toLocaleDateString(
    'en-CA',
    { timeZone: NAIROBI },
  )
const nairobiDay = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: NAIROBI })

export type MatchRow = {
  id: number
  competition: string
  sport: string
  sportSlug: string
  home: string
  away: string
  homeLogo: string | null
  awayLogo: string | null
  homeScore: number | null
  awayScore: number | null
  status: string
  minute: string | null
  kickoff: string
  date: string // Nairobi calendar day of the kickoff, YYYY-MM-DD
  note: string | null // the result note, e.g. "Pens 4-3": stays after kickoff
  round: string | null
  gate: string | null // ticket prices: null once the kickoff time is reached
  fixtureNote: string | null // pre-match information: null once the kickoff time is reached
  offers: string[] // open early bird and flash sale offers, before kickoff only
  ticket: BuyTicket | null // the Buy ticket button, before kickoff only
  national: boolean // a national team plays: shown above the leagues
  order: number // the competition's Livescore order
  derby: boolean
  relegation: boolean
}

const LIVE = ['live', 'halftime']
const logoIndex = (teams: any[]) =>
  new Map(teams.map((t) => [String(t.name).trim().toLowerCase(), t.logo?.url ?? null]))

const TIER_LABEL = [
  ['regular', 'Regular'],
  ['vip', 'VIP'],
  ['vvip', 'VVIP'],
] as const

function gateText(m: any): string | null {
  if (m.freeEntry) return 'Free entry'

  const tiers = TIER_LABEL.filter(([k]) => m[k]?.price != null).map(
    ([k, l]) => `${l} ${m[k].price}`,
  )

  if (tiers.length) return tiers.join(' · ')

  return m.tickets?.length
    ? m.tickets
        .map((t: any) => `${t.tier === 'Other' ? t.customName || 'Other' : t.tier} ${t.price}`)
        .join(' · ')
    : null
}

export async function getMatchesForDate(date: string, sportSlug?: string, list?: 'main' | 'other'): Promise<MatchRow[]> {
  const payload = await getPayloadClient()
  const [res, teams] = await Promise.all([
    payload.find({
      collection: 'matches',
      where: {
        and: [
          { kickoff: { greater_than_equal: `${date}T00:00:00+03:00` } },
          { kickoff: { less_than_equal: `${date}T23:59:59.999+03:00` } },
          { hidden: { not_equals: true } },
        ],
      },
      sort: 'kickoff',
      limit: 300,
      depth: 2,
    }),
    payload
      .find({ collection: 'teams', limit: 1000, depth: 1 })
      .catch(() => ({ docs: [] as any[] })),
  ])
  const logos = logoIndex(teams.docs as any[])
  const now = Date.now()

  const rows: MatchRow[] = []
  for (const m of res.docs as any[]) {
    const comp = typeof m.competition === 'object' && m.competition ? m.competition : null
    if (!comp || comp.active === false) continue
    const sport = typeof comp.sport === 'object' && comp.sport ? comp.sport : null
    if (sportSlug && sport?.slug !== sportSlug) continue
    if (list && (comp.listing === 'other') !== (list === 'other')) continue

    // a scheduled match whose kickoff has passed is live until staff mark it finished
    const status =
      m.status === 'scheduled' && new Date(m.kickoff).getTime() <= now ? 'live' : m.status

    // the picked team's own logo first, then a match by name
    const homeObj = typeof m.homeTeam === 'object' && m.homeTeam ? m.homeTeam : null
    const awayObj = typeof m.awayTeam === 'object' && m.awayTeam ? m.awayTeam : null

    // ticket information belongs to the time before kickoff
    const upcoming = isUpcoming(m, now)

    rows.push({
      id: m.id,
      competition: comp.name,
      sport: sport?.name ?? '',
      sportSlug: sport?.slug ?? '',
      home: m.home,
      away: m.away,
      homeLogo: homeObj?.logo?.url ?? logos.get(String(m.home).trim().toLowerCase()) ?? null,
      awayLogo: awayObj?.logo?.url ?? logos.get(String(m.away).trim().toLowerCase()) ?? null,
      homeScore: m.homeScore ?? null,
      awayScore: m.awayScore ?? null,
      status,
      minute: m.minute ?? null,
      kickoff: m.kickoff,
      date: nairobiDay(m.kickoff),
      note: m.note ?? null,
      round: m.round ?? null,
      gate: upcoming ? gateText(m) : null,
      fixtureNote: fixtureNoteOf(m, now) || null,
      offers: openOffers(m, now),
      ticket: buyTicket(m, now),
      national: homeObj?.isNational === true || awayObj?.isNational === true,
      order: typeof comp.displayOrder === 'number' ? comp.displayOrder : 9999,
      derby: m.isDerby === true,
      relegation: m.isRelegationBattle === true,
    })
  }

  // national team fixtures first, then competitions in their Livescore order, then by kickoff time
  return rows.sort(
    (a, b) =>
      Number(b.national) - Number(a.national) ||
      a.order - b.order ||
      a.competition.localeCompare(b.competition) ||
      a.kickoff.localeCompare(b.kickoff) ||
      Number(LIVE.includes(b.status)) - Number(LIVE.includes(a.status)),
  )
}

/** Ids of the active competitions, limited to one sport when given. */
async function competitionIds(sportSlug?: string): Promise<(number | string)[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'competitions',
    where: { active: { not_equals: false } },
    limit: 1000,
    depth: 1,
    pagination: false,
  })
  return (res.docs as any[])
    .filter((c) => {
      if (!sportSlug) return true
      const sport = typeof c.sport === 'object' && c.sport ? c.sport : null
      return sport?.slug === sportSlug
    })
    .map((c) => c.id)
}

/**
 * The days of one month (month = "YYYY-MM") that have at least one visible match, as Nairobi
 * dates "YYYY-MM-DD". Used by the calendar to highlight match days.
 */
export async function matchDays(month: string, sportSlug?: string): Promise<Set<string>> {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return new Set()
  const ids = await competitionIds(sportSlug)
  if (!ids.length) return new Set()

  const [y, m] = month.split('-').map(Number)
  const ny = m === 12 ? y + 1 : y
  const nm = m === 12 ? 1 : m + 1
  const start = `${month}-01T00:00:00+03:00`
  const end = `${ny}-${String(nm).padStart(2, '0')}-01T00:00:00+03:00`

  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: start } },
        { kickoff: { less_than: end } },
        { hidden: { not_equals: true } },
        { competition: { in: ids } },
      ],
    },
    select: { kickoff: true },
    limit: 5000,
    depth: 0,
    pagination: false,
  })
  return new Set((res.docs as any[]).map((d) => nairobiDay(d.kickoff)))
}

/**
 * The nearest day before ("prev") or after ("next") the given date that has a visible match, as
 * "YYYY-MM-DD", or null when there is none. Skips empty days when scrolling through the results.
 */
export async function adjacentMatchDay(
  date: string,
  dir: 'prev' | 'next',
  sportSlug?: string,
): Promise<string | null> {
  const ids = await competitionIds(sportSlug)
  if (!ids.length) return null

  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        dir === 'prev'
          ? { kickoff: { less_than: `${date}T00:00:00+03:00` } }
          : { kickoff: { greater_than: `${date}T23:59:59.999+03:00` } },
        { hidden: { not_equals: true } },
        { competition: { in: ids } },
      ],
    },
    sort: dir === 'prev' ? '-kickoff' : 'kickoff',
    select: { kickoff: true },
    limit: 1,
    depth: 0,
  })
  const hit = (res.docs as any[])[0]
  return hit ? nairobiDay(hit.kickoff) : null
}

