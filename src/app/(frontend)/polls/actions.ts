/**
 * polls/actions.ts
 * Server actions for polls:
 *  - createPoll(): the /polls/create form. Needs a verified account and a spam check, limits
 *    non-staff to 5 polls a day, validates every question with Zod, and saves the poll.
 *  - vote(): casts a ballot. Reconciles ballots strictly from persisted vote rows.
 *  - setPollStatus(): close or reopen a poll (owner, organisation manager or editor).
 */
'use server'
/* eslint-disable @typescript-eslint/no-explicit-any */

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { rateLimited } from '@/lib/analytics'
import { getClientIp } from '@/lib/requestIp'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { isEditorOrAdmin } from '@/access/roles'
import { canManageDoc, managedOrgs } from '@/lib/quizAccess'
import { newKey, norm, pollState } from '@/lib/polls'
import { readImage, storeImage } from '@/lib/upload'

export type PollCreateState = { message?: string }

const CreatePollMetaSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, 'Give the poll a title (at least 5 characters).')
      .max(140, 'Title must be at most 140 characters.'),
    description: z.string().trim().max(600),
    topic: z.string().trim().max(40),
    closeDays: z.coerce.number().refine((v) => [0, 1, 3, 7, 14, 30].includes(v), {
      message: 'Invalid closing window.',
    }).catch(7),
    visibility: z.enum(['after-vote', 'always', 'after-close']).catch('after-vote'),
  })
  .strict()

const VoteSlugSchema = z
  .object({
    slug: z.string().trim().min(1).max(160),
  })
  .strict()

function back(path: string, msg: string): never {
  redirect(`${path}${path.includes('?') ? '&' : '?'}msg=${encodeURIComponent(msg.slice(0, 250))}`)
}

function parseQuestions(raw: string): { ok: true; list: any[] } | { ok: false; error: string } {
  let arr: any[]
  try {
    arr = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'The questions could not be read.' }
  }
  if (!Array.isArray(arr) || arr.length < 1)
    return { ok: false, error: 'Add at least one question.' }
  if (arr.length > 8) return { ok: false, error: 'Up to 8 questions per poll.' }
  const list: any[] = []
  for (let i = 0; i < arr.length; i++) {
    const q = arr[i]
    const prompt = String(q?.prompt ?? '').trim()
    if (prompt.length < 5 || prompt.length > 200)
      return { ok: false, error: `Question ${i + 1}: write between 5 and 200 characters.` }
    if (q.type === 'open') {
      list.push({ key: newKey(), prompt, type: 'open', options: [] })
      continue
    }
    const options = (Array.isArray(q.options) ? q.options : [])
      .map((o: unknown) => String(o).trim())
      .filter(Boolean)
    if (options.length < 2 || options.length > 10 || options.some((o: string) => o.length > 100))
      return {
        ok: false,
        error: `Question ${i + 1}: give 2 to 10 options (up to 100 characters each).`,
      }
    if (new Set(options.map((o: string) => o.toLowerCase())).size !== options.length)
      return { ok: false, error: `Question ${i + 1}: options must be different.` }
    const multi = !!q.multi
    const max = Math.min(Math.max(Number(q.maxChoices) || options.length, 2), options.length)
    list.push({
      key: newKey(),
      prompt,
      type: 'choice',
      multi,
      maxChoices: multi ? max : undefined,
      options: options.map((text: string) => ({ key: newKey(), text })),
    })
  }
  return { ok: true, list }
}

