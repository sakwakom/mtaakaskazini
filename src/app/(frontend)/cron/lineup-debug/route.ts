/**
 * cron/lineup-debug/route.ts
 * Read-only diagnostic for the line-up pickers: /cron/lineup-debug?match=ID&side=home|away. Shows the
 * match's teams, the team the picker resolves, and how many squad players are goalkeepers, have no
 * position or are outfield. Protected by CRON_SECRET. Delete this file afterwards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { sideTeam } from '@/collections/Lineups'
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 })
  const u = new URL(req.url)
  const id = Number(u.searchParams.get('match'))
  const side = u.searchParams.get('side') === 'away' ? 'away' : 'home'
  const payload = await getPayloadClient()
  const m: any = await payload.findByID({ collection: 'matches', id, depth: 0, overrideAccess: true }).catch(() => null)
  if (!m) return Response.json({ error: 'match not found' })
  const team = await sideTeam(payload, m, side)
  const squad: any[] = team ? ((await payload.find({ collection: 'squad-players', where: { team: { equals: team } }, limit: 500, depth: 0, pagination: false, overrideAccess: true })).docs as any[]) : []
  const n = (f: (p: any) => boolean) => squad.filter(f).length
  return Response.json({
    match: { id: m.id, home: m.home, away: m.away, homeTeamId: m.homeTeam ?? null, awayTeamId: m.awayTeam ?? null },
    side, teamFoundForThisSide: team, squadPlayers: squad.length,
    goalkeepers: n((p) => p.position === 'GK'), noPosition: n((p) => !p.position), outfield: n((p) => p.position && p.position !== 'GK'),
    goalkeeperBoxWouldList: n((p) => !p.position || p.position === 'GK'),
    sample: squad.slice(0, 8).map((p) => `${p.name} (${p.position ?? 'no position'})`),
  })
}
