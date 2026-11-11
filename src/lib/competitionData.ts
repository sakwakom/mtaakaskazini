/**
 * competitionData.ts
 * Queries for the Livescores competition pages.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './articles'
import { eventsOf, standings, topScorers, cleanSheets, goalkeeperCleanSheets } from './standings'
import { byGroup } from './gkStats'
import { teamResults } from './teamResults'
import { buildTables } from './standingsViews'

export type CompetitionLite = {
  id: number
  name: string
  country: string | null
  sport: string
  sportSlug?: string
  order?: number
}
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const zoneOf = (name: string) =>
  String(name)
    .split(/\s[\u2013\u2014-]\s/)
    .pop()!
    .trim()

// CACHE 1: The Sidebar List (Small payload, safe to cache)
export const listCompetitions = unstable_cache(
  async (): Promise<CompetitionLite[]> => {
    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'competitions',
      where: { active: { not_equals: false } },
      sort: 'name',
      limit: 200,
      depth: 1,
      select: { name: true, country: true, sport: true, displayOrder: true },
    })
    return (res.docs as any[]).map((c) => ({
      id: c.id,
      name: c.name,
      country: c.country ?? null,
      sport: typeof c.sport === 'object' && c.sport ? c.sport.name : 'Other',
      sportSlug: typeof c.sport === 'object' && c.sport ? String(c.sport.slug ?? '') : '',
      order: typeof c.displayOrder === 'number' ? c.displayOrder : 9999,
    }))
  },
  ['list-competitions'],
  { revalidate: 300, tags: ['competitions'] },
)

// CACHE 2: The Full Competition Data (No longer wrapped in unstable_cache to prevent 2MB limit error)
export async function loadCompetition(id: number) {
  const payload = await getPayloadClient()
  const comp: any = await payload
    .findByID({ collection: 'competitions', id, depth: 1 })
    .catch(() => null)
  if (!comp || comp.active === false) return null

  const parentId = idOf(comp.parent)
  const family = parentId
    ? ((
        await payload.find({
          collection: 'competitions',
          where: { and: [{ parent: { equals: parentId } }, { active: { not_equals: false } }] },
          limit: 50,
          depth: 0,
          pagination: false,
        })
      ).docs as any[])
    : []
  const ids = family.length > 1 ? family.map((c) => c.id) : [id]
  const zones = new Map<string, string>(family.map((c) => [String(c.id), zoneOf(c.name)]))

  const now = Date.now()
  const raw = (
    await payload.find({
      collection: 'matches',
      where: { and: [{ competition: { in: ids } }, { hidden: { not_equals: true } }] },
      sort: 'kickoff',
      limit: 2000,
      pagination: false,
      depth: 0, // <-- CRITICAL: Prevents 5.9MB payload
      select: {
        kickoff: true,
        status: true,
        homeScore: true,
        awayScore: true,
        home: true,
        away: true,
        homeTeam: true,
        awayTeam: true,
        group: true,
        round: true,
        events: true,
        isNeutral: true,
        label: true,
        note: true,
        resultType: true,
      },
    })
  ).docs as any[]

  const matches = raw.map((m) => ({
    ...m,
    group:
      String(m.group ?? '').trim() ||
      (ids.length > 1 ? zones.get(String(idOf(m.competition))) : m.group),
    status: m.status === 'scheduled' && new Date(m.kickoff).getTime() <= now ? 'live' : m.status,
  }))

  const matchIds = matches.map((m) => m.id)

  const teamIds = new Set<number>()
  for (const m of matches) {
    if (idOf(m.homeTeam)) teamIds.add(Number(idOf(m.homeTeam)))
    if (idOf(m.awayTeam)) teamIds.add(Number(idOf(m.awayTeam)))
  }

  const [lineups, teams] = await Promise.all([
    matchIds.length
      ? payload
          .find({
            collection: 'lineups',
            where: { match: { in: matchIds } },
            limit: 5000,
            pagination: false,
            depth: 2,
          })
          .then((r) => r.docs)
      : Promise.resolve([] as any[]),
    teamIds.size
      ? payload.find({
          collection: 'teams',
          where: { id: { in: Array.from(teamIds) } },
          limit: teamIds.size,
          pagination: false,
          depth: 1,
          select: { name: true, displayName: true, logo: true },
        })
      : Promise.resolve({ docs: [] as any[] }),
  ])

  const logos: Record<string, string> = {}
  for (const t of teams.docs as any[])
    if (t.logo?.url) {
      logos[
        String(t.displayName || t.name)
          .trim()
          .toLowerCase()
      ] = t.logo.url
    }

  const events = eventsOf(matches)
  const tables = buildTables(matches, comp.pointsWin ?? 3, comp.pointsDraw ?? 1)
  const groups = byGroup(matches, lineups)

  return {
    comp,
    matches,
    events,
    lineups: lineups as any[],
    logos,
    precomputed: {
      tables,
      scorers: groups.scorers,
      keepers: groups.keepers,
      results: teamResults(matches),
    },
  }
}
