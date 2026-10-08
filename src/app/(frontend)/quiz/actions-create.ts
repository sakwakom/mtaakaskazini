/**
 * actions-create.ts
 * createQuiz(): one action behind the quiz builder, with four modes:
 *   manual   - questions written by hand (multiple choice or written answer)
 *   topic    - questions pulled from Open Trivia DB by topic
 *   articles - questions the AI writes from site stories (category, tag, period)
 *   data     - questions built from site data (no AI)
 * Checks the player, organisation and series permissions, daily limits, prizes, and decides
 * whether the quiz goes live or waits for review. Redirects to the new quiz on success.
 */
'use server'

import { getPayloadClient } from '@/lib/articles'
import { canManageDoc, idOf, requirePlayer, sameId } from '@/lib/quizAccess'
import { GenQuestion, parsePrizes, toQuizQuestions } from '@/lib/quizCore'
import { TOPICS, OPENTDB_ATTRIBUTION, fetchOpenTrivia } from '@/lib/quizApi'
import { generateFromArticles } from '@/lib/quizAi'
import { generateFromData } from '@/lib/quizData'
import { go } from '@/lib/quizNav'
import { isEditorOrAdmin } from '@/access/roles'

export type CreateState = { message?: string }

const num = (v: FormDataEntryValue | null, d = 0) =>
  Number.isFinite(Number(v)) && String(v ?? '') !== '' ? Number(v) : d
const clamp = (n: number, a: number, b: number) => Math.min(Math.max(n, a), b)

function parseManual(
  raw: string,
): { ok: true; list: GenQuestion[] } | { ok: false; error: string } {
  let arr: any[]
  try {
    arr = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'The questions could not be read.' }
  }
  if (!Array.isArray(arr) || arr.length < 1)
    return { ok: false, error: 'Add at least one question.' }
  if (arr.length > 50) return { ok: false, error: 'Up to 50 questions per quiz.' }
  const list: GenQuestion[] = []
  for (let i = 0; i < arr.length; i++) {
    const q = arr[i]
    const prompt = String(q?.prompt ?? '').trim()
    if (prompt.length < 5 || prompt.length > 300)
      return { ok: false, error: `Question ${i + 1}: write between 5 and 300 characters.` }
    const explanation =
      String(q?.explanation ?? '')
        .trim()
        .slice(0, 300) || undefined
    if (q.type === 'text') {
      const accepted = String(q.accepted ?? '')
        .split(/\r?\n/)
        .map((s: string) => s.trim())
        .filter(Boolean)
        .slice(0, 8)
      if (!accepted.length || accepted.some((a: string) => a.length > 80))
        return {
          ok: false,
          error: `Question ${i + 1}: add at least one accepted answer (max 80 characters each).`,
        }
      list.push({ prompt, type: 'text', options: [], correctIndex: 0, accepted, explanation })
    } else {
      const options = (Array.isArray(q.options) ? q.options : []).map((o: unknown) =>
        String(o).trim(),
      )
      const c = Number(q.correct)
      if (
        options.length < 2 ||
        options.length > 6 ||
        options.some((o: string) => !o || o.length > 120)
      )
        return { ok: false, error: `Question ${i + 1}: give 2 to 6 options.` }
      if (new Set(options.map((o: string) => o.toLowerCase())).size !== options.length)
        return { ok: false, error: `Question ${i + 1}: options must be different.` }
      if (!Number.isInteger(c) || c < 0 || c >= options.length)
        return { ok: false, error: `Question ${i + 1}: pick the correct option.` }
      list.push({ prompt, type: 'choice', options, correctIndex: c, accepted: [], explanation })
    }
  }
  return { ok: true, list }
}

export async function createQuiz(_p: CreateState, form: FormData): Promise<CreateState> {
  const r = await requirePlayer()
  if (!r.ok) return { message: r.message }
  const { user } = r
  const payload = await getPayloadClient()
  const staff = isEditorOrAdmin(user)

  const mode = String(form.get('mode') ?? 'manual')
  const visibility = form.get('visibility') === 'private' ? 'private' : 'public'
  const playLimit = ['once', 'daily', 'weekly', 'monthly'].includes(String(form.get('playLimit')))
    ? String(form.get('playLimit'))
    : 'once'
  const timerEnabled = form.get('timerEnabled') === 'on'
  const seconds = clamp(num(form.get('seconds'), 10), 5, 120)
  const description = String(form.get('description') ?? '')
    .trim()
    .slice(0, 500)
  let title = String(form.get('title') ?? '')
    .trim()
    .slice(0, 120)
  let topic = String(form.get('topic') ?? '')
    .trim()
    .slice(0, 40)
  let categoryRef: number | undefined

  // limits per user per day
  if (!staff) {
    const since = new Date(Date.now() - 86400000).toISOString()
    const count = (src: any) =>
      payload.count({
        collection: 'quizzes',
        where: {
          and: [{ owner: { equals: user.id } }, { createdAt: { greater_than: since } }, src],
        },
        overrideAccess: true,
      })
    if (mode === 'manual' && (await count({ source: { equals: 'manual' } })).totalDocs >= 20)
      return { message: 'Daily limit reached: 20 hand-written quizzes.' }
    if (mode !== 'manual' && (await count({ source: { not_equals: 'manual' } })).totalDocs >= 10)
      return { message: 'Daily limit reached: 10 automatic quizzes.' }
    if (mode === 'articles' && (await count({ source: { equals: 'ai-articles' } })).totalDocs >= 5)
      return { message: 'Daily limit reached: 5 AI quizzes.' }
  }

  // organisation and series
  const orgId = num(form.get('orgId')) || null
  if (orgId) {
    const org: any = await payload
      .findByID({ collection: 'quiz-orgs', id: orgId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!org || !(staff || (org.managers ?? []).some((m: any) => sameId(m, user.id))))
      return { message: 'You are not a manager of that organisation.' }
  }
  let seriesId = num(form.get('seriesId')) || null
  const newSeries = String(form.get('newSeries') ?? '')
    .trim()
    .slice(0, 80)
  if (seriesId) {
    const s: any = await payload
      .findByID({ collection: 'quiz-series', id: seriesId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!s || !(await canManageDoc(user, s))) return { message: 'You cannot add to that series.' }
  }

  // prizes
  const pz = parsePrizes(String(form.get('prizes') ?? ''))
  if (!pz.ok) return { message: pz.error }

  // questions
  let questions: GenQuestion[] = []
  let source = 'manual'
  let generatedFrom = ''
  let attribution = ''

  if (mode === 'manual') {
    if (title.length < 3) return { message: 'Give the quiz a title.' }
    const m = parseManual(String(form.get('questions') ?? ''))
    if (!m.ok) return { message: m.error }
    questions = m.list
  } else if (mode === 'topic') {
    const t = TOPICS.find((x) => x.id === num(form.get('topicId')))
    if (!t) return { message: 'Choose a topic.' }
    const res = await fetchOpenTrivia(
      t.id,
      clamp(num(form.get('count'), 10), 3, 20),
      String(form.get('difficulty') ?? ''),
    )
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'api'
    topic = topic || t.label
    title = title || `${t.label} quiz`
    generatedFrom = `Open Trivia DB: ${t.label}`
    attribution = OPENTDB_ATTRIBUTION
  } else if (mode === 'articles') {
    const categoryId = num(form.get('categoryId')) || undefined
    const tagId = num(form.get('tagId')) || undefined
    const days = [0, 7, 30, 90].includes(num(form.get('days'))) ? num(form.get('days')) : 30
    const cat = categoryId
    categoryRef = categoryId
      ? ((await payload
          .findByID({ collection: 'categories', id: categoryId, depth: 0 })
          .catch(() => null)) as any)
      : null
    const res = await generateFromArticles({
      categoryId,
      tagId,
      days,
      count: clamp(num(form.get('count'), 10), 3, 15),
      mode: ['choice', 'text', 'mixed'].includes(String(form.get('answerMode')))
        ? (String(form.get('answerMode')) as any)
        : 'choice',
    })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'ai-articles'
    const cat = categoryId
      ? ((await payload.findByID({ collection: 'categories', id: categoryId })) as any)
      : null
    const catTitle = typeof cat === 'object' && cat !== null ? cat.title : undefined

    topic = topic || catTitle || 'General'
    title = title || `${topic} quiz from our stories${days ? `: last ${days} days` : ''}`
    generatedFrom = `Our stories: ${catTitle ?? 'all categories'}, ${days ? `last ${days} days` : 'all time'}`
  } else if (mode === 'data') {
    const dt = ['sports', 'startups', 'mixed'].includes(String(form.get('dataTopic')))
      ? (String(form.get('dataTopic')) as 'sports' | 'startups' | 'mixed')
      : 'mixed'
    const days = [0, 7, 30, 90].includes(num(form.get('days'))) ? num(form.get('days')) : 30
    const res = await generateFromData({
      topic: dt,
      days,
      count: clamp(num(form.get('count'), 10), 3, 20),
    })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'ai-data'
    topic =
      topic || (dt === 'mixed' ? 'Sports and startups' : dt === 'sports' ? 'Sports' : 'Startups')
    title = title || `${topic} data quiz${days ? `: last ${days} days` : ''}`
    generatedFrom = `Our data: ${dt}, ${days ? `last ${days} days` : 'all time'}`
  } else return { message: 'Unknown quiz type.' }

  if (!seriesId && newSeries) {
    const s: any = await payload.create({
      collection: 'quiz-series',
      data: { title: newSeries, owner: user.id, organisation: orgId ?? undefined } as any,
      overrideAccess: true,
      category: categoryRef,
    })
    seriesId = s.id
  }

  const live = mode !== 'manual' || visibility === 'private' || staff || !!orgId
  let doc: any
  try {
    doc = await payload.create({
      collection: 'quizzes',
      data: {
        title,
        description,
        topic: topic || 'General',
        source,
        visibility,
        playLimit,
        timerEnabled,
        secondsPerQuestion: seconds,
        owner: user.id,
        organisation: orgId ?? undefined,
        series: seriesId ?? undefined,
        status: live ? 'live' : 'pending',
        generatedFrom,
        attribution,
        questions: toQuizQuestions(questions),
        prizes: pz.prizes,
      } as any,
      overrideAccess: true,
    })
  } catch {
    return { message: 'Could not save the quiz. Check the fields and try again.' }
  }
  go(
    live ? `/quiz/${doc.slug}` : '/quiz/manage',
    live ? 'Quiz created.' : 'Submitted. An editor will review it before it appears in the pool.',
  )
}
