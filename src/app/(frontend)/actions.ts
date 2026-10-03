'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'

type State = { ok?: boolean; message?: string }

const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const turnstileToken = (f: FormData) => String(f.get('cf-turnstile-response') || '')

async function addSubscriber(
  email: string,
  frequency: 'daily' | 'weekly',
  source: 'form' | 'signup',
) {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: email } },
    limit: 1,
  })
  if (docs[0]) return // already on the list; never silently re-activate
  await payload.create({
    collection: 'subscribers',
    data: { email, frequency, source },
    overrideAccess: true,
  })
}

export async function subscribe(_prev: State, form: FormData): Promise<State> {
  if (form.get('website')) return { ok: true } // honeypot: bots fill this in
  const email = String(form.get('email') || '')
    .trim()
    .toLowerCase()
  const frequency = form.get('frequency') === 'daily' ? 'daily' : 'weekly'
  if (!emailOk(email)) return { message: 'Please enter a valid email address.' }
  if (!(await verifyTurnstile(turnstileToken(form))))
    return { message: 'Spam check failed. Please try again.' }
  await addSubscriber(email, frequency, 'form')
  return { ok: true, message: "You're on the list. Thanks for subscribing." }
}

export async function signUp(_prev: State, form: FormData): Promise<State> {
  if (form.get('website')) return { ok: true }
  const name = String(form.get('name') || '').trim()
  const email = String(form.get('email') || '')
    .trim()
    .toLowerCase()
  const password = String(form.get('password') || '')
  if (name.length < 2) return { message: 'Please enter your name.' }
  if (!emailOk(email)) return { message: 'Please enter a valid email address.' }
  if (password.length < 8) return { message: 'Password must be at least 8 characters.' }
  if (!(await verifyTurnstile(turnstileToken(form))))
    return { message: 'Spam check failed. Please try again.' }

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
  await addSubscriber(email, 'weekly', 'signup')
  return { ok: true, message: 'Almost done. Check your email and click the verification link.' }
}

export async function postComment(_prev: State, form: FormData): Promise<State> {
  const user = await getCurrentUser()
  if (!user) return { message: 'Please log in to comment.' }
  if (!user._verified) return { message: 'Please verify your email before commenting.' }
  if (form.get('website')) return { ok: true }

  const articleId = Number(form.get('articleId'))
  const body = String(form.get('body') || '').trim()
  if (!articleId) return { message: 'Something went wrong.' }
  if (body.length < 2 || body.length > 1000)
    return { message: 'Comments must be 2 to 1000 characters.' }
  if (!(await verifyTurnstile(turnstileToken(form))))
    return { message: 'Spam check failed. Please try again.' }

  const payload = await getPayloadClient()

  // rate limit: 3 comments per 10 minutes per user
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const recent = await payload.count({
    collection: 'comments',
    where: { and: [{ user: { equals: user.id } }, { createdAt: { greater_than: since } }] },
    overrideAccess: true,
  })
  if (recent.totalDocs >= 3)
    return { message: 'Slow down a little. Please try again in a few minutes.' }

  const article = await payload
    .findByID({ collection: 'articles', id: articleId, depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!article || article.status !== 'published')
    return { message: 'This article is not open for comments.' }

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

export async function unsubscribe(form: FormData) {
  const token = String(form.get('token') || '')
  if (token) {
    const payload = await getPayloadClient()
    const { docs } = await payload.find({
      collection: 'subscribers',
      where: { token: { equals: token } },
      limit: 1,
    })
    if (docs[0]) {
      await payload.update({
        collection: 'subscribers',
        id: docs[0].id,
        data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
        overrideAccess: true,
      })
    }
  }
  redirect('/unsubscribe?done=1')
}
