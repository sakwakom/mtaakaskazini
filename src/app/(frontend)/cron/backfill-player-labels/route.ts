/**
 * cron/backfill-player-labels/route.ts
 * One-off: saves every squad player once so the "Name (#shirt)" label is filled in. Protected by
 * CRON_SECRET. Delete this file afterwards.
 */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })
  const payload = await getPayloadClient()
  const docs = (
    await payload.find({
      collection: 'squad-players',
      limit: 10000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  let done = 0
  const errors: string[] = []
  for (const p of docs) {
    try {
      await payload.update({
        collection: 'squad-players',
        id: p.id,
        data: { name: p.name } as any,
        overrideAccess: true,
      })
      done++
    } catch (e) {
      errors.push(`#${p.id} ${p.name}: ${String(e).slice(0, 100)}`)
    }
  }
  return Response.json({ players: docs.length, updated: done, errors })
}
