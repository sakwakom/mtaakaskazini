/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { isStaff } from '@/access/roles'
import { normalizePlayerName } from '@/lib/importer/normalizer'
import {
  MAX_EVENTS_IMPORT_ROWS,
  MAX_EVENT_MINUTE,
  MIN_EVENT_MINUTE,
} from '@/lib/importer/constants'
import {
  pairAssistsWithGoals,
  selectableEventTypesForSport,
  validateEventBatch,
  type ImportedEventType,
  type PreviewEventRow,
  type RawImportedEvent,
} from '@/lib/importer/events'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'
import { getClientIp } from '@/lib/requestIp'

export type { PreviewEventRow, RawImportedEvent }

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

const EVENT_TYPE_ENUM = z.enum([
  'goal',
  'own-goal',
  'penalty',
  'penalty-missed',
  'try',
  'conversion',
  'conversion-missed',
  'drop-goal',
  'drop-goal-missed',
  'field-goal',
  'three-pointer',
  'free-throw',
  'assist',
  'yellow',
  'second-yellow',
  'red',
  'sub',
])

const RawEventSchema = z.object({
  side: z.enum(['home', 'away']),
  minute: z
    .number()
    .int()
    .min(MIN_EVENT_MINUTE)
    .max(MAX_EVENT_MINUTE)
    .nullable()
    .optional(),
  type: EVENT_TYPE_ENUM,
  player: z.string().trim().min(1),
  playerOff: z.string().trim().optional(),
  assist: z.string().trim().optional(),
})

const EventsBodySchema = z.object({
  action: z.enum(['preview', 'apply']).optional().default('preview'),
  matchId: z.union([z.string().min(1), z.number().int().positive()]),
  events: z.array(RawEventSchema).max(MAX_EVENTS_IMPORT_ROWS),
})

function levenshtein(a: string, b: string): number {
  let s = a
  let t = b
  if (s.length > t.length) {
    const tmp = s
    s = t
    t = tmp
  }
  const m = s.length
  const n = t.length
  if (m === 0) return n
  if (n === 0) return m
  let prev = Array.from({ length: m + 1 }, (_, i) => i)
  let curr = new Array<number>(m + 1).fill(0)
  for (let j = 1; j <= n; j++) {
    curr[0] = j
    const tj = t.charCodeAt(j - 1)
    for (let i = 1; i <= m; i++) {
      const cost = s.charCodeAt(i - 1) === tj ? 0 : 1
      curr[i] = Math.min(curr[i - 1] + 1, prev[i] + 1, prev[i - 1] + cost)
    }
    const swap = prev
    prev = curr
    curr = swap
  }
  return prev[m]
}

