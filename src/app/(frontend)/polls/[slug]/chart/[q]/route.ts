/**
 * polls/[slug]/chart/[q]/route.ts
 * Serves one question's result chart as an SVG image (the same branded chart as on the page),
 * for sharing or downloading (?download=1). Only available publicly when the poll has closed
 * or its results are set to "always"; otherwise it answers 404 so results cannot leak early.
 */
import { getPayloadClient } from '@/lib/articles'
import { getVotes } from '@/lib/pollServer'
import { pollChartSvg } from '@/lib/pollChart'
import { pollState, tally } from '@/lib/polls'

export const dynamic = 'force-dynamic'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string; q: string }> },
) {
  const { slug, q } = await params
  const payload = await getPayloadClient()
  const poll: any = (
    await payload.find({
      collection: 'polls',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
  ).docs[0]
  if (!poll) return new Response('Not found', { status: 404 })
  const state = pollState(poll)
  const open = state === 'closed' || (state === 'open' && poll.resultsVisibility === 'always')
  const question = (poll.questions ?? []).find((x: any) => x.key === q)
  if (!open || !question) return new Response('Not found', { status: 404 })

  const t = tally(question, await getVotes(poll.id))
  const shown = t.rows.slice(0, 10)
  const svg = pollChartSvg({
    pollTitle: poll.title,
    question: t.prompt,
    rows: shown,
    respondents: t.respondents,
    winnerKeys: t.winners.map((w) => w.key),
    host: new URL(SITE).host,
    more: Math.max(0, t.rows.length - shown.length),
  })
  const download = new URL(req.url).searchParams.get('download') === '1'
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60',
      ...(download
        ? {
            'Content-Disposition': `attachment; filename="${String(slug).replace(/[^a-z0-9-]/gi, '')}-${q.replace(/[^a-z0-9]/gi, '')}.svg"`,
          }
        : {}),
    },
  })
}
