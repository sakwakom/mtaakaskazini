import { getPayloadClient } from '@/lib/articles'
import { rateLimited } from '@/lib/analytics'
import { getClientIp } from '@/lib/requestIp'
import { createRequestId, logRouteEvent } from '@/lib/logger'

export const dynamic = 'force-dynamic'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const requestId = createRequestId()
  const ip = getClientIp(req.headers)
  if (rateLimited(`live:${ip}`, 60, 60_000)) {
    return Response.json(
      { error: 'Too many requests', requestId },
      { status: 429, headers: { 'Retry-After': '60' } },
    )
  }

  try {
    const { id } = await params
    const articleId = Number(id)
    if (Number.isNaN(articleId) || articleId <= 0) {
      return Response.json({ entries: [] })
    }

    const payload = await getPayloadClient()
    const res = await payload.find({
      collection: 'live-entries',
      where: { article: { equals: articleId } },
      sort: '-createdAt',
      limit: 100,
      depth: 1,
    })

    const entries = res.docs
      .map((e) => ({
        id: e.id,
        kind: e.kind,
        body: e.body,
        pinned: !!e.pinned,
        createdAt: e.createdAt,
        image: typeof e.image === 'object' && e.image ? e.image.url : null,
        youtube: e.youtubeUrl?.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1] ?? null,
      }))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))

    return Response.json(
      { entries },
      { headers: { 'Cache-Control': 'public, s-maxage=5, stale-while-revalidate=10' } },
    )
  } catch (err) {
    logRouteEvent('error', 'live.fetch_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
    return Response.json({ error: 'Failed to load live feed', requestId }, { status: 500 })
  }
}
