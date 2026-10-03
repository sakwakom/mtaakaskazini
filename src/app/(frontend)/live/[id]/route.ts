import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const articleId = Number(id)
  if (Number.isNaN(articleId)) return Response.json({ entries: [] })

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

  return Response.json({ entries }, { headers: { 'Cache-Control': 'no-store' } })
}
