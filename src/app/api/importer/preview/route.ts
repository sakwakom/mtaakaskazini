/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { isStaff } from '@/access/roles'
import { defaultFormat, formatByValue } from '@/lib/lineupFormats'
import { parseRawTeamSheet } from '@/lib/importer/parser'
import { resolveTeamSheet } from '@/lib/importer/resolver'
import { extractCompetitionRules, validateResolvedSheet } from '@/lib/importer/validator'
import { getClientIp } from '@/lib/requestIp'
import {
  enforceRateLimit,
  ImporterTimeoutError,
  RateLimitError,
  withRetry,
} from '@/lib/importer/resilience'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`preview:${user.id}:${getClientIp(req.headers)}`, 25, 60_000)

    const body = await req.json()
    const matchId = idOf(body?.matchId)
    const side: 'home' | 'away' = body?.side === 'away' ? 'away' : 'home'
    const rawText = String(body?.rawText ?? '')

    if (!matchId || !rawText.trim()) {
      return NextResponse.json(
        { error: 'Both matchId and team sheet rawText are required.' },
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
      { label: 'Load match for preview' },
    )

    if (!match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 })
    }

    const teamObj = side === 'away' ? match.awayTeam : match.homeTeam
    const teamId = idOf(teamObj)
    if (!teamId) {
      return NextResponse.json(
        { error: `No ${side} team is assigned to this match yet.` },
        { status: 400 },
      )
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

    const compId = idOf(match.competition)
    const comp: any = compId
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

    const chosenFormat =
      formatByValue(body?.format) ?? formatByValue(comp?.lineupFormat) ?? defaultFormat(sportSlug)

    const parsedRows = parseRawTeamSheet(rawText, chosenFormat.starters)
    const teamGender: 'male' | 'female' | null =
      team?.gender === 'men' || team?.gender === 'male'
        ? 'male'
        : team?.gender === 'women' || team?.gender === 'female'
          ? 'female'
          : null

    const resolvedRows = await resolveTeamSheet({
      payload,
      teamId,
      teamGender,
      rows: parsedRows,
    })

    // Collect opposing lineup IDs so a player cannot be imported onto both sides
    const oppSide = side === 'home' ? 'away' : 'home'
    const oppRes = await withRetry(
      () =>
        payload.find({
          collection: 'lineups',
          where: { and: [{ match: { equals: matchId } }, { side: { equals: oppSide } }] },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        }),
      { label: 'Load opposing lineup for preview' },
    )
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

    const existingRes = await withRetry(
      () =>
        payload.find({
          collection: 'lineups',
          where: { and: [{ match: { equals: matchId } }, { side: { equals: side } }] },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        }),
      { label: 'Load existing lineup for preview' },
    )
    const existingLineup: any = existingRes.docs[0] ?? null

    const { rules } = extractCompetitionRules(comp, sportSlug)
    const validation = validateResolvedSheet({
      rows: resolvedRows,
      comp: { ...comp, lineupFormat: chosenFormat.value },
      sportSlug,
      opposingPlayerIds,
    })

    return NextResponse.json({
      matchId,
      side,
      teamId,
      teamName: String(team?.name ?? side),
      teamGender,
      sportSlug,
      format: chosenFormat,
      rules,
      existingLineup: existingLineup
        ? {
            id: existingLineup.id,
            revision: Number(existingLineup.revision ?? 1),
            complete: Boolean(existingLineup.complete),
            label: existingLineup.label,
          }
        : null,
      rows: validation.rows,
      blockingErrors: validation.blockingErrors,
      warnings: validation.warnings,
      canMarkComplete: validation.canMarkComplete,
    })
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
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 500 })
  }
}
