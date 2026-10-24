/**
 * cron/migrate-events/route.ts
 * One-off: copies every row of the old Match events collection onto its match's Events tab. A match
 * that already has events on it is skipped. Protected by CRON_SECRET. Run it once, check the result,
 * then remove MatchEvents from the config. Delete this file afterwards. Old matches may have no
 * stadium or round yet, or may share a stadium and kickoff time with another match, so the update
 * tells those rules to stand aside (skipStadiumCheck, skipClashCheck); the backfill-teams route
 * reports and helps fix them afterwards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 60
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })
  const payload = await getPayloadClient()

  const old = (
    await payload.find({
      collection: 'match-events',
      limit: 10000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const byMatch = new Map<number, any[]>()
  for (const e of old) byMatch.set(idOf(e.match), [...(byMatch.get(idOf(e.match)) ?? []), e])

  let copied = 0
  let skipped = 0
  for (const [matchId, list] of byMatch) {
    const match: any = await payload
      .findByID({ collection: 'matches', id: matchId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!match || (match.events ?? []).length) {
      skipped++
      continue
    }
    const events = list
      .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
      .map((e) => ({
        type: e.type,
        team: e.team,
        player: e.player,
        playerRef: idOf(e.playerRef) ?? undefined,
        minute: e.minute ?? undefined,
      }))
    await payload.update({
      collection: 'matches',
      id: matchId,
      data: { events } as any,
      overrideAccess: true,
      context: { skipStadiumCheck: true, skipClashCheck: true },
    })
    copied++
  }
  return Response.json({ oldEvents: old.length, matchesCopied: copied, matchesSkipped: skipped })
}
