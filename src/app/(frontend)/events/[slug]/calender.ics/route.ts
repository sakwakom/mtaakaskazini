/**
 * events/[slug]/calendar.ics/route.ts
 * Serves the downloadable calendar file (.ics) for one live event, so readers can add it to
 * Apple Calendar, Outlook desktop or any iCal-compatible app.
 */
import { getPayloadClient } from '@/lib/articles'
import { buildIcs, toEvent } from '@/lib/events'

export const dynamic = 'force-dynamic'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payload = await getPayloadClient()
  const doc: any = (
    await payload.find({
      collection: 'events',
      where: { and: [{ slug: { equals: slug } }, { status: { equals: 'live' } }] },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!doc) return new Response('Not found', { status: 404 })

  const safe = String(doc.slug).replace(/[^a-z0-9-]/gi, '')
  return new Response(buildIcs(toEvent(doc), SITE), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safe || 'event'}.ics"`,
      'Cache-Control': 'public, max-age=300',
    },
  })
}
