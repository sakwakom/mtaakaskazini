/**
 * apiTeams.ts
 * Syncs teams for one API competition and season: one call to the teams endpoint, then for each
 * team returned, links it to a Team record (by API team ID first, then by name), fills in a missing
 * API team ID and country, and creates the team if it is new. It never overwrites an existing logo,
 * name or ID. The logo is downloaded only when the team has none. Costs one call per run.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { callApi, type Budget } from './apiFootball'
import { storeImage } from './upload'

export async function syncTeams(b: Budget, key: string, leagueId: number, season: number) {
  const payload = await getPayloadClient()
  const rows = await callApi(b, key, `teams?league=${leagueId}&season=${season}`)
  const existing = (
    await payload.find({ collection: 'teams', limit: 2000, depth: 0, overrideAccess: true })
  ).docs as any[]
  const byApi = new Map(existing.filter((t) => t.apiTeamId).map((t) => [t.apiTeamId, t]))
  const byName = new Map(existing.map((t) => [String(t.name).trim().toLowerCase(), t]))

  const log = { created: 0, linked: 0, logosAdded: 0, untouched: 0 }
  for (const r of rows) {
    const apiId: number = r.team.id
    const name: string = r.team.name
    const logoUrl: string | null = r.team.logo ?? null
    let team = byApi.get(apiId) ?? byName.get(name.trim().toLowerCase())

    if (!team) {
      team = await payload.create({
        collection: 'teams',
        data: { name, country: r.team.country ?? undefined, apiTeamId: apiId } as any,
        overrideAccess: true,
      })
      log.created++
      byName.set(name.trim().toLowerCase(), team)
      byApi.set(apiId, team)
      continue
    }

    const patch: Record<string, unknown> = {}
    if (!team.apiTeamId) patch.apiTeamId = apiId
    if (!team.country && r.team.country) patch.country = r.team.country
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
  return { teams: rows.length, ...log }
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
