/**
 * sectionData.ts
 * Payload local API queries for the section pages: a category plus its descendants (the
 * "scope"), the published articles in a scope newest first, the latest few, and the open
 * quizzes in a scope (matched by the quiz's category, or by a topic that names it).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient, publishedWhere } from './articles'

export type Scope = { id: number; title: string; slug: string; ids: number[]; titles: string[] }

async function build(cat: any): Promise<Scope> {
  const payload = await getPayloadClient()
  const l1 = (
    await payload.find({
      collection: 'categories',
      where: { parent: { equals: cat.id } },
      limit: 100,
      depth: 0,
    })
  ).docs as any[]
  const l2 = l1.length
    ? ((
        await payload.find({
          collection: 'categories',
          where: { parent: { in: l1.map((c) => c.id) } },
          limit: 200,
          depth: 0,
        })
      ).docs as any[])
    : []
  const all = [cat, ...l1, ...l2]
  return {
    id: cat.id,
    title: String(cat.title),
    slug: String(cat.slug),
    ids: all.map((c) => c.id as number),
    titles: all.map((c) => String(c.title)),
  }
}

/** A section root (no slug) or one of its sub-categories (slug must sit directly under the root). */
export async function scope(rootSlug: string, slug?: string): Promise<Scope | null> {
  try {
    const payload = await getPayloadClient()
    const cat: any = (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: slug || rootSlug } },
        limit: 1,
        depth: 1,
      })
    ).docs[0]
    if (!cat) return null
    if (slug && slug !== rootSlug) {
      const parent = typeof cat.parent === 'object' && cat.parent ? cat.parent : null
      if (!parent || parent.slug !== rootSlug) return null
    }
    return build(cat)
  } catch {
    return null
  }
}

/** Any category by slug (used where one story stream appears in two sections). */
export async function scopeBySlug(slug: string): Promise<Scope | null> {
  try {
    const payload = await getPayloadClient()
    const cat: any = (
      await payload.find({
        collection: 'categories',
        where: { slug: { equals: slug } },
        limit: 1,
        depth: 0,
      })
    ).docs[0]
    return cat ? build(cat) : null
  } catch {
    return null
  }
}

export async function articlesIn(ids: number[], page = 1, limit = 20) {
  const payload = await getPayloadClient()
  if (ids.length === 0)
    return { docs: [] as any[], hasNextPage: false, hasPrevPage: false, totalDocs: 0 }
  return payload.find({
    collection: 'articles',
    where: publishedWhere([{ or: [{ category: { in: ids } }, { extraCategories: { in: ids } }] }]),
    sort: '-publishedAt',
    limit,
    page,
    depth: 1,
  })
}

export async function latestIn(ids: number[], limit = 4) {
  return (await articlesIn(ids, 1, limit)).docs as any[]
}

export async function quizzesIn(ids: number[], titles: string[], limit = 20) {
  const payload = await getPayloadClient()
  try {
    return await payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { status: { equals: 'live' } },
          { visibility: { equals: 'public' } },
          {
            or: [
              { category: { in: ids.length ? ids : [-1] } },
              { topic: { in: titles.length ? titles : ['-'] } },
            ],
          },
        ],
      },
      sort: '-createdAt',
      limit,
      depth: 0,
      overrideAccess: true,
    })
  } catch {
    return { docs: [] as any[] }
  }
}
