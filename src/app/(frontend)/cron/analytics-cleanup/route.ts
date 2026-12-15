/**
 * cron/analytics-cleanup/route.ts
 * Deletes page-view records older than the "Keep data for (days)" setting, so the
 * database does not grow forever. Protected by constant-time CRON_SECRET verification.
 */
import { getPayloadClient } from '@/lib/articles'
import { isCronAuthorized } from '@/lib/cronAuth'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export async function GET(req: Request) {
  const requestId = createRequestId()
  if (!isCronAuthorized(req)) {
    return new Response('Unauthorized', { status: 401 })
  }

  try {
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
    return Response.json({ requestId, keptDays: days, deleted: res.docs.length })
  } catch (err) {
    logRouteEvent('error', 'cron.analytics_cleanup.failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return Response.json({ error: 'Analytics cleanup failed', requestId }, { status: 500 })
  }
}
