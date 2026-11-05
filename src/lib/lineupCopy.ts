/**
 * lineupCopy.ts
 * Carries a team's last played line-up forward as a draft. lastLineup() finds the most recent line-up
 * of the team on one side of a match (from earlier matches that were played), keeps only players who
 * are still in the team's squad, and returns the formation, format, starters, extra starters and
 * substitutes. draftLineups() creates a draft line-up for each side of an upcoming scheduled match
 * (kickoff within 14 days, teams picked, none saved yet). It never throws: failures are logged.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const PLAYED = ['finished', 'live', 'halftime']
const WINDOW_DAYS = 14

export async function lastLineup(payload: Payload, match: any, side: string) {
  const team = idOf(side === 'away' ? match?.awayTeam : match?.homeTeam)
  if (!team || !match?.kickoff) return null
  const and: any[] = [
    { status: { in: PLAYED } },
    { kickoff: { less_than: match.kickoff } },
    { or: [{ homeTeam: { equals: team } }, { awayTeam: { equals: team } }] },
  ]
  if (match.id) and.push({ id: { not_equals: match.id } })
  const prev = await payload.find({
    collection: 'matches',
    where: { and } as any,
    sort: '-kickoff',
    limit: 8,
    depth: 0,
    overrideAccess: true,
  })
  if (!prev.docs.length) return null
  const lineups = await payload.find({
    collection: 'lineups',
    where: { match: { in: prev.docs.map((m: any) => m.id) } },
    limit: 60,
    depth: 0,
    overrideAccess: true,
  })
  const squad = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: team } },
    limit: 1000,
    depth: 0,
    overrideAccess: true,
  })
  const ok = new Set((squad.docs as any[]).map((p) => String(p.id)))
  const keep = (rows: any[]) =>
    (rows ?? [])
      .map((r) => idOf(r?.player))
      .filter((id) => id && ok.has(String(id)))
      .map((id) => ({ player: id }))
  for (const m of prev.docs as any[]) {
    const s = String(idOf(m.homeTeam)) === String(team) ? 'home' : 'away'
    const l: any = (lineups.docs as any[]).find(
      (x) => String(idOf(x.match)) === String(m.id) && x.side === s,
    )
    if (!l) continue
    return {
      formation: l.formation ?? undefined,
      format: l.format ?? undefined,
      starting: keep(l.starting).slice(0, 11),
      startingMore: keep(l.startingMore),
      substitutes: keep(l.substitutes),
    }
  }
  return null
}

export async function draftLineups(payload: Payload, match: any) {
  try {
    if (match?.status !== 'scheduled' || match.hidden) return
    const k = Date.parse(match.kickoff)
    if (!(k > Date.now() && k - Date.now() <= WINDOW_DAYS * 86400000)) return
    for (const side of ['home', 'away'] as const) {
      if (!idOf(side === 'home' ? match.homeTeam : match.awayTeam)) continue
      const have = await payload.find({
        collection: 'lineups',
        where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (have.docs.length) continue
      const copy = await lastLineup(payload, match, side)
      if (!copy) continue
      await payload.create({
        collection: 'lineups',
        data: { match: match.id, side, ...copy, complete: false } as any,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
    }
  } catch (e) {
    payload.logger.error(`Draft lineups: ${String(e)}`)
  }
}
