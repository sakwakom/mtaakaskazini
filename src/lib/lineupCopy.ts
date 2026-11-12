/**
 * lineupCopy.ts
 * Carries a team's last played line-up forward as a draft. lastLineup() finds the most recent line-up
 * of the team on one side of a match (from earlier matches that were played), keeps only players still
 * in the team's squad, and returns the formation, format, goalkeeper, outfield starters, extra starters
 * and substitutes. The goalkeeper comes from the old goalkeeper box, else from the first starter of an
 * older 11-starter sheet. Goalkeepers found among the outfield starters are moved to the bench, because
 * the outfield list does not accept goalkeepers. draftLineups() creates a draft line-up for each side
 * of an upcoming scheduled match (kickoff within 14 days, teams picked, none saved yet). It never
 * throws: failures are logged.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Payload } from 'payload'

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []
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
  const pos = new Map<string, string | undefined>(
    (squad.docs as any[]).map((p) => [String(p.id), p.position ?? undefined]),
  )
  const ids = (rows: any) =>
    asList(rows)
      .map((r) => idOf(r?.player))
      .filter((id) => id && pos.has(String(id)))

  for (const m of prev.docs as any[]) {
    const s = String(idOf(m.homeTeam)) === String(team) ? 'home' : 'away'
    const l: any = (lineups.docs as any[]).find(
      (x) => String(idOf(x.match)) === String(m.id) && x.side === s,
    )

    // NEW RULE: Only use this previous lineup if it is marked as COMPLETE
    if (!l || l.complete !== true) continue

    let gk: any = idOf(l.goalkeeper)
    let start = ids(l.starting)
    const more = ids(l.startingMore)
    const subs = ids(l.substitutes)
    // an older sheet with the goalkeeper as the first of 11 starters
    if ((!gk || !pos.has(String(gk))) && start.length > 10) {
      gk = start[0]
      start = start.slice(1)
    }
    if (gk && !pos.has(String(gk))) gk = undefined
    // the outfield list takes no goalkeepers: move them to the bench
    const benchExtra: any[] = []
    start = start.filter((id) => {
      if (pos.get(String(id)) === 'GK' && String(id) !== String(gk)) {
        if (!gk) gk = id
        else benchExtra.push(id)
        return String(id) === String(gk) ? false : false
      }
      return true
    })
    const seen = new Set<string>(gk ? [String(gk)] : [])
    const uniq = (list: any[]) =>
      list.filter((id) => (seen.has(String(id)) ? false : (seen.add(String(id)), true)))
    const outfield = uniq(start).slice(0, 10)
    const rest = uniq([...start.slice(10), ...benchExtra, ...subs])
    return {
      formation: l.formation ?? undefined,
      format: l.format ?? undefined,
      goalkeeper: gk ?? undefined,
      starting: outfield.map((player) => ({ player })),
      startingMore: uniq(more).map((player) => ({ player })),
      substitutes: rest.map((player) => ({ player })),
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
