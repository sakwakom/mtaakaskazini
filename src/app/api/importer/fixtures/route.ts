/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { isStaff } from '@/access/roles'
import { createFixtureWithChecks } from '@/lib/importer/fixtureService'
import { getClientIp } from '@/lib/requestIp'
import {
  enforceRateLimit,
  importerCache,
  ImporterTimeoutError,
  RateLimitError,
  withRetry,
} from '@/lib/importer/resilience'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

const STADIUM_ALIASES: Record<string, string> = {
  'kpa sports club': 'mbaraki',
}

const TEAM_ALIASES: Record<string, string> = {
  'soccer assasins': 'madira soccer assassins',
  'soccer assassins': 'madira soccer assassins',
}

function normStr(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\b(fc|sc|afc|grounds|stadium|stadiums|sports|centre|center|club|sch|school)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function resolveTeamWithAliases(
  rawTeamIdOrName: any,
  teams: any[],
  expectedGender: 'male' | 'female' | null,
) {
  if (!rawTeamIdOrName) return null
  const byId = teams.find((t) => String(t.id) === String(idOf(rawTeamIdOrName)))
  if (byId) return byId

  const rawText = String(rawTeamIdOrName).trim()
  const normKey = normStr(rawText)
  const aliased = TEAM_ALIASES[normKey] || rawText
  const target = normStr(aliased)

  return (
    teams.find((t) => {
      if (expectedGender === 'female' && (t.gender === 'men' || t.gender === 'male')) return false
      if (expectedGender === 'male' && (t.gender === 'women' || t.gender === 'female')) return false
      const tn = normStr(t.name)
      if (!target || !tn) return false
      if (tn === target) return true
      return target.length >= 4 && tn.length >= 4 && (tn.includes(target) || target.includes(tn))
    }) ?? null
  )
}

function resolveStadiumWithAliases(rawStadiumIdOrName: any, stadiums: any[]) {
  if (!rawStadiumIdOrName) return null
  const byId = stadiums.find((s) => String(s.id) === String(idOf(rawStadiumIdOrName)))
  if (byId) return byId

  const rawText = String(rawStadiumIdOrName).trim().toLowerCase()
  const aliased = STADIUM_ALIASES[rawText] || rawText
  const target = normStr(aliased)
  if (!target) return null

  return (
    stadiums.find((s) => {
      const sn = normStr(s.name)
      if (!sn) return false
      if (sn === target) return true
      if (target.length >= 4 && sn.length >= 4 && (sn.includes(target) || target.includes(sn))) return true
      const pw = target.split(' ').filter((w) => w.length >= 3)
      const dw = sn.split(' ').filter((w) => w.length >= 3)
      return pw.length > 0 && pw.every((w) => dw.some((d) => d === w || d.startsWith(w) || w.startsWith(d)))
    }) ?? null
  )
}

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`fixtures:${user.id}:${getClientIp(req.headers)}`, 20, 60_000)

    const body = await req.json()
    const competitionId = idOf(body?.competitionId)
    const round = String(body?.round ?? '').trim()
    const kickoff = String(body?.kickoff ?? '').trim()

    if (!competitionId || !kickoff) {
      return NextResponse.json(
        { error: 'competitionId, homeTeamId, awayTeamId, and kickoff are required.' },
        { status: 400 },
      )
    }

    const compDoc: any = await withRetry(
      () =>
        payload.findByID({
          collection: 'competitions',
          id: competitionId,
          depth: 0,
          overrideAccess: true,
        }),
      { label: 'Load competition for fixture import' },
    ).catch(() => null)

    const compName = String(compDoc?.name ?? '').toLowerCase()
    const expectedGender: 'male' | 'female' | null =
      compDoc?.gender === 'women' || compDoc?.gender === 'female'
        ? 'female'
        : compDoc?.gender === 'men' || compDoc?.gender === 'male'
          ? 'male'
          : compName.includes('women') || compName.includes('starlets') || compName.includes('queens')
            ? 'female'
            : null

    let teams = importerCache.get<any[]>('teams:all')
    if (!teams) {
      const teamsRes = await withRetry(
        () => payload.find({ collection: 'teams', limit: 5000, depth: 0, overrideAccess: true }),
        { label: 'Fetch teams directory' },
      )
      teams = teamsRes.docs as any[]
      importerCache.set('teams:all', teams, 120_000)
    }

    let stadiums = importerCache.get<any[]>('stadiums:all')
    if (!stadiums) {
      const stadiumsRes = await withRetry(
        () => payload.find({ collection: 'stadiums', limit: 5000, depth: 0, overrideAccess: true }),
        { label: 'Fetch stadiums directory' },
      )
      stadiums = stadiumsRes.docs as any[]
      importerCache.set('stadiums:all', stadiums, 120_000)
    }

    const homeTeam = resolveTeamWithAliases(
      body?.homeTeamId ?? body?.homeTeamName,
      teams,
      expectedGender,
    )
    const awayTeam = resolveTeamWithAliases(
      body?.awayTeamId ?? body?.awayTeamName,
      teams,
      expectedGender,
    )

    if (!homeTeam?.id || !awayTeam?.id) {
      return NextResponse.json(
        { error: 'Could not resolve homeTeam or awayTeam (check team names, aliases, or gender scope).' },
        { status: 400 },
      )
    }

    let stadiumId: string | number | null = body?.stadiumId ? idOf(body.stadiumId) : null
    const stadiumInput = body?.stadiumInput ? { ...body.stadiumInput } : undefined

    if (!stadiumId) {
      const matchedStadium = resolveStadiumWithAliases(
        stadiumInput?.name ?? body?.venue ?? body?.stadiumName,
        stadiums,
      )
      if (matchedStadium) {
        stadiumId = matchedStadium.id
      } else if (stadiumInput?.name) {
        stadiumInput.county = stadiumInput.county || 'Nairobi'
        stadiumInput.location = stadiumInput.location || 'Unknown'
        stadiumInput.ownership = stadiumInput.ownership || 'public'
        stadiumInput.authorityType = stadiumInput.authorityType || 'county-government'
        stadiumInput.authorityCounty = stadiumInput.authorityCounty || stadiumInput.county
        stadiumInput.managingAuthority =
          stadiumInput.managingAuthority || `${stadiumInput.county} County Government`
        stadiumInput.active = true
      }
    }

    const res = await createFixtureWithChecks({
      payload,
      user,
      competitionId,
      round,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      kickoff,
      stadiumId,
      stadiumInput,
      ignoreDuplicateFixture: Boolean(body?.ignoreDuplicateFixture),
    })

    if (res.status === 'conflict') {
      return NextResponse.json({ conflict: res.conflict }, { status: 409 })
    }

    return NextResponse.json({ match: res.match }, { status: 201 })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    if (err instanceof ImporterTimeoutError) {
      return NextResponse.json({ error: err.message }, { status: 504 })
    }
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 400 })
  }
}
