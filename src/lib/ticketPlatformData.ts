/**
 * ticketPlatformData.ts
 * Loads what every ticket platform page needs, in one place: it reads the competitions, the
 * matches (not hidden, not postponed) and the Buy ticket clicks, checks the filters from the page
 * address (season, organiser, one competition, competition gender, all matches or played only),
 * and returns the rows already filtered, plus the lists the filter drop-downs need. Competitions
 * are narrowed in the database; the season is worked out per match (the competition's season, or
 * the season of the kickoff) and applied after. The organiser list ignores capital letters, so
 * "FKF" and "fkf" are one organiser.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Where } from 'payload'
import { getPayloadClient } from './articles'
import { rowsOf, type Filters, type PRow } from './ticketPlatformStats'

const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const GENDERS = ['men', 'women', 'mixed'] as const

export type PlatformData = {
  filters: Filters
  seasons: string[]
  organisers: string[]
  comps: { id: number; name: string }[]
  rows: PRow[]
}

export async function loadPlatformData(
  sp: Record<string, string | string[] | undefined>,
): Promise<PlatformData> {
  const get = (k: string) => {
    const v = sp[k]
    return Array.isArray(v) ? v[0] : v
  }
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({ collection: 'competitions', sort: 'name', limit: 500, depth: 0 })
  ).docs as any[]

  // organisers, ignoring capital letters: the first spelling found is the one shown
  const seen = new Map<string, string>()
  for (const c of comps) {
    const o = clean(c.organiser)
    if (o && !seen.has(o.toLowerCase())) seen.set(o.toLowerCase(), o)
  }
  const organisers = [...seen.values()].sort((a, b) => a.localeCompare(b))

  const wantedOrg = clean(get('organiser')).toLowerCase()
  const organiser = seen.get(wantedOrg)
  const compId = comps.find((c) => String(c.id) === get('competition'))?.id as number | undefined
  const gender = GENDERS.find((g) => g === get('gender'))
  const scope: 'all' | 'played' = get('scope') === 'played' ? 'played' : 'all'

  const narrowed = Boolean(compId || organiser || gender)
  const ids = comps
    .filter(
      (c) =>
        (!compId || c.id === compId) &&
        (!organiser || clean(c.organiser).toLowerCase() === organiser.toLowerCase()) &&
        (!gender || c.gender === gender),
    )
    .map((c) => c.id)

  const and: Where[] = [{ hidden: { not_equals: true } }, { status: { not_equals: 'postponed' } }]
  if (narrowed) and.push({ competition: { in: ids.length ? ids : [-1] } })

  const [matchesRes, clicksRes] = await Promise.all([
    payload.find({
      collection: 'matches',
      where: { and },
      select: {
        competition: true,
        homeTeam: true,
        awayTeam: true,
        home: true,
        away: true,
        kickoff: true,
        round: true,
        isNeutral: true,
        status: true,
        ticketPlatform: true,
        saleChannel: true,
        freeEntry: true,
        totalAttendance: true,
        gateCollection: true,
        regular: true,
        stadium: true,
        venueHireCost: true,
        freeVenueUse: true,
      },
      limit: 20000,
      pagination: false,
      depth: 1,
    }),
    payload.find({
      collection: 'ticket-clicks',
      select: { match: true },
      limit: 50000,
      pagination: false,
      depth: 0,
    }),
  ])

  const clicks = new Map<number, number>()
  for (const c of clicksRes.docs as any[]) {
    const id = typeof c.match === 'object' ? c.match?.id : c.match
    if (id != null) clicks.set(id, (clicks.get(id) ?? 0) + 1)
  }

  const built = rowsOf(matchesRes.docs as any[], clicks)
  const seasons = [...new Set(built.map((r) => r.season))].sort().reverse()
  const season =
    get('season') && seasons.includes(get('season') as string) ? get('season') : undefined
  const rows = built.filter(
    (r) => (!season || r.season === season) && (scope === 'all' || r.played),
  )

  return {
    filters: { season, organiser, competition: compId, gender, scope },
    seasons,
    organisers,
    comps: comps.map((c) => ({ id: c.id as number, name: String(c.name) })),
    rows,
  }
}

