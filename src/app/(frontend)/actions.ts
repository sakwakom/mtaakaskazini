'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { createRequestId, logRouteEvent } from '@/lib/logger'

type State = { ok?: boolean; message?: string }

const SubscribeSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(200),
    frequency: z.enum(['daily', 'weekly']),
  })
  .strict()

const SignUpSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name.').max(120),
    email: z.string().trim().toLowerCase().email('Please enter a valid email address.').max(200),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(200),
  })
  .strict()

const CommentSchema = z
  .object({
    articleId: z.coerce.number().int().positive('Something went wrong.'),
    body: z
      .string()
      .trim()
      .min(2, 'Comments must be 2 to 1000 characters.')
      .max(1000, 'Comments must be 2 to 1000 characters.'),
  })
  .strict()

const turnstileToken = (f: FormData) => String(f.get('cf-turnstile-response') || '')

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: string; cause?: { code?: string }; message?: string }
  const code = String(e.code ?? e.cause?.code ?? '')
  const msg = String(e.message ?? '').toLowerCase()
  return code === '23505' || msg.includes('unique') || msg.includes('duplicate')
}

export async function addSubscriber(
  email: string,
  frequency: 'daily' | 'weekly',
  source: 'form' | 'signup',
): Promise<'created' | 'exists'> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  if (docs[0]) return 'exists' // already on the list; never silently re-activate

  try {
    await payload.create({
      collection: 'subscribers',
      data: { email, frequency, source },
      overrideAccess: true,
    })
    return 'created'
  } catch (err) {
    if (isUniqueConstraintError(err)) return 'exists'
    throw err
  }
}

export async function subscribe(_prev: State, form: FormData): Promise<State> {
  if (form.get('website')) return { ok: true } // honeypot: bots fill this in
  const parsed = SubscribeSchema.safeParse({
    email: form.get('email'),
    frequency: form.get('frequency') === 'daily' ? 'daily' : 'weekly',
  })
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message || 'Please enter a valid email address.' }
  }
  if (!(await verifyTurnstile(turnstileToken(form)))) {
    return { message: 'Spam check failed. Please try again.' }
  }
  const outcome = await addSubscriber(parsed.data.email, parsed.data.frequency, 'form')
  return {
    ok: true,
    message:
      outcome === 'exists'
        ? "You're already subscribed with this email address."
        : "You're on the list. Thanks for subscribing.",
  }
}

export async function signUp(_prev: State, form: FormData): Promise<State> {
  if (form.get('website')) return { ok: true }
  const parsed = SignUpSchema.safeParse({
    name: form.get('name'),
    email: form.get('email'),
    password: form.get('password'),
  })
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message || 'Check your details and try again.' }
  }
  if (!(await verifyTurnstile(turnstileToken(form)))) {
    return { message: 'Spam check failed. Please try again.' }
  }

  const { name, email, password } = parsed.data
  const payload = await getPayloadClient()
  try {
    await payload.create({
      collection: 'users',
      data: { name, email, password, role: 'reader' },
      overrideAccess: true, // verification email is sent automatically
    })
  } catch {
    return { message: 'We could not create that account. If you already have one, try logging in.' }
  }

  try {
    await addSubscriber(email, 'weekly', 'signup')
  } catch (err) {
    logRouteEvent('warn', 'signup.add_subscriber_failed', {
      requestId: createRequestId(),
      error: err instanceof Error ? err.message : String(err),
    })
  }
  return { ok: true, message: 'Almost done. Check your email and click the verification link.' }
}

export async function postComment(_prev: State, form: FormData): Promise<State> {
  const user = await getCurrentUser()
  if (!user) return { message: 'Please log in to comment.' }
  if (!user._verified) return { message: 'Please verify your email before commenting.' }
  if (form.get('website')) return { ok: true }

  const parsed = CommentSchema.safeParse({
    articleId: form.get('articleId'),
    body: form.get('body'),
  })
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message || 'Something went wrong.' }
  }
  const { articleId, body } = parsed.data
  if (!(await verifyTurnstile(turnstileToken(form)))) {
    return { message: 'Spam check failed. Please try again.' }
  }

  const payload = await getPayloadClient()

  // rate limit: 3 comments per 10 minutes per user
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const recent = await payload.count({
    collection: 'comments',
    where: { and: [{ user: { equals: user.id } }, { createdAt: { greater_than: since } }] },
    overrideAccess: true,
  })
  if (recent.totalDocs >= 3) {
    return { message: 'Slow down a little. Please try again in a few minutes.' }
  }

  const article = await payload
    .findByID({ collection: 'articles', id: articleId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!article || article.status !== 'published') {
    return { message: 'This article is not open for comments.' }
  }

  // anything containing a link waits for a moderator
  const hasLink = /https?:\/\/|www\./i.test(body)
  await payload.create({
    collection: 'comments',
    data: { article: articleId, user: user.id, body, status: hasLink ? 'pending' : 'approved' },
    overrideAccess: true,
  })

  revalidatePath(`/article/${article.slug}`)
  return {
    ok: true,
    message: hasLink
      ? 'Thanks. Comments with links are reviewed before they appear.'
      : 'Comment posted.',
  }
}

export async function unsubscribeByToken(
  token: string,
): Promise<{ ok: boolean; status: 'unsubscribed' | 'already' | 'invalid' }> {
  const trimmed = String(token || '').trim()
  if (!trimmed || trimmed.length > 128) {
    return { ok: false, status: 'invalid' }
  }

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'subscribers',
    where: { token: { equals: trimmed } },
    limit: 1,
    overrideAccess: true,
  })
  const subscriber = docs[0]
  if (!subscriber) {
    return { ok: false, status: 'invalid' }
  }
  if (subscriber.status === 'unsubscribed') {
    return { ok: true, status: 'already' }
  }

  await payload.update({
    collection: 'subscribers',
    id: subscriber.id,
    data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
    overrideAccess: true,
  })
  return { ok: true, status: 'unsubscribed' }
}

export async function unsubscribe(form: FormData) {
  const token = String(form.get('token') || '').trim()
  const res = await unsubscribeByToken(token)
  redirect(`/unsubscribe?done=1&status=${res.status}`)
}
