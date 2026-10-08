/**
 * cron/setup-sections/route.ts
 * One-off helper: sets up the category tree for the three sections. It finds your existing
 * Sports, Tech and Human (or People) categories, renames and re-slugs them to Sports / sports,
 * Tech / tech and Our Stories / our-stories, then creates or re-parents the sub-categories
 * (Football, Rugby, Basketball, The Analyst, The Sports Feature; Startup News, Tech Policy,
 * The Tech Story, Tech Analyst, Reviews; People, Juu ya Mawe). Safe to run twice. Protected by
 * CRON_SECRET. Delete this file once it has been used.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '@/lib/articles'
import type { Where } from 'payload'

export const dynamic = 'force-dynamic'

const ROOTS = [
  { slug: 'sports', title: 'Sports', find: ['Sports'], extra: { showLivescore: true } },
  { slug: 'tech', title: 'Tech', find: ['Tech'], extra: {} },
  {
    slug: 'our-stories',
    title: 'Our Stories',
    find: ['Human', 'People', 'Our Stories'],
    extra: {},
  },
]
const CHILDREN: Record<string, [string, string, number][]> = {
  sports: [
    ['Football', 'football', 1],
    ['Rugby', 'rugby', 2],
    ['Basketball', 'basketball', 3],
    ['The Analyst', 'the-analyst', 4],
    ['The Sports Feature', 'the-sports-feature', 6],
  ],
  tech: [
    ['Startup News', 'startup-news', 1],
    ['Tech Policy', 'tech-policy', 3],
    ['The Tech Story', 'the-tech-story', 4],
    ['Tech Analyst', 'tech-analyst', 5],
    ['Reviews', 'reviews', 6],
  ],
  'our-stories': [
    ['Story za Mtaa', 'story-za-mtaa', 1],
    ['Juu ya Mawe', 'juu-ya-mawe', 4],
  ],
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })
  const payload = await getPayloadClient()
  const log: string[] = []

  for (const r of ROOTS) {
    let root: any = null
    for (const t of [r.slug, ...r.find]) {
      const where: Where =
        t === r.slug
          ? { slug: { equals: t } }
          : { and: [{ title: { like: t } }, { parent: { exists: false } }] }
      root = (
        await payload.find({
          collection: 'categories',
          where,
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
      ).docs[0]
      if (root) break
    }
    if (root) {
      await payload.update({
        collection: 'categories',
        id: root.id,
        data: { title: r.title, slug: r.slug, ...r.extra } as any,
        overrideAccess: true,
      })
      log.push(`updated root ${r.title} (id ${root.id})`)
    } else {
      root = await payload.create({
        collection: 'categories',
        data: { title: r.title, slug: r.slug, showInMenu: true, ...r.extra } as any,
        overrideAccess: true,
      })
      log.push(`created root ${r.title}`)
    }

    for (const [title, slug, order] of CHILDREN[r.slug]) {
      const found: any = (
        await payload.find({
          collection: 'categories',
          where: { slug: { equals: slug } },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
      ).docs[0]
      const data = { title, slug, parent: root.id, showInMenu: false, menuOrder: order } as any
      if (found) {
        await payload.update({ collection: 'categories', id: found.id, data, overrideAccess: true })
        log.push(`  re-parented ${title}`)
      } else {
        await payload.create({ collection: 'categories', data, overrideAccess: true })
        log.push(`  created ${title}`)
      }
    }
  }
  return Response.json({ done: log })
}
