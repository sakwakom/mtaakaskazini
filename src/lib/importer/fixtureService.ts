/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'
import { normalizePlayerName } from './normalizer'
import { importerCache, invalidateStadiumImporterCache, withRetry } from './resilience'
import type { DuplicateCandidate, DuplicateConflictPayload } from './types'


export async function findOrInspectStadium(params: {
  payload: Payload
  stadiumName: string
  location?: string
  county?: string
  allowKeepBoth?: boolean
}): Promise<
  | { status: 'matched'; stadium: any }
  | { status: 'not-found' }
  | { status: 'conflict'; conflict: DuplicateConflictPayload }
> {
  const { payload, stadiumName, location, county, allowKeepBoth } = params
  const normTarget = normalizePlayerName(stadiumName)
  if (!normTarget) return { status: 'not-found' }

  let allStadiums = importerCache.get<any[]>('stadiums:all')
  if (!allStadiums) {
    const res = await withRetry(
      () =>
        payload.find({
          collection: 'stadiums',
          limit: 500,
          depth: 0,
          overrideAccess: true,
        }),
      { label: 'Fetch stadiums directory' },
    )
    allStadiums = res.docs as any[]
    importerCache.set('stadiums:all', allStadiums, 120_000)
  }

  const tokens = normTarget
    .split(' ')
    .filter((t) => t.length >= 3 && t !== 'stadium' && t !== 'ground')
  const candidates = allStadiums.filter((s) => {
    const sNorm = normalizePlayerName(s.name)
    if (sNorm === normTarget) return true
    if (tokens.length > 0 && tokens.every((t) => sNorm.includes(t))) return true
    return false
  })

  if (candidates.length === 0) return { status: 'not-found' }

  // Exact single match whose location/county also agrees -> auto-select
  if (candidates.length === 1 && !allowKeepBoth) {
    const only = candidates[0]
    const locMatches =
      !location || normalizePlayerName(only.location).includes(normalizePlayerName(location))
    const countyMatches =
      !county || normalizePlayerName(only.county) === normalizePlayerName(county)
    if (locMatches && countyMatches) {
      return { status: 'matched', stadium: only }
    }
  }

  // Multiple venues (e.g., Vision Stadium Ngong vs Vision Stadium Kawangware) or location mismatch
  const formatted: DuplicateCandidate[] = await Promise.all(
    candidates.map(async (s) => {
      const mCount = await payload
        .count({
          collection: 'matches',
          where: { stadium: { equals: s.id } },
          overrideAccess: true,
        })
        .catch(() => ({ totalDocs: 0 }))
      return {
        id: s.id,
        title: String(s.name),
        subtitle:
          [s.location, s.county, s.constituency].filter(Boolean).join(' \u2022 ') || 'Location unset',
        metadata: {
          location: s.location ?? null,
          county: s.county ?? null,
          capacity: s.capacity ?? null,
          hireCost: s.hireCost ?? null,
          ownership: s.ownership ?? null,
        },
        usageCount: mCount.totalDocs,
      }
    }),
  )

  return {
    status: 'conflict',
    conflict: {
      code: 'DUPLICATE_STADIUM',
      message: `Found ${formatted.length} existing stadium(s) matching "${stadiumName}". Compare locations below before deciding.`,
      incoming: { name: stadiumName, location: location ?? null, county: county ?? null },
      candidates: formatted,
      allowKeepBoth: true,
    },
  }
}

