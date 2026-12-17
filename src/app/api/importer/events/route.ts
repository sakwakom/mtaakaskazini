/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { isStaff } from '@/access/roles'
import { normalizePlayerName } from '@/lib/importer/normalizer'
import { enforceRateLimit, RateLimitError } from '@/lib/importer/resilience'
import { getClientIp } from '@/lib/requestIp'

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

function pairAssistsWithGoals(rawEvents: RawImportedEvent[]): RawImportedEvent[] {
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

  const containsHits = squad.filter((p) => {
    const pn = normalizePlayerName(String(p.name ?? ''))
    return pn.includes(norm) || (norm.length >= 4 && norm.includes(pn))
  })
  if (containsHits.length === 1) {
    return { id: containsHits[0].id, name: String(containsHits[0].name) }
  }

  const tokens = norm.split(' ').filter((t) => t.length >= 3)
  if (tokens.length > 0) {
    const surname = tokens[tokens.length - 1]
    const hits = squad.filter((p) =>
      normalizePlayerName(String(p.name ?? ''))
        .split(' ')
        .some((w) => w === surname || levenshtein(w, surname) <= 2),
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

    const incomingEvents = Array.isArray(body?.events) ? body.events : []
    const existingEvents = Array.isArray(match.events) ? match.events : []
    const dedupedToAdd = incomingEvents
      .map((ev: RawImportedEvent) => {
        const isAway = ev.side === 'away'
        const teamRef = isAway ? awayTeamId : homeTeamId
        const squad = isAway ? awaySquadRes.docs : homeSquadRes.docs
        const pHit = findPlayerInSquad(ev.player, squad)
        const aHit = ev.assist ? findPlayerInSquad(ev.assist, squad) : null
        const oHit = ev.playerOff ? findPlayerInSquad(ev.playerOff, squad) : null
        const rawPlayerName = String(ev.player ?? '').trim()
        return {
          type: ev.type,
          teamRef,
          minute: typeof ev.minute === 'number' && !Number.isNaN(ev.minute) ? ev.minute : null,
          player: pHit ? pHit.name : rawPlayerName,
          playerRef: pHit?.id ?? null,
          assistRef: aHit?.id ?? null,
          offRef: oHit?.id ?? null,
        }
      })
      .filter((ne: any) => {
        if (!ne.playerRef && !ne.player) return false
        const neActor = ne.playerRef ? `ref:${String(ne.playerRef)}` : `txt:${String(ne.player).toLowerCase()}`
        return !existingEvents.some((ce: any) => {
          const ceActor = ce.playerRef
            ? `ref:${String(idOf(ce.playerRef))}`
            : `txt:${String(ce.player ?? '').toLowerCase()}`
          return ce.type === ne.type && ce.minute === ne.minute && ceActor === neActor
        })
      })

    if (dedupedToAdd.length > 0) {
      await payload.update({
        collection: 'matches',
        id: matchId,
        data: { events: [...existingEvents, ...dedupedToAdd] },
        overrideAccess: true,
      })
    }

    return NextResponse.json({ ok: true, added: dedupedToAdd.length })
  } catch (err: any) {
    if (err instanceof RateLimitError) {
      return NextResponse.json(
        { error: err.message },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    return NextResponse.json({ error: String(err?.message ?? err) }, { status: 400 })
  }
}

