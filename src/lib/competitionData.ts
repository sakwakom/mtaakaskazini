/**
 * competitionData.ts
 * Queries for the Livescores competition pages: the active competitions (for the sidebar, with their
 * sport), and everything one competition needs: its details, its visible matches in date order, its
 * goal events (with the linked squad player loaded) and the lineups of those matches. A scheduled
 * match whose kickoff has passed is reported as live, matching the daily livescore.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'

export type CompetitionLite = { id: number; name: string; country: string | null; sport: string }

export async function listCompetitions(): Promise<CompetitionLite[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'competitions',
    where: { active: { not_equals: false } },
    sort: 'name',
    limit: 200,
    depth: 1,
  })
  return (res.docs as any[]).map((c) => ({
    id: c.id,
    name: c.name,
    country: c.country ?? null,
    sport: typeof c.sport === 'object' && c.sport ? c.sport.name : 'Other',
  }))
}

export async function loadCompetition(id: number) {
  const payload = await getPayloadClient()
  const comp: any = await payload
    .findByID({ collection: 'competitions', id, depth: 1 })
    .catch(() => null)
  if (!comp || comp.active === false) return null

  const now = Date.now()
  const raw = (
    await payload.find({
      collection: 'matches',
      where: { and: [{ competition: { equals: id } }, { hidden: { not_equals: true } }] },
      sort: 'kickoff',
      limit: 2000,
      pagination: false,
      depth: 0,
    })
  ).docs as any[]

  // a scheduled match whose kickoff has passed is live until staff mark it finished
  const matches = raw.map((m) => ({
    ...m,
    status: m.status === 'scheduled' && new Date(m.kickoff).getTime() <= now ? 'live' : m.status,
  }))
  const matchIds = matches.map((m) => m.id)

  const [events, lineups] = await Promise.all([
    payload.find({
      collection: 'match-events',
      where: { competition: { equals: id } },
      limit: 5000,
      pagination: false,
      depth: 2,
    }),
    matchIds.length
      ? payload.find({
          collection: 'lineups',
          where: { match: { in: matchIds } },
          limit: 5000,
          pagination: false,
          depth: 2,
        })
      : Promise.resolve({ docs: [] as any[] }),
  ])

  return { comp, matches, events: events.docs as any[], lineups: lineups.docs as any[] }
}