export async function createPoll(_p: PollCreateState, form: FormData): Promise<PollCreateState> {
  const user: any = await getCurrentUser()
  if (!user) return { message: 'Please log in first.' }
  if (!user._verified) return { message: 'Please verify your email first.' }
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
    return { message: 'Spam check failed. Please try again.' }

  const meta = CreatePollMetaSchema.safeParse({
    title: String(form.get('title') ?? ''),
    description: String(form.get('description') ?? '').slice(0, 600),
    topic: String(form.get('topic') ?? '').slice(0, 40),
    closeDays: form.get('closeDays') ?? 7,
    visibility: String(form.get('visibility') ?? 'after-vote'),
  })
  if (!meta.success) {
    return { message: meta.error.issues[0]?.message || 'Check the poll details and try again.' }
  }

  const staff = isEditorOrAdmin(user)
  const payload = await getPayloadClient()
  if (!staff) {
    const n = await payload.count({
      collection: 'polls',
      where: {
        and: [
          { owner: { equals: user.id } },
          { createdAt: { greater_than: new Date(Date.now() - 86_400_000).toISOString() } },
        ],
      },
      overrideAccess: true,
    })
    if (n.totalDocs >= 5)
      return { message: 'Daily limit reached: 5 polls. Please try again tomorrow.' }
  }

  const q = parseQuestions(String(form.get('questions') ?? ''))
  if (!q.ok) return { message: q.error }
  const hero = await readImage(form.get('heroImage'))
  if (!hero.ok) return { message: hero.error }

  const orgId = Number(form.get('orgId')) || null
  if (orgId && !(await managedOrgs(user)).some((o) => o.id === orgId))
    return { message: 'You are not a manager of that organisation.' }

  const { title, description, topic, closeDays: days, visibility: vis } = meta.data
  let doc: any
  try {
    doc = await payload.create({
      collection: 'polls',
      data: {
        title,
        description,
        heroImage: hero.image ? await storeImage(hero.image, title) : undefined,
        topic,
        questions: q.list,
        loginRequired: form.get('loginRequired') === 'on',
        resultsVisibility: vis,
        closesAt: days ? new Date(Date.now() + days * 86_400_000).toISOString() : undefined,
        organisation: orgId ?? undefined,
        owner: user.id,
        status: staff || orgId ? 'live' : 'pending',
        ballots: 0,
      } as any,
      overrideAccess: true,
    })
  } catch {
    return { message: 'Could not save the poll. Check the fields and try again.' }
  }
  if (doc.status === 'live') redirect(`/polls/${doc.slug}`)
  redirect(
    '/polls/manage?msg=' +
      encodeURIComponent('Submitted. An editor will review it before it goes live.'),
  )
}

