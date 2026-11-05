/**
 * competitionData.ts
 * Queries for the Livescores competition pages: the active competitions (for the sidebar, with
 * sport and Livescore order), and everything one competition needs: its details, its visible
 * matches in date order, goal events, the lineups and a name to logo map. A competition WITH a
 * parent is shown together with its siblings (the other competitions under the same parent, e.g.
 * WNSL Zone A and Zone B), each zone becoming a group named from the end of its name. A competition
 * with no parent is shown alone: a parent league never pulls in its children. A scheduled match
 * whose kickoff has passed is reported as live, matching the daily livescore.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { eventsOf } from './standings'

export type CompetitionLite = {
  id: number
  name: string
  country: string | null
  sport: string
  order?: number
}
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const zoneOf = (name: string) =>
  String(name)
    .split(/\s[\u2013\u2014-]\s/)
    .pop()!
    .trim()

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
    order: typeof c.displayOrder === 'number' ? c.displayOrder : 9999,
  }))
}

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
      depth: 1,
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
    payload.find({ collection: 'teams', limit: 3000, pagination: false, depth: 1 }),
  ])
  const logos: Record<string, string> = {}
  for (const t of teams.docs as any[])
    if (t.logo?.url)
      logos[
        String(t.displayName || t.name)
          .trim()
          .toLowerCase()
      ] = t.logo.url

  return { comp, matches, events: eventsOf(matches), lineups: lineups as any[], logos }
}
