/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { isStaff } from '@/access/roles'
import { defaultFormat, formatByValue } from '@/lib/lineupFormats'
import { applyLineupImport } from '@/lib/importer/persistence'
import { validateResolvedSheet } from '@/lib/importer/validator'
import {
  enforceRateLimit,
  ImporterTimeoutError,
  RateLimitError,
  withRetry,
} from '@/lib/importer/resilience'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []
const clientIp = (req: NextRequest) =>
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
  req.headers.get('x-real-ip') ||
  'local'

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`apply:${user.id}:${clientIp(req)}`, 12, 60_000)

    const body = await req.json()
    const matchId = idOf(body?.matchId)
    const side: 'home' | 'away' = body?.side === 'away' ? 'away' : 'home'
    const rawInput = String(body?.rawInput ?? '')
    const rows = Array.isArray(body?.rows) ? body.rows : []
    const markComplete = Boolean(body?.markComplete)

    if (!matchId || !rows.length) {
      return NextResponse.json(
        { error: 'matchId and resolved rows are required.' },
        { status: 400 },
      )
    }

    const match: any = await withRetry(
      () =>
        payload.findByID({
          collection: 'matches',
          id: matchId,
          depth: 1,
          overrideAccess: true,
        }),
      { label: 'Load match for apply' },
    )
    if (!match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 })
    }

    const teamObj = side === 'away' ? match.awayTeam : match.homeTeam
    const teamId = idOf(teamObj)
    if (!teamId) {
      return NextResponse.json({ error: `No ${side} team on match.` }, { status: 400 })
    }

    const team: any =
      typeof teamObj === 'object' && teamObj?.id
        ? teamObj
        : await payload.findByID({
            collection: 'teams',
            id: teamId,
            depth: 0,
            overrideAccess: true,
          })

    const teamGender: 'male' | 'female' | null =
      team?.gender === 'men' || team?.gender === 'male'
        ? 'male'
        : team?.gender === 'women' || team?.gender === 'female'
          ? 'female'
          : null

    const compId = idOf(match.competition)
    const comp: any =
      match.competition && typeof match.competition === 'object' && match.competition.id
        ? match.competition
        : compId
          ? await payload.findByID({
              collection: 'competitions',
              id: compId,
              depth: 1,
              overrideAccess: true,
            })
          : null

    const sportSlug =
      comp?.sport && typeof comp.sport === 'object'
        ? String(comp.sport.slug ?? '')
        : String(match.sport ?? '')
    const fmt = formatByValue(body?.format) ?? formatByValue(comp?.lineupFormat) ?? defaultFormat(sportSlug)

    const oppSide = side === 'home' ? 'away' : 'home'
    const oppRes = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: matchId } }, { side: { equals: oppSide } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const oppLineup: any = oppRes.docs[0]
    const opposingPlayerIds = new Set<string>(
      oppLineup
        ? [
            idOf(oppLineup.goalkeeper),
            ...asList(oppLineup.starting).map((r: any) => idOf(r?.player)),
            ...asList(oppLineup.startingMore).map((r: any) => idOf(r?.player)),
            ...asList(oppLineup.substitutes).map((r: any) => idOf(r?.player)),
          ]
            .filter(Boolean)
            .map(String)
        : [],
    )

    const validation = validateResolvedSheet({
      rows,
      comp: { ...comp, lineupFormat: fmt.value },
      sportSlug,
      opposingPlayerIds,
    })

    if (markComplete && validation.blockingErrors.length > 0) {
      return NextResponse.json(
        {
          error: 'Lineup has blocking validation errors and cannot be marked complete.',
          blockingErrors: validation.blockingErrors,
        },
        { status: 400 },
      )
    }

    const result = await applyLineupImport({
      payload,
      user,
      matchId,
      side,
      teamId,
      teamGender,
      formatValue: fmt.value,
      rawInput,
      rows: validation.rows,
      markComplete,
      confirmReplaceExisting: Boolean(body?.confirmReplaceExisting),
      expectedRevision: body?.expectedRevision != null ? Number(body.expectedRevision) : null,
      recordAliases: body?.recordAliases !== false,
    })

    if (result.status === 'conflict') {
      return NextResponse.json({ conflict: result.conflict }, { status: 409 })
    }

    return NextResponse.json(result, { status: 200 })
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
