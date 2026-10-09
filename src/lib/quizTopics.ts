/**
 * quizTopics.ts
 * Quiz category helpers: findCategory / ensureCategory (a new sub category is linked to any main
 * category sharing a word stem, so "Kenyan music" is also relevant to Kenya), expandCategories
 * (a category plus everything below it and everything marked "also relevant"), and
 * generateFromBank() which draws random active questions from the question bank.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { norm, shuffle, shuffleOptions, slugify, type GenQuestion } from './quizCore'

const stems = (s: string) =>
  norm(s)
    .split(' ')
    .filter((w) => w.length >= 4)
    .map((w) => w.slice(0, 5))

export async function findCategory(title: string, parent: number | null): Promise<number | null> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'categories',
    where: parent ? { parent: { equals: parent } } : { parent: { exists: false } },
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  return (
    (res.docs.find((c: any) => norm(c.title) === norm(title))?.id as number | undefined) ?? null
  )
}

export async function ensureCategory(
  title: string,
  parent: number | null,
  kind: 'topic' | 'brand' = 'topic',
): Promise<number> {
  const name = title.trim().replace(/\s+/g, ' ').slice(0, 40)
  const hit = await findCategory(name, parent)
  if (hit) return hit
  const payload = await getPayloadClient()

  let related: number[] = []
  if (parent) {
    const mine = new Set(stems(name))
    const roots = (
      await payload.find({
        collection: 'categories',
        where: { parent: { exists: false } },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    related = roots
      .filter((r) => r.id !== parent && stems(r.title).some((s) => mine.has(s)))
      .map((r) => r.id)
  }

  const base = slugify(name) || 'topic'
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`
    if (
      (
        await payload.count({
          collection: 'categories',
          where: { slug: { equals: slug } },
          overrideAccess: true,
        })
      ).totalDocs
    )
      continue
    const c: any = await payload.create({
      collection: 'categories',
      data: {
        title: name,
        slug,
        parent: parent ?? undefined,
        kind,
        quizOnly: true,
        showInMenu: false,
        showLivescore: false,
        alsoRelevantTo: related,
      } as any,
      overrideAccess: true,
    })
    return c.id
  }
  throw new Error('Could not create a unique category slug.')
}

export async function expandCategories(ids: number[]): Promise<number[]> {
  const payload = await getPayloadClient()
  const seen = new Set(ids)
  let frontier = [...ids]
  for (let i = 0; i < 4 && frontier.length; i++) {
    const res = await payload.find({
      collection: 'categories',
      where: { or: [{ parent: { in: frontier } }, { alsoRelevantTo: { in: frontier } }] },
      limit: 500,
      depth: 0,
      overrideAccess: true,
    })
    frontier = res.docs.map((d: any) => d.id as number).filter((id) => !seen.has(id))
    frontier.forEach((id) => seen.add(id))
  }
  return [...seen]
}

const toGen = (b: any): GenQuestion => {
  const base = {
    prompt: b.prompt as string,
    explanation: b.explanation || undefined,
    sourceLabel: b.sourceLabel || undefined,
    sourceUrl: b.sourceUrl || undefined,
  }
  if (b.type === 'text') {
    return {
      ...base,
      type: 'text',
      options: [],
      correctIndex: 0,
      accepted: String(b.acceptedAnswers ?? '')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    }
  }
  const s = shuffleOptions(
    (b.options ?? []).map((o: any) => o.text),
    (b.correctOption ?? 1) - 1,
  )
  return { ...base, type: 'choice', options: s.options, correctIndex: s.correctIndex, accepted: [] }
}

/** Draws from the sub categories first; widens to the main category when there are too few. */
export async function generateFromBank(o: {
  main: number | null
  subs: number[]
  count: number
}): Promise<{ ok: true; questions: GenQuestion[] } | { ok: false; error: string }> {
  const payload = await getPayloadClient()
  const pull = async (seed: number[]) => {
    if (!seed.length) return [] as any[]
    const ids = await expandCategories(seed)
    return (
      await payload.find({
        collection: 'quiz-questions',
        where: { and: [{ status: { equals: 'active' } }, { categories: { in: ids } }] },
        limit: 400,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
  }
  let pool = await pull(o.subs)
  if (pool.length < o.count) pool = await pull([...(o.main ? [o.main] : []), ...o.subs])
  if (pool.length < 3)
    return {
      ok: false,
      error:
        'The question bank has too few questions on that topic yet. Try another topic, or write the first quiz on it.',
    }
  return { ok: true, questions: shuffle(pool).slice(0, o.count).map(toGen) }
}