function findPlayerInSquad(
  rawName: string,
  squad: any[],
): { id: string | number; name: string } | null {
  const norm = normalizePlayerName(rawName)
  if (!norm) return null

  for (const p of squad) {
    if (normalizePlayerName(String(p.name ?? '')) === norm) {
      return { id: p.id, name: String(p.name) }
    }
    const aliases = Array.isArray(p.aliases) ? p.aliases : []
    for (const al of aliases) {
      if (normalizePlayerName(String(al?.alias ?? al ?? '')) === norm) {
        return { id: p.id, name: String(p.name) }
      }
    }
  }

  if (norm.length >= 4) {
    const containsHits = squad.filter((p) => {
      const pn = normalizePlayerName(String(p.name ?? ''))
      return pn.length >= 4 && (pn.includes(norm) || norm.includes(pn))
    })
    if (containsHits.length === 1) {
      return { id: containsHits[0].id, name: String(containsHits[0].name) }
    }
  }

  const tokens = norm.split(' ').filter((t) => t.length >= 3)
  if (tokens.length > 0) {
    const surname = tokens[tokens.length - 1]
    const hits = squad.filter((p) =>
      normalizePlayerName(String(p.name ?? ''))
        .split(' ')
        .some((w) => w === surname || (w.length >= 4 && levenshtein(w, surname) <= 2)),
    )
    if (hits.length === 1) {
      return { id: hits[0].id, name: String(hits[0].name) }
    }
  }

  return null
}

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayloadClient()
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`events:${user.id}:${getClientIp(req.headers)}`, 25, 60_000)

    const rawBody = await req.json().catch(() => null)
    const parsed = EventsBodySchema.safeParse({
      ...rawBody,
      matchId: idOf(rawBody?.matchId),
    })
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]
      const msg = firstIssue
        ? `${firstIssue.path.join('.') || 'payload'}: ${firstIssue.message}`
        : 'Invalid match events payload.'
      return NextResponse.json(
        { error: msg, issues: parsed.error.issues },
        { status: 400 },
      )
    }

    const { action, matchId, events: rawEvents } = parsed.data

    const match: any = await payload.findByID({
      collection: 'matches',
      id: matchId,
      depth: 1,
      overrideAccess: true,
    })
    if (!match) {
      return NextResponse.json({ error: 'Match not found.' }, { status: 404 })
    }

    const homeTeamId = idOf(match.homeTeam)
    const awayTeamId = idOf(match.awayTeam)
    if (!homeTeamId || !awayTeamId) {
      return NextResponse.json({ error: 'Match needs both home and away teams.' }, { status: 400 })
    }

    const compId = idOf(match.competition)
    const comp: any =
      match.competition && typeof match.competition === 'object' && match.competition.id
        ? match.competition
        : compId
          ? await payload
              .findByID({ collection: 'competitions', id: compId, depth: 1, overrideAccess: true })
              .catch(() => null)
          : null

    let sportSlug = ''
    if (comp?.sport && typeof comp.sport === 'object') {
      sportSlug = String(comp.sport.slug ?? '')
    } else if (match.sport && typeof match.sport === 'object') {
      sportSlug = String(match.sport.slug ?? '')
    } else {
      const sportId = idOf(comp?.sport ?? match.sport)
      if (sportId) {
        const sportDoc: any = await payload
          .findByID({ collection: 'sports', id: sportId, depth: 0, overrideAccess: true })
          .catch(() => null)
        sportSlug = String(sportDoc?.slug ?? '')
      }
    }

    const [homeSquadRes, awaySquadRes] = await Promise.all([
      payload.find({
        collection: 'squad-players',
        where: { team: { equals: homeTeamId } },
        limit: 500,
        depth: 0,
        overrideAccess: true,
      }),
      payload.find({
        collection: 'squad-players',
        where: { team: { equals: awayTeamId } },
        limit: 500,
        depth: 0,
        overrideAccess: true,
      }),
    ])

    // Pair assists identically for BOTH preview and apply so saved data matches preview
    const paired = pairAssistsWithGoals(rawEvents as RawImportedEvent[])

    const mappedRows = paired.map((ev) => {
      const isAway = ev.side === 'away'
      const teamRef = isAway ? awayTeamId : homeTeamId
      const squad = isAway ? awaySquadRes.docs : homeSquadRes.docs

      const pHit = findPlayerInSquad(ev.player, squad)
      const aHit = ev.assist ? findPlayerInSquad(ev.assist, squad) : null
      const oHit = ev.playerOff ? findPlayerInSquad(ev.playerOff, squad) : null

      return {
        type: ev.type as ImportedEventType,
        teamSide: isAway ? ('away' as const) : ('home' as const),
        teamRef,
        minute: typeof ev.minute === 'number' && !Number.isNaN(ev.minute) ? ev.minute : null,
        player: pHit ? pHit.name : ev.player.trim(),
        playerRef: pHit ? pHit.id : null,
        assist: aHit ? aHit.name : (ev.assist ?? '').trim(),
        assistRef: aHit ? aHit.id : null,
        playerOff: oHit ? oHit.name : (ev.playerOff ?? '').trim(),
        offRef: oHit ? oHit.id : null,
      }
    })

    const existingEvents = Array.isArray(match.events) ? match.events : []
    const validation = validateEventBatch({
      rows: mappedRows,
      sportSlug,
      existingEvents,
    })

    if (action === 'preview') {
      return NextResponse.json({
        ok: true,
        sportSlug,
        allowedEventTypes: selectableEventTypesForSport(sportSlug),
        rows: validation.rows,
        blockingErrors: validation.blockingErrors,
        warnings: validation.warnings,
      })
    }

    if (validation.blockingErrors.length > 0) {
      return NextResponse.json(
        {
          error: 'Events contain validation errors and could not be saved.',
          blockingErrors: validation.blockingErrors,
          rows: validation.rows,
        },
        { status: 400 },
      )
    }

    const nonDupSubsMissingOff = validation.rows.filter(
      (ne) => !ne.isDuplicate && ne.type === 'sub' && !ne.offRef,
    )
    if (nonDupSubsMissingOff.length > 0) {
      const subErrors = nonDupSubsMissingOff.map(
        (ne) =>
          `Substitution (${ne.minute ?? '?'}' ${ne.player}): player coming OFF "${ne.playerOff || 'unknown'}" must match a squad player before saving.`,
      )
      return NextResponse.json(
        {
          error: subErrors[0],
          blockingErrors: subErrors,
          rows: validation.rows,
        },
        { status: 400 },
      )
    }

    const dedupedToAdd = validation.rows
      .filter((ne) => !ne.isDuplicate && (ne.playerRef || ne.player))
      .map((ne) => ({
        type: ne.type,
        teamRef: ne.teamRef,
        team: ne.teamSide,
        minute: ne.minute,
        player: ne.player,
        playerRef: ne.playerRef,
        assistRef: ne.assistRef,
        offRef: ne.offRef,
      }))

    if (dedupedToAdd.length > 0) {
      await payload.update({
        collection: 'matches',
        id: matchId,
        user,
        overrideAccess: false,
        data: { events: [...existingEvents, ...dedupedToAdd] } as any,
      })
    }

    return NextResponse.json({
      ok: true,
      added: dedupedToAdd.length,
      skippedDuplicates: validation.rows.length - dedupedToAdd.length,
      warnings: validation.warnings,
    })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    const status = typeof err?.status === 'number' ? err.status : 400
    return NextResponse.json({ error: String(err?.message ?? err) }, { status })
  }
}
