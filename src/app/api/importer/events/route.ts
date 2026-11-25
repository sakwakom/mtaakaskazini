/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import { isStaff } from '@/access/roles'
import { normalizePlayerName } from '@/lib/importer/normalizer'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)

export interface RawImportedEvent {
  side: 'home' | 'away'
  minute?: number | null
  type: 'goal' | 'own-goal' | 'penalty' | 'assist' | 'yellow' | 'second-yellow' | 'red' | 'sub'
  player: string
  playerOff?: string
  assist?: string
}

export interface PreviewEventRow {
  type: string
  teamSide: 'home' | 'away'
  teamRef: string | number
  minute: number | null
  player: string
  playerRef: string | number | null
  assist: string
  assistRef: string | number | null
  playerOff: string
  offRef: string | number | null
}

const ASSIST_ELIGIBLE_TYPES = new Set(['goal', 'penalty', 'try', 'field-goal', 'three-pointer'])

export function pairAssistsWithGoals(rawEvents: RawImportedEvent[]): RawImportedEvent[] {
  const nonAssists: RawImportedEvent[] = []
  const assists: RawImportedEvent[] = []

  for (const ev of rawEvents) {
    if (ev.type === 'assist') assists.push({ ...ev })
    else nonAssists.push({ ...ev })
  }

  for (const a of assists) {
    const aMin = typeof a.minute === 'number' ? a.minute : null
    let bestIdx = -1
    let bestDiff = Number.POSITIVE_INFINITY

    nonAssists.forEach((g, idx) => {
      if (g.side !== a.side) return
      if (!ASSIST_ELIGIBLE_TYPES.has(g.type)) return
      if (g.assist?.trim()) return

      const gMin = typeof g.minute === 'number' ? g.minute : null
      if (aMin !== null && gMin !== null) {
        const diff = Math.abs(aMin - gMin)
        if (diff <= 5 && diff < bestDiff) {
          bestDiff = diff
          bestIdx = idx
        }
      } else if (bestIdx === -1) {
        bestIdx = idx
      }
    })

    if (bestIdx !== -1) {
      nonAssists[bestIdx].assist = a.player.trim()
    }
  }

  return nonAssists
}

function findPlayerInSquad(rawName: string, squad: any[]): { id: string | number; name: string } | null {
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

  const tokens = norm.split(' ').filter(Boolean)
  if (tokens.length > 0) {
    const surname = tokens[tokens.length - 1]
    const hits = squad.filter((p) => normalizePlayerName(String(p.name ?? '')).split(' ').includes(surname))
    if (hits.length === 1) {
      return { id: hits[0].id, name: String(hits[0].name) }
    }
  }

  return null
}

export async function POST(req: NextRequest) {
  try {
    const payload = await getPayload({ config: configPromise })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user || !isStaff(user)) {
      return NextResponse.json({ error: 'Staff access required.' }, { status: 403 })
    }

    enforceRateLimit(`events:${user.id}`, 25, 60_000)

    const body = await req.json()
    const action: 'preview' | 'apply' = body?.action === 'apply' ? 'apply' : 'preview'
    const matchId = idOf(body?.matchId)
    if (!matchId) {
      return NextResponse.json({ error: 'matchId is required.' }, { status: 400 })
    }

    const match: any = await payload.findByID({
      collection: 'matches',
      id: matchId,
      depth: 0,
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

    const paired = pairAssistsWithGoals(Array.isArray(body?.events) ? body.events : [])

    const rows: PreviewEventRow[] = paired.map((ev) => {
      const isAway = ev.side === 'away'
      const teamRef = isAway ? awayTeamId : homeTeamId
      const squad = isAway ? awaySquadRes.docs : homeSquadRes.docs

      const pHit = findPlayerInSquad(ev.player, squad)
      const aHit = ev.assist ? findPlayerInSquad(ev.assist, squad) : null
      const oHit = ev.playerOff ? findPlayerInSquad(ev.playerOff, squad) : null

      return {
        type: ev.type,
        teamSide: isAway ? 'away' : 'home',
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

    if (action === 'preview') {
      return NextResponse.json({ ok: true, rows })
    }

    const inputRows: PreviewEventRow[] = Array.isArray(body?.rows) ? body.rows : rows
    const replaceExisting = Boolean(body?.replaceExisting)

    const mappedEvents = inputRows.map((r) => ({
      type: r.type,
      teamRef: r.teamRef,
      team: r.teamSide,
      minute: r.minute ?? undefined,
      playerRef: r.playerRef || undefined,
      player: r.player,
      ...(ASSIST_ELIGIBLE_TYPES.has(r.type) && r.assistRef ? { assistRef: r.assistRef } : {}),
      ...(r.type === 'sub' && r.offRef ? { offRef: r.offRef } : {}),
    }))

    const current = Array.isArray(match.events) ? match.events : []
    const nextEvents = replaceExisting ? mappedEvents : [...current, ...mappedEvents]

    const updated: any = await payload.update({
      collection: 'matches',
      id: matchId,
      data: { events: nextEvents } as any,
      overrideAccess: true,
    })

    return NextResponse.json({
      ok: true,
      count: mappedEvents.length,
      totalEvents: Array.isArray(updated?.events) ? updated.events.length : nextEvents.length,
    })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 500 })
  }
}