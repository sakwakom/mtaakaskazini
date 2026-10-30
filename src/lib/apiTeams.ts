/**
 * apiTeams.ts
 * Syncs teams for one API competition and season: one call to the teams endpoint, then for each
 * team returned, links it to a Team record (by API team ID first, then by name), fills in a missing
 * API team ID, country and sport, and creates the team if it is new. API-Football is football only,
 * so new teams are created as Football teams, with the gender of the competition (men's unless the
 * competition is a women's one). It never overwrites an existing logo, name, ID or gender. A team
 * that already exists with another sport (e.g. a Rugby team with the same name), or with a
 * different gender than the competition, is NOT linked: it is skipped and reported, so an API ID can
 * never be attached to the wrong team. The Football sport is looked up first, so no API call is
 * spent if it is missing. The logo is downloaded only when the team has none. Costs one call per
 * run.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { callApi, type Budget } from './apiFootball'
import { storeImage } from './upload'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const nameKey = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()

export type TeamSyncOptions = { gender?: 'men' | 'women' } // undefined: a mixed competition

export async function syncTeams(
  b: Budget,
  key: string,
  leagueId: number,
  season: number,
  opts: TeamSyncOptions = {},
) {
  const payload = await getPayloadClient()

  // API-Football is football only: find the Football sport before spending an API call
  const fb = await payload.find({
    collection: 'sports',
    where: { slug: { equals: 'football' } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const footballId = (fb.docs[0] as any)?.id
  if (footballId == null)
    throw new Error(
      'No sport with the slug "football" exists. Add it under Sports first, so synced teams are set to Football.',
    )

  const rows = await callApi(b, key, `teams?league=${leagueId}&season=${season}`)
  const existing = (
    await payload.find({ collection: 'teams', limit: 2000, depth: 0, overrideAccess: true })
  ).docs as any[]
  const byApi = new Map(existing.filter((t) => t.apiTeamId).map((t) => [t.apiTeamId, t]))
  const byName = new Map(existing.map((t) => [nameKey(t.name), t]))

  const log = {
    created: 0,
    linked: 0,
    logosAdded: 0,
    untouched: 0,
    skippedOtherSport: 0,
    skippedOtherGender: 0,
  }
  const skipped: string[] = []
  for (const r of rows) {
    const apiId: number = r.team.id
    const name: string = r.team.name
    const logoUrl: string | null = r.team.logo ?? null
    let team = byApi.get(apiId) ?? byName.get(nameKey(name))

    if (!team) {
      team = await payload.create({
        collection: 'teams',
        data: {
          name,
          country: r.team.country ?? undefined,
          apiTeamId: apiId,
          sport: footballId,
          gender: opts.gender ?? 'men',
        } as any,
        overrideAccess: true,
      })
      log.created++
      byName.set(nameKey(name), team)
      byApi.set(apiId, team)
      continue
    }

    // never attach an API ID to a team of another sport, or of the other gender
    const sport = idOf(team.sport)
    if (sport != null && String(sport) !== String(footballId)) {
      log.skippedOtherSport++
      skipped.push(`${team.name} is not a football team`)
      continue
    }
    if (opts.gender && team.gender && team.gender !== opts.gender) {
      log.skippedOtherGender++
      skipped.push(
        `${team.name} is a ${team.gender === 'women' ? "women's" : "men's"} team, but this competition is for ${opts.gender === 'women' ? 'women' : 'men'}`,
      )
      continue
    }

    const patch: Record<string, unknown> = {}
    if (!team.apiTeamId) patch.apiTeamId = apiId
    if (!team.country && r.team.country) patch.country = r.team.country
    if (sport == null) patch.sport = footballId
    if (!team.logo && logoUrl) {
      const logo = await fetchLogo(logoUrl, name)
      if (logo) {
        patch.logo = logo
        log.logosAdded++
      }
    }
    if (Object.keys(patch).length) {
      await payload.update({
        collection: 'teams',
        id: team.id,
        data: patch as any,
        overrideAccess: true,
      })
      log.linked++
    } else {
      log.untouched++
    }
  }
  return { teams: rows.length, ...log, skipped: skipped.slice(0, 10) }
}

/** Downloads a logo and stores it in the Media library. Returns null if the download fails. */
async function fetchLogo(url: string, name: string): Promise<number | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return null
    const type = (res.headers.get('content-type') ?? '').split(';')[0]
    const ext =
      type === 'image/png'
        ? 'png'
        : type === 'image/webp'
          ? 'webp'
          : type === 'image/jpeg'
            ? 'jpg'
            : null
    if (!ext) return null
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length > 3 * 1024 * 1024) return null
    return storeImage({ buf, type, ext }, `${name} logo`)
  } catch {
    return null
  }
}
