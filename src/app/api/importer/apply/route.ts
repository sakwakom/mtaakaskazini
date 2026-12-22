/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { isStaff } from '@/access/roles'
import { defaultFormat, formatByValue } from '@/lib/lineupFormats'
import {
  MAX_IMPORT_RAW_INPUT_BYTES,
  MAX_LINEUP_IMPORT_ROWS,
  MAX_SHIRT_NUMBER,
  MIN_SHIRT_NUMBER,
} from '@/lib/importer/constants'
import { applyLineupImport } from '@/lib/importer/persistence'
import { validateResolvedSheet } from '@/lib/importer/validator'
import type { ResolvedRow } from '@/lib/importer/types'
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

const IdSchema = z.union([z.string().min(1), z.number().int().positive()])

const ApplyRowSchema = z.object({
  rowIndex: z.number().int().positive(),
  section: z.enum(['starter', 'substitute']),
  rawLine: z.string().optional().default(''),
  rawName: z.string().trim().min(1),
  normalizedName: z.string().optional().default(''),
  shirtNumber: z
    .number()
    .int()
    .min(MIN_SHIRT_NUMBER)
    .max(MAX_SHIRT_NUMBER)
    .nullable()
    .optional()
    .default(null),
  role: z.enum(['none', 'captain', 'vice-captain']).optional().default('none'),
  positionHint: z
    .enum(['GK', 'RB', 'CB', 'LB', 'MID', 'LW', 'RW', 'S'])
    .nullable()
    .optional()
    .default(null),
  status: z
    .enum([
      'matched',
      'shirt-mismatch',
      'confirm-identity',
      'historical-match',
      'transfer-candidate',
      'ambiguous',
      'new-player',
      'rejected',
    ])
    .optional()
    .default('new-player'),
  selectedPlayerId: IdSchema.nullable().optional().default(null),
  approvedCreate: z.boolean().optional().default(false),
  candidates: z.array(z.any()).optional().default([]),
  warnings: z.array(z.string()).optional().default([]),
  errors: z.array(z.string()).optional().default([]),
})

const ApplyBodySchema = z.object({
  matchId: IdSchema,
  side: z.enum(['home', 'away']),
  rawInput: z.string().max(MAX_IMPORT_RAW_INPUT_BYTES).optional().default(''),
  format: z.string().optional(),
  rows: z.array(ApplyRowSchema).min(1).max(MAX_LINEUP_IMPORT_ROWS),
  markComplete: z.boolean().optional().default(false),
  confirmReplaceExisting: z.boolean().optional().default(false),
  expectedRevision: z.number().int().positive().nullable().optional(),
  recordAliases: z.boolean().optional().default(true),
})

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`apply:${user.id}:${getClientIp(req.headers)}`, 12, 60_000)

    const rawBody = await req.json().catch(() => null)
    const parsed = ApplyBodySchema.safeParse({
      ...rawBody,
      matchId: idOf(rawBody?.matchId),
    })
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]
      const msg = firstIssue
        ? `${firstIssue.path.join('.') || 'payload'}: ${firstIssue.message}`
        : 'Invalid lineup import payload.'
      return NextResponse.json(
        { error: msg, issues: parsed.error.issues },
        { status: 400 },
      )
    }

    const {
      matchId,
      side,
      rawInput,
      format: requestedFormat,
      rows: validatedInputRows,
      markComplete,
      confirmReplaceExisting,
      expectedRevision,
      recordAliases,
    } = parsed.data

    const rows = validatedInputRows as ResolvedRow[]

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

    // Server-side cross-team ownership guard: every selectedPlayerId must exist and belong to teamId
    const selectedIds = Array.from(
      new Set(rows.map((r) => r.selectedPlayerId).filter((id): id is string | number => id != null)),
    )
    if (selectedIds.length > 0) {
      const playerRes = await payload.find({
        collection: 'squad-players',
        where: { id: { in: selectedIds } },
        limit: selectedIds.length,
        depth: 0,
        overrideAccess: true,
      })
      const byId = new Map<string, any>(
        (playerRes.docs as any[]).map((p) => [String(p.id), p]),
      )
      for (const r of rows) {
        if (r.selectedPlayerId == null) continue
        const found = byId.get(String(r.selectedPlayerId))
        if (!found) {
          return NextResponse.json(
            {
              error: `Row ${r.rowIndex} ("${r.rawName}") references a player ID (${r.selectedPlayerId}) that does not exist.`,
            },
            { status: 422 },
          )
        }
        if (String(idOf(found.team)) !== String(teamId)) {
          return NextResponse.json(
            {
              error: `Cross-team player rejected: "${found.name}" (row ${r.rowIndex}) belongs to another team and cannot be imported into ${team?.name ?? side}.`,
            },
            { status: 422 },
          )
        }
      }
    }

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
    const fmt =
      formatByValue(requestedFormat) ?? formatByValue(comp?.lineupFormat) ?? defaultFormat(sportSlug)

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
      confirmReplaceExisting,
      expectedRevision: expectedRevision ?? null,
      recordAliases,
    })

    if (result.status === 'conflict') {
      return NextResponse.json({ conflict: result.conflict }, { status: 409 })
    }

    return NextResponse.json({ ...result, savedAsDraft: !markComplete }, { status: 200 })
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
