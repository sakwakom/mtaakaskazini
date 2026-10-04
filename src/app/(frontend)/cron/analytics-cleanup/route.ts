/**
 * cron/analytics-cleanup/route.ts
 * Deletes page-view records older than the "Keep data for (days)" setting, so the
 * database does not grow forever. Protected by CRON_SECRET like the other cron routes.
 * Run it once a week from your scheduler (cron-job.org).
 */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const payload = await getPayloadClient()
  const s = await payload
    .findGlobal({ slug: 'analytics-settings', overrideAccess: true })
    .catch(() => null)
  const days = Math.max(30, s?.retentionDays ?? 180)
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString()

  const res = await payload.delete({
    collection: 'page-views',
    where: { createdAt: { less_than: cutoff } },
    overrideAccess: true,
  })
  return Response.json({ keptDays: days, deleted: res.docs.length })
}
