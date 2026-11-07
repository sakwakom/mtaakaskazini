/**
 * cron/lineup-split-gk/route.ts
 * One-off: moves the first starter of old line-ups (more than 10 starters, no goalkeeper box) into the
 * Goalkeeper box. A DRY RUN by default; ?apply=1 writes. A first starter whose position is neither GK
 * nor empty is listed, not moved. Protected by CRON_SECRET. Delete this file afterwards.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 60
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 })
  const apply = new URL(req.url).searchParams.get('apply') === '1'
  const payload = await getPayloadClient()
  const docs = (await payload.find({ collection: 'lineups', limit: 5000, pagination: false, depth: 0, overrideAccess: true })).docs as any[]
  const todo = docs.filter((l) => !l.goalkeeper && (l.starting ?? []).length > 10)
  const moved: string[] = [], skipped: string[] = [], errors: string[] = []
  for (const l of todo) {
    const first = idOf(l.starting[0]?.player)
    const p: any = first ? await payload.findByID({ collection: 'squad-players', id: first, depth: 0, overrideAccess: true }).catch(() => null) : null
    if (!p || (p.position && p.position !== 'GK')) { skipped.push(`${l.label} (#${l.id}): first starter is ${p?.name ?? 'missing'} (${p?.position ?? '-'})`); continue }
    if (!apply) { moved.push(`${l.label} (#${l.id}): ${p.name} becomes the goalkeeper`); continue }
    try {
      await payload.update({ collection: 'lineups', id: l.id, data: { goalkeeper: first, starting: l.starting.slice(1).map((r: any) => ({ player: idOf(r.player) })) } as any, overrideAccess: true, context: { skipLineupCopy: true } })
      moved.push(`${l.label} (#${l.id}): ${p.name}`)
    } catch (e) { errors.push(`#${l.id}: ${String(e).slice(0, 140)}`) }
  }
  return Response.json({ mode: apply ? 'APPLIED' : 'DRY RUN, add ?apply=1 to write', lineupsToMove: todo.length, moved, skipped, errors })
}
