/**
 * cron/notifications/route.ts
 * Sends the notification digests. Loads the last 7 days of new events, quizzes, raises, data
 * updates and the next 24 hours of matches once, then sends each opted-in, verified user an email
 * with only what is new for them since their last digest (nothing new: no email). A user is
 * skipped if a digest went out less than 20 hours ago. Protected by CRON_SECRET. Run it once a
 * day, for example 07:00 Nairobi time, from your scheduler.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { buildDigest, digestSections, type Pool } from '@/lib/notify'
import { isCronAuthorized } from '@/lib/cronAuth'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 300
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const HOUR = 3_600_000

export async function GET(req: Request) {
  const requestId = createRequestId()
  if (!isCronAuthorized(req)) {
    return new Response('Unauthorized', { status: 401 })
  }

  const payload = await getPayloadClient()
  const now = Date.now()
  const weekAgo = now - 7 * 24 * HOUR
  const recent = async (collection: string, extra?: Where): Promise<any[]> =>
    (
      await payload.find({
        collection: collection as any,
        where: {
          and: [
            { createdAt: { greater_than: new Date(weekAgo).toISOString() } },
            ...(extra ? [extra] : []),
          ],
        },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
    ).docs

  const [events, quizzes, raises, visuals, gates, matches] = await Promise.all([
    recent('events', { status: { equals: 'live' } }),
    recent('quizzes', {
      and: [{ status: { equals: 'live' } }, { visibility: { equals: 'public' } }],
    }),
    recent('startup-raises', { hidden: { not_equals: true } }),
    recent('visuals', { pastCategory: { exists: true } }),
    recent('gate-reports'),
    payload
      .find({
        collection: 'matches',
        where: {
          and: [
            { kickoff: { greater_than: new Date(now).toISOString() } },
            { kickoff: { less_than: new Date(now + 24 * HOUR).toISOString() } },
            { hidden: { not_equals: true } },
            { status: { equals: 'scheduled' } },
          ],
        },
        limit: 300,
        depth: 0,
        overrideAccess: true,
      })
      .then((r) => r.docs as any[]),
  ])
  const pool: Pool = { events, quizzes, raises, visuals, gates, matches }

  const prefs = (
    await payload.find({
      collection: 'notification-prefs',
      where: {
        or: ['events', 'quizzes', 'matches', 'raises', 'dataUpdates'].map((k) => ({
          [k]: { equals: true },
        })),
      },
      limit: 5000,
      depth: 1,
      overrideAccess: true,
    })
  ).docs as any[]

  let sent = 0
  for (const p of prefs) {
    const user = typeof p.user === 'object' ? p.user : null
    if (!user?._verified || !user.email) continue
    const last = p.lastSentAt ? new Date(p.lastSentAt).getTime() : null
    if (last && now - last < 20 * HOUR) continue
    const sections = digestSections(
      p,
      pool,
      Math.max(last ?? new Date(p.createdAt).getTime(), weekAgo),
    )
    if (!sections.length) continue

    try {
      const mail = buildDigest(sections)
      await payload.sendEmail({ to: user.email, subject: "What's new for you", ...mail })
      await payload.update({
        collection: 'notification-prefs',
        id: p.id,
        data: { lastSentAt: new Date(now).toISOString() } as any,
        overrideAccess: true,
      })
      sent++
    } catch (e) {
      logRouteEvent('error', 'cron.notifications.send_failed', {
        requestId,
        userId: user.id,
        error: e instanceof Error ? e.message : String(e),
      })
    }
    await sleep(600) // stay under the email rate limit
  }
  return Response.json({ requestId, checked: prefs.length, sent })
}