export async function createFixtureWithChecks(params: {
  payload: Payload
  user: any
  competitionId: string | number
  round: string
  homeTeamId: string | number
  awayTeamId: string | number
  kickoff: string
  stadiumId?: string | number | null
  stadiumInput?: {
    name: string
    location: string
    county: string
    ownership: 'public' | 'private'
    privateOwnerType?: string
    forceDistinctName?: string
  }
  ignoreDuplicateFixture?: boolean
}) {
  const { payload, user, competitionId, round, homeTeamId, awayTeamId, kickoff } = params

  if (String(homeTeamId) === String(awayTeamId)) {
    throw new Error('Home team and away team cannot be the same team.')
  }

  // 1. Check duplicate fixtures in this competition (same pairing + same round or within 24h)
  if (!params.ignoreDuplicateFixture) {
    const kickoffMs = Date.parse(kickoff)
    const dayStart = new Date(kickoffMs - 24 * 3600_000).toISOString()
    const dayEnd = new Date(kickoffMs + 24 * 3600_000).toISOString()

    const dupRes = await withRetry(
      () =>
        payload.find({
          collection: 'matches',
          where: {
            and: [
              { competition: { equals: competitionId } },
              {
                or: [
                  {
                    and: [
                      { homeTeam: { equals: homeTeamId } },
                      { awayTeam: { equals: awayTeamId } },
                    ],
                  },
                  {
                    and: [
                      { homeTeam: { equals: awayTeamId } },
                      { awayTeam: { equals: homeTeamId } },
                    ],
                  },
                ],
              },
              {
                or: [
                  ...(round ? [{ round: { equals: round } }] : []),
                  {
                    and: [
                      { kickoff: { greater_than_equal: dayStart } },
                      { kickoff: { less_than_equal: dayEnd } },
                    ],
                  },
                ],
              },
            ],
          } as any,
          limit: 10,
          depth: 1,
          overrideAccess: true,
        }),
      { label: 'Check duplicate fixtures in competition' },
    )

    if (dupRes.docs.length > 0) {
      const candidates: DuplicateCandidate[] = (dupRes.docs as any[]).map((m) => ({
        id: m.id,
        title: String(m.label ?? `${m.home} vs ${m.away}`),
        subtitle: `Round: ${m.round ?? 'n/a'} \u2022 Kickoff: ${m.kickoff} \u2022 Status: ${m.status}`,
        metadata: {
          round: m.round ?? null,
          kickoff: m.kickoff,
          status: m.status,
          stadium: typeof m.stadium === 'object' ? m.stadium?.name : (m.stadium ?? null),
        },
        usageCount: 1,
      }))

      return {
        status: 'conflict' as const,
        conflict: {
          code: 'DUPLICATE_FIXTURE' as const,
          message:
            'A matching fixture already exists in this competition. Reuse the existing match or confirm if this is a distinct leg/replay.',
          incoming: { competitionId, round, homeTeamId, awayTeamId, kickoff },
          candidates,
          allowKeepBoth: true,
        },
      }
    }
  }

  // 2. Resolve or create stadium (stadium-first rule)
  let resolvedStadiumId = params.stadiumId ?? null
  if (!resolvedStadiumId && params.stadiumInput?.name) {
    if (!params.stadiumInput.forceDistinctName) {
      const check = await findOrInspectStadium({
        payload,
        stadiumName: params.stadiumInput.name,
        location: params.stadiumInput.location,
        county: params.stadiumInput.county,
      })
      if (check.status === 'conflict') {
        return { status: 'conflict' as const, conflict: check.conflict }
      }
      if (check.status === 'matched') {
        resolvedStadiumId = check.stadium.id
      }
    }

    if (!resolvedStadiumId) {
      const newStadium: any = await payload.create({
        collection: 'stadiums',
        user,
        overrideAccess: false,
        data: {
          name: params.stadiumInput.forceDistinctName || params.stadiumInput.name.trim(),
          country: 'Kenya',
          location: params.stadiumInput.location,
          county: params.stadiumInput.county,
          ownership: params.stadiumInput.ownership,
          ...(params.stadiumInput.privateOwnerType
            ? { privateOwnerType: params.stadiumInput.privateOwnerType }
            : {}),
        } as any,
      })
      resolvedStadiumId = newStadium.id
      invalidateStadiumImporterCache()
    }
  }

  // 3. Create the fixture via Payload (enforcing user ACLs + Matches hooks)
  const created = await payload.create({
    collection: 'matches',
    user,
    overrideAccess: false,
    data: {
      competition: competitionId,
      round,
      homeTeam: homeTeamId,
      awayTeam: awayTeamId,
      kickoff,
      ...(resolvedStadiumId ? { stadium: resolvedStadiumId } : {}),
      status: 'scheduled',
    } as any,
  })

  return { status: 'created' as const, match: created }
}


