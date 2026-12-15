import { getPayloadClient } from '@/lib/articles'
import { sendNewsletter } from '@/lib/newsletter'
import { isCronAuthorized } from '@/lib/cronAuth'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

const MAX_SEND_ATTEMPTS = 3
const retryCounts = new Map<number, number>()

export async function GET(req: Request) {
  const requestId = createRequestId()
  if (!isCronAuthorized(req)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const payload = await getPayloadClient()
  const due = await payload.find({
    collection: 'newsletters',
    where: {
      and: [
        { status: { equals: 'scheduled' } },
        { scheduledFor: { less_than_equal: new Date().toISOString() } },
      ],
    },
    limit: 5,
    depth: 0,
    overrideAccess: true,
  })

  const results: Array<Record<string, unknown>> = []
  for (const n of due.docs) {
    try {
      // claim it first so an overlapping run can't send it twice
      await payload.update({
        collection: 'newsletters',
        id: n.id,
        data: { status: 'sending' },
        overrideAccess: true,
      })

      const outcome = await sendNewsletter(payload, n.id)
      retryCounts.delete(n.id)
      results.push({ id: n.id, ok: true, ...outcome })
    } catch (err) {
      const attempt = (retryCounts.get(n.id) ?? 0) + 1
      const exhausted = attempt >= MAX_SEND_ATTEMPTS
      if (exhausted) {
        retryCounts.delete(n.id)
      } else {
        retryCounts.set(n.id, attempt)
      }

      const errorMessage = err instanceof Error ? err.message : String(err)
      logRouteEvent('error', 'cron.newsletters.send_failed', {
        requestId,
        newsletterId: n.id,
        attempt,
        nextStatus: exhausted ? 'failed' : 'scheduled',
        error: errorMessage,
      })

      try {
        await payload.update({
          collection: 'newsletters',
          id: n.id,
          data: { status: exhausted ? 'failed' : 'scheduled' },
          overrideAccess: true,
        })
      } catch (revertErr) {
        logRouteEvent('error', 'cron.newsletters.revert_failed', {
          requestId,
          newsletterId: n.id,
          error: revertErr instanceof Error ? revertErr.message : String(revertErr),
        })
      }

      results.push({
        id: n.id,
        ok: false,
        attempt,
        status: exhausted ? 'failed' : 'scheduled',
        error: errorMessage,
      })
    }
  }

  return Response.json({ requestId, checked: due.totalDocs, results })
}