export async function vote(form: FormData) {
  const requestId = createRequestId()
  const parsedSlug = VoteSlugSchema.safeParse({ slug: form.get('slug') ?? '' })
  const slug = parsedSlug.success ? parsedSlug.data.slug : ''
  const here = slug ? `/polls/${slug}` : '/polls'
  if (form.get('website')) back(here, 'Thanks.') // honeypot
  if (!slug) back('/polls', 'Poll not found.')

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
  if (!poll) back('/polls', 'Poll not found.')
  if (pollState(poll) !== 'open') back(here, 'This poll is not open for votes.')

  const user: any = await getCurrentUser()
  let voter: string
  if (poll.loginRequired !== false) {
    if (!user) back(here, 'Please log in to vote.')
    if (!user._verified) back(here, 'Please verify your email to vote.')
    voter = `u:${user.id}`
  } else if (user) {
    voter = `u:${user.id}`
  } else {
    const ip = getClientIp(await headers())
    if (rateLimited(`vote:${ip}`, 30))
      back(here, 'Too many votes from this connection. Try again later.')
    if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
      back(here, 'Spam check failed. Please try again.')
    const jar = await cookies()
    let t = jar.get('mk_voter')?.value
    if (!t || !/^[\w-]{16,64}$/.test(t)) {
      t = crypto.randomUUID()
      jar.set('mk_voter', t, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 31_536_000,
        path: '/',
      })
    }
    voter = `a:${t}`
  }

  const already = await payload.count({
    collection: 'poll-votes',
    where: { and: [{ poll: { equals: poll.id } }, { voter: { equals: voter } }] },
    overrideAccess: true,
  })
  if (already.totalDocs) back(here, 'You have already voted in this poll.')

  const rows: any[] = []
  for (const q of poll.questions ?? []) {
    const base = `${poll.id}|${voter}|${q.key}`
    if (q.type === 'open') {
      const text = String(form.get(`t_${q.key}`) ?? '')
        .replace(/[\u0000-\u001f]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (text.length < 2 || text.length > 60)
        back(here, `"${q.prompt}": type an answer of 2 to 60 characters.`)
      if (/(https?:\/\/|www\.)/i.test(text)) back(here, 'Links are not allowed in answers.')
      const n = norm(text)
      if (!n) back(here, `"${q.prompt}": type an answer.`)
      rows.push({
        poll: poll.id,
        questionKey: q.key,
        answer: text,
        answerNorm: n,
        voter,
        voteKey: `${base}|open`,
      })
    } else {
      const valid = new Set((q.options ?? []).map((o: any) => o.key))
      const picked = [
        ...new Set(
          form
            .getAll(`q_${q.key}`)
            .map(String)
            .filter((k) => valid.has(k)),
        ),
      ]
      const limit = q.multi ? q.maxChoices || valid.size : 1
      if (picked.length < 1) back(here, `"${q.prompt}": choose an option.`)
      if (picked.length > limit) back(here, `"${q.prompt}": choose up to ${limit}.`)
      for (const k of picked)
        rows.push({
          poll: poll.id,
          questionKey: q.key,
          optionKey: k,
          voter,
          voteKey: `${base}|${k}`,
        })
    }
  }

  let written = 0
  let partialError = false
  for (let i = 0; i < rows.length; i++) {
    try {
      await payload.create({ collection: 'poll-votes', data: rows[i] as any, overrideAccess: true })
      written++
    } catch (err) {
      logRouteEvent('warn', 'polls.vote_write_failed', {
        requestId,
        pollId: poll.id,
        rowIndex: i,
        error: err instanceof Error ? err.message : String(err),
      })
      if (i === 0) back(here, 'You have already voted in this poll.')
      partialError = true
      break
    }
  }

  if (written === 0) {
    back(here, 'Could not record your vote. Please try again.')
  }

  // Reconcile ballots only when at least one vote row was written
  try {
    const allVotes = await payload.find({
      collection: 'poll-votes',
      where: { poll: { equals: poll.id } },
      limit: 5000,
      depth: 0,
      select: { voter: true },
      overrideAccess: true,
    })
    const distinctVoters = new Set(allVotes.docs.map((v: any) => v.voter)).size
    await payload.update({
      collection: 'polls',
      id: poll.id,
      data: { ballots: distinctVoters } as any,
      overrideAccess: true,
    })
  } catch (err) {
    logRouteEvent('error', 'polls.ballot_reconcile_failed', {
      requestId,
      pollId: poll.id,
      error: err instanceof Error ? err.message : String(err),
    })
  }

  if (partialError) {
    back(here, 'Only part of your ballot could be saved. Please refresh and verify your answers.')
  }

  back(here, 'Thank you, your vote is in.')
}

export async function setPollStatus(form: FormData) {
  const to = String(form.get('back') ?? '/polls/manage')
  const path = to.startsWith('/polls') && !to.startsWith('//') && !to.includes('\\') ? to : '/polls/manage'
  const user = await getCurrentUser()
  const payload = await getPayloadClient()
  const poll: any = await payload
    .findByID({
      collection: 'polls',
      id: Number(form.get('pollId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!poll || !(await canManageDoc(user, poll))) back(path, 'You cannot manage that poll.')
  const value = String(form.get('value')) === 'closed' ? 'closed' : 'live'
  await payload.update({
    collection: 'polls',
    id: poll.id,
    data: { status: value } as any,
    overrideAccess: true,
  })
  back(path, value === 'closed' ? 'Poll closed.' : 'Poll reopened.')
}
