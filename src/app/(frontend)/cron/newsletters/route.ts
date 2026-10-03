import { getPayloadClient } from '@/lib/articles'
import { sendNewsletter } from '@/lib/newsletter'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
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

  const results = []
  for (const n of due.docs) {
    // claim it first so an overlapping run can't send it twice
    await payload.update({
      collection: 'newsletters',
      id: n.id,
      data: { status: 'sending' },
      overrideAccess: true,
    })
    results.push({ id: n.id, ...(await sendNewsletter(payload, n.id)) })
  }
  return Response.json({ checked: due.totalDocs, results })
}
