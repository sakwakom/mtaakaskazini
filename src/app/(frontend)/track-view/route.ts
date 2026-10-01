
import { getPayloadClient } from '@/lib/articles'

export async function POST(req: Request) {
  const { id } = await req.json()
  const payload = await getPayloadClient()
  const article = await payload.findByID({ collection: 'articles', id, depth: 0 })
  await payload.update({
    collection: 'articles',
    id,
    data: { views: (article.views ?? 0) + 1 },
  })
  return Response.json({ ok: true })
}