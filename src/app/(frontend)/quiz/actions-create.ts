/**
 * actions-create.ts
 * createQuiz(): the action behind the quiz builder, with six modes: manual (hand-written),
 * topic (Open Trivia DB), articles (AI from stories by category, tag, period), article (AI from
 * one article address on this site), data (no AI) and bank (random questions from the question
 * bank). Every quiz needs a main category and at least one sub category. Existing categories are
 * reused; only editors and organisation managers may add a new main category. Missing sub
 * categories are created after the questions are ready. Checks permissions and daily limits, and
 * decides whether the quiz goes live or waits for review.
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { getPayloadClient } from '@/lib/articles'
import { canManageDoc, requirePlayer, sameId } from '@/lib/quizAccess'
import { parsePrizes, toQuizQuestions, type GenQuestion } from '@/lib/quizCore'
import { TOPICS, OPENTDB_ATTRIBUTION, fetchOpenTrivia } from '@/lib/quizApi'
import { articleSlugFromUrl, findArticle, generateFromArticles } from '@/lib/quizAi'
import { generateFromData, type DataTopic } from '@/lib/quizData'
import { generateFromWebTopic, WEB_TOPIC_ATTRIBUTION } from '@/lib/quizWeb'
import { ensureCategory, findCategory, generateFromBank } from '@/lib/quizTopics'
import { parseManual } from '@/lib/quizBuild'
import { go } from '@/lib/quizNav'
import { isEditorOrAdmin } from '@/access/roles'
import { readImage } from '@/lib/upload'

export type CreateState = { message?: string }

const num = (v: FormDataEntryValue | null, d = 0) =>
  Number.isFinite(Number(v)) && String(v ?? '') !== '' ? Number(v) : d
const clamp = (n: number, a: number, b: number) => Math.min(Math.max(n, a), b)
const words = (v: FormDataEntryValue | null) =>
  String(v ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const names = (raw: string) => [
  ...new Map(
    raw
      .split(/[,\n]/)
      .map((s) => s.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
      .map((s) => [s.toLowerCase(), s]),
  ).values(),
]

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
  const seconds = clamp(num(form.get('seconds'), 40), 5, 120)
  const days = [0, 7, 30, 90].includes(num(form.get('days'))) ? num(form.get('days')) : 30
  const count = clamp(num(form.get('count'), 10), 3, 20)
  const description = String(form.get('description') ?? '')
    .trim()
    .slice(0, 500)
  let title = words(form.get('title')).slice(0, 120)

  // per-user daily limits
  if (!staff) {
    const since = new Date(Date.now() - 86400000).toISOString()
    const made = (source: any) =>
      payload.count({
        collection: 'quizzes',
        where: {
          and: [{ owner: { equals: user.id } }, { createdAt: { greater_than: since } }, source],
        },
        overrideAccess: true,
      })
    if (mode === 'manual' && (await made({ source: { equals: 'manual' } })).totalDocs >= 20)
      return { message: 'Daily limit reached: 20 hand-written quizzes.' }
    if (mode !== 'manual' && (await made({ source: { not_equals: 'manual' } })).totalDocs >= 10)
      return { message: 'Daily limit reached: 10 automatic quizzes.' }
    if (
      ['articles', 'article'].includes(mode) &&
      (await made({ source: { equals: 'ai-articles' } })).totalDocs >= 5
    )
      return { message: 'Daily limit reached: 5 AI quizzes.' }
    if (
      mode === 'web' &&
      (await made({ source: { equals: 'web-topic' } })).totalDocs >= 5
    )
      return { message: 'Daily limit reached: 5 web topic quizzes.' }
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
  const newSeries = words(form.get('newSeries')).slice(0, 80)
  if (seriesId) {
    const s: any = await payload
      .findByID({ collection: 'quiz-series', id: seriesId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!s || !(await canManageDoc(user, s))) return { message: 'You cannot add to that series.' }
  }

  // theme, main category and sub categories
  const themeId = num(form.get('themeId')) || null
  if (
    themeId &&
    !(await payload
      .findByID({ collection: 'quiz-themes', id: themeId, depth: 0 })
      .catch(() => null))
  )
    return { message: 'That theme does not exist.' }

  const mainId = num(form.get('mainId')) || null
  const newMain = words(form.get('newMain'))
  let mainDoc: any = null
  if (mainId) {
    mainDoc = await payload
      .findByID({ collection: 'categories', id: mainId, depth: 0, overrideAccess: true })
      .catch(() => null)
    if (!mainDoc || mainDoc.parent) return { message: 'Choose a main category from the list.' }
  } else if (newMain) {
    if (!(staff || orgId))
      return {
        message:
          'Only editors and organisations can add a new main category. Choose one from the list.',
      }
    if (newMain.length < 2 || newMain.length > 40)
      return { message: 'A main category needs 2 to 40 characters.' }
  } else {
    return { message: 'Choose a main category.' }
  }
  const mainTitle: string = mainDoc?.title ?? newMain
  const subs = names(String(form.get('subs') ?? ''))
  if (subs.length < 1)
    return { message: 'Add at least one sub category, for example Kenyan football.' }
  if (subs.length > 5 || subs.some((s) => s.length < 2 || s.length > 40))
    return { message: 'Use up to 5 sub categories, 2 to 40 characters each.' }

  const pz = parsePrizes(String(form.get('prizes') ?? ''))
  if (!pz.ok) return { message: pz.error }
  const hero = await readImage(form.get('heroImage'))
  if (!hero.ok) return { message: hero.error }

  // questions
  let questions: GenQuestion[] = []
  let source = 'manual'
  let generatedFrom = ''
  let attribution = ''
  const answerMode = (
    ['choice', 'text', 'mixed'].includes(String(form.get('answerMode')))
      ? String(form.get('answerMode'))
      : 'choice'
  ) as 'choice' | 'text' | 'mixed'

  if (mode === 'manual') {
    if (title.length < 3) return { message: 'Give the quiz a title.' }
    const m = parseManual(String(form.get('questions') ?? ''))
    if (!m.ok) return { message: m.error }
    questions = m.list
  } else if (mode === 'topic') {
    const t = TOPICS.find((x) => x.id === num(form.get('topicId')))
    if (!t) return { message: 'Choose a topic.' }
    const res = await fetchOpenTrivia(t.id, count, String(form.get('difficulty') ?? ''))
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'api'
    title = title || `${t.label} quiz`
    generatedFrom = `Open Trivia DB: ${t.label}`
    attribution = OPENTDB_ATTRIBUTION
  } else if (mode === 'articles') {
    if (!mainDoc)
      return {
        message:
          'A brand new main category has no stories yet. Choose an existing one to build from stories.',
      }
    const tagId = num(form.get('tagId')) || undefined
    const res = await generateFromArticles({
      categoryId: mainDoc.id,
      tagId,
      days,
      count: clamp(count, 3, 15),
      mode: answerMode,
    })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'ai-articles'
    title = title || `${mainTitle} quiz from our stories${days ? `: last ${days} days` : ''}`
    generatedFrom = `Our stories: ${mainTitle}, ${days ? `last ${days} days` : 'all time'}`
  } else if (mode === 'article') {
    const slug = articleSlugFromUrl(String(form.get('articleUrl') ?? ''))
    if (!slug)
      return {
        message:
          'Paste the address of an article on this site, for example https://yoursite/article/my-story.',
      }
    const art = await findArticle(slug)
    if (!art) return { message: 'That article was not found, or it is not published.' }
    const res = await generateFromArticles({
      articleId: art.id,
      days: 0,
      count: clamp(count, 3, 10),
      mode: answerMode,
    })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'ai-articles'
    title = title || `Quiz: ${art.title}`.slice(0, 120)
    generatedFrom = `Article: ${art.title}`
  } else if (mode === 'data') {
    const rawDt = String(form.get('dataTopic') ?? 'mixed')
    const validTopics: DataTopic[] = [
      'mixed',
      'sports',
      'startups',
      'jobs-events',
      'stories',
      'people-places',
    ]
    const dt: DataTopic = validTopics.includes(rawDt as DataTopic) ? (rawDt as DataTopic) : 'mixed'
    const res = await generateFromData({ topic: dt, days, count })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'ai-data'
    title = title || `${mainTitle} site data quiz${days ? `: last ${days} days` : ''}`
    generatedFrom = `Our site data: ${dt}, ${days ? `last ${days} days` : 'all time'}`
  } else if (mode === 'web') {
    const webTopic = words(form.get('webTopic')).slice(0, 80)
    const res = await generateFromWebTopic({
      topic: webTopic,
      count: clamp(count, 3, 20),
      mode: answerMode,
    })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'web-topic'
    title = title || `${res.topic} quiz`.slice(0, 120)
    generatedFrom = `Web topic (${res.usedAi ? 'AI-phrased' : 'verified summary'}): ${res.topic}`
    attribution = WEB_TOPIC_ATTRIBUTION
  } else if (mode === 'bank') {
    const subIds = mainDoc
      ? (await Promise.all(subs.map((s) => findCategory(s, mainDoc.id)))).filter(
          (x): x is number => !!x,
        )
      : []
    const res = await generateFromBank({ main: mainDoc?.id ?? null, subs: subIds, count })
    if (!res.ok) return { message: res.error }
    questions = res.questions
    source = 'bank'
    title = title || `${subs[0]} quiz`
    generatedFrom = `Question bank: ${mainTitle}, ${subs.join(', ')}`
  } else {
    return { message: 'Unknown quiz type.' }
  }

  // questions are ready: now create any missing categories and the series
  const main = mainDoc?.id ?? (await ensureCategory(newMain, null, orgId ? 'brand' : 'topic'))
  const subIds: number[] = []
  for (const s of subs) subIds.push(await ensureCategory(s, main))
  if (!seriesId && newSeries) {
    const s: any = await payload.create({
      collection: 'quiz-series',
      data: { title: newSeries, owner: user.id, organisation: orgId ?? undefined } as any,
      overrideAccess: true,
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
        topic: mainTitle,
        category: main,
        subCategories: subIds,
        theme: themeId ?? undefined,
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
