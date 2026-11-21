/**
 * sportsSide.ts
 * Data for the /sports sidebar and the Analyst home: the NEXT set of matches (the next day that has
 * matches from now, even when it is not today, with matches in progress counted), the most recent
 * results, and the top rows of a league table found by name (the latest season of the competition).
 * Matches in active competitions only; hidden matches are left out. Matches sort by the
 * competition's Livescore order, then by kickoff.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { standings, type StandingRow } from './standings'
import { rugbyOptsOf, rugbyTables } from './rugbyStandings'

const TZ = 'Africa/Nairobi'
const dayOf = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ })
const SELECT = {
  home: true,
  away: true,
  homeScore: true,
  awayScore: true,
  status: true,
  kickoff: true,
  competition: true,
} as const

export type Side = {
  id: number
  home: string
  away: string
  homeScore: number | null
  awayScore: number | null
  live: boolean
  kickoff: string
  day: string
  competition: string
  order: number
}

function shape(m: any): Side | null {
  const c = m.competition && typeof m.competition === 'object' ? m.competition : null
  if (!c || c.active === false) return null
  const now = Date.now()
  const kicked = new Date(m.kickoff).getTime() <= now
  return {
    id: m.id,
    home: String(m.home ?? ''),
    away: String(m.away ?? ''),
    homeScore: m.homeScore ?? null,
    awayScore: m.awayScore ?? null,
    live: ['live', 'halftime'].includes(m.status) || (m.status === 'scheduled' && kicked),
    kickoff: m.kickoff,
    day: dayOf(m.kickoff),
    competition: String(c.name ?? ''),
    order: typeof c.displayOrder === 'number' ? c.displayOrder : 9999,
  }
}
const byOrder = (a: Side, b: Side) =>
  a.order - b.order ||
  a.competition.localeCompare(b.competition) ||
  a.kickoff.localeCompare(b.kickoff)

export async function nextMatches(
  max = 8,
): Promise<{ day: string; rows: Side[]; more: number } | null> {
  const payload = await getPayloadClient()
  const from = new Date(Date.now() - 3 * 3600_000).toISOString()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: from } },
        { status: { in: ['scheduled', 'live', 'halftime'] } },
        { hidden: { not_equals: true } },
      ],
    },
    sort: 'kickoff',
    limit: 120,
    depth: 1,
    select: SELECT as any,
  })
  const rows = (res.docs as any[]).map(shape).filter((r): r is Side => r !== null)
  if (!rows.length) return null
  const day = rows[0].day
  const same = rows.filter((r) => r.day === day).sort(byOrder)
  return { day, rows: same.slice(0, max), more: Math.max(0, same.length - max) }
}

export async function recentResults(max = 8): Promise<Side[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: { and: [{ status: { equals: 'finished' } }, { hidden: { not_equals: true } }] },
    sort: '-kickoff',
    limit: 60,
    depth: 1,
    select: SELECT as any,
  })
  return (res.docs as any[])
    .map(shape)
    .filter((r): r is Side => r !== null)
    .slice(0, max)
}

export async function leagueTop5(
  pattern: RegExp,
): Promise<{ id: number; name: string; rows: StandingRow[] } | null> {
  const payload = await getPayloadClient()
  const comps = (
    await payload.find({ collection: 'competitions', limit: 500, depth: 0, pagination: false })
  ).docs as any[]
  const hit = comps
    .filter((c) => c.active !== false && pattern.test(String(c.name)))
    .sort((a, b) => String(b.season ?? '').localeCompare(String(a.season ?? '')) || b.id - a.id)[0]
  if (!hit) return null
  const rugbyOpts = hit.rugbyPoints?.enabled
    ? rugbyOptsOf(await payload.findByID({ collection: 'competitions', id: hit.id, depth: 1 }).catch(() => null))
    : undefined
  const ms = (
    await payload.find({
      collection: 'matches',
      where: { and: [{ competition: { equals: hit.id } }, { hidden: { not_equals: true } }] },
      select: {
        home: true,
        away: true,
        homeScore: true,
        awayScore: true,
        status: true,
        group: true,
        ...(rugbyOpts ? { round: true, homeTries: true, awayTries: true, events: true, resultType: true } : {}),
      } as any,
      limit: 2000,
      pagination: false,
      depth: 0,
    })
  ).docs as any[]
  const table = rugbyOpts ? rugbyTables(ms, hit.pointsWin ?? 3, hit.pointsDraw ?? 1, rugbyOpts).league[0] : standings(ms, hit.pointsWin ?? 3, hit.pointsDraw ?? 1)[0]
  return { id: hit.id, name: String(hit.name), rows: (table?.rows ?? []).slice(0, 5) }
}
