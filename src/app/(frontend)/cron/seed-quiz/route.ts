/**
 * cron/seed-quiz/route.ts
 * One-off helper: creates the starting quiz main categories (Geopolitics, Science, Music,
 * Geography, History, Kenya) and the five themes (Nairobi Quiz, Kenya Colonial History, Kenya
 * History, Kenya Music History, Kenya High Schools Quiz). Safe to run twice. Protected by
 * CRON_SECRET. Delete this file once it has been used.
 */
import { getPayloadClient } from '@/lib/articles'
import { slugify } from '@/lib/quizCore'
import { ensureCategory } from '@/lib/quizTopics'

export const dynamic = 'force-dynamic'

const MAINS = ['Geopolitics', 'Science', 'Music', 'Geography', 'History', 'Kenya']
const THEMES: [string, string][] = [
  ['Nairobi Quiz', 'Everything about the city.'],
  ['Kenya Colonial History', 'From the colonial era to independence.'],
  ['Kenya History', 'People, places and events that shaped Kenya.'],
  ['Kenya Music History', 'Artists, eras and sounds.'],
  ['Kenya High Schools Quiz', 'Nicknames, famous alumni and sports history.'],
]

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })
  const payload = await getPayloadClient()

  for (const m of MAINS) await ensureCategory(m, null)
  let order = 0
  for (const [title, description] of THEMES) {
    const slug = slugify(title)
    const found = await payload.count({
      collection: 'quiz-themes',
      where: { slug: { equals: slug } },
      overrideAccess: true,
    })
    if (!found.totalDocs)
      await payload.create({
        collection: 'quiz-themes',
        data: { title, slug, description, order: order++, active: true },
        overrideAccess: true,
      })
  }
  return Response.json({ mains: MAINS, themes: THEMES.map((t) => t[0]) })
}
