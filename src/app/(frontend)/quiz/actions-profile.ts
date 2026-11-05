/**
 * actions-profile.ts
 * Quiz profile actions. createProfile() registers two names, a public username and a private
 * phone number (spam-checked; username and phone must be unique). There is no age check.
 * requestPhoneCode() and verifyPhoneCode() are the DORMANT SMS verification: they do nothing
 * until SMS is switched on in the environment.
 */
'use server'

import { createHash, timingSafeEqual } from 'crypto'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { getPlayerFor } from '@/lib/quizAccess'
import { NAME_RE, USERNAME_RE, normalizePhone } from '@/lib/quizCore'
import { go } from '@/lib/quizNav'
import { sendSms, smsEnabled } from '@/lib/sms'

const P = '/quiz/profile'
const hash = (code: string) =>
  createHash('sha256').update(`${code}:${process.env.PAYLOAD_SECRET}`).digest('hex')

export async function createProfile(form: FormData) {
  const user: any = await getCurrentUser()
  if (!user) go(P, 'Please log in first.')
  if (!user._verified) go(P, 'Please verify your email first.')
  if (await getPlayerFor(user.id)) go(P, 'You already have a quiz profile.')

  const firstName = String(form.get('firstName') ?? '').trim()
  const lastName = String(form.get('lastName') ?? '').trim()
  const username = String(form.get('username') ?? '').trim()
  const phone = normalizePhone(String(form.get('phone') ?? ''))
  if (!NAME_RE.test(firstName) || !NAME_RE.test(lastName))
    go(P, 'Enter your first name and your last name.')
  if (!USERNAME_RE.test(username)) go(P, 'Username: 3 to 20 letters, numbers or underscores.')
  if (!phone) go(P, 'Enter a valid phone number, for example 0712 345 678.')
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
    go(P, 'Spam check failed. Please try again.')

  const payload = await getPayloadClient()
  const dupName = await payload.count({
    collection: 'quiz-players',
    where: { usernameLower: { equals: username.toLowerCase() } },
    overrideAccess: true,
  })
  if (dupName.totalDocs) go(P, 'That username is taken. Choose another.')
  const dupPhone = await payload.count({
    collection: 'quiz-players',
    where: { phone: { equals: phone } },
    overrideAccess: true,
  })
  if (dupPhone.totalDocs) go(P, 'That phone number is already registered.')

  try {
    await payload.create({
      collection: 'quiz-players',
      data: { user: user.id, firstName, lastName, username, phone } as any,
      overrideAccess: true,
    })
  } catch {
    go(P, 'Could not create the profile. Please try again.')
  }
  go(P, 'Profile created. You can now play and create quizzes.')
}

export async function requestPhoneCode() {
  const user: any = await getCurrentUser()
  const player = user ? await getPlayerFor(user.id) : null
  if (!player) go(P, 'Create your profile first.')
  if (!smsEnabled()) go(P, 'Phone verification is not switched on yet.')
  const code = String(Math.floor(100000 + Math.random() * 900000))
  const payload = await getPayloadClient()
  await payload.update({
    collection: 'quiz-players',
    id: player.id,
    data: {
      phoneCodeHash: hash(code),
      phoneCodeExpires: new Date(Date.now() + 10 * 60000).toISOString(),
    } as any,
    overrideAccess: true,
  })
  const ok = await sendSms(
    player.phone,
    `Your Kaskazini Intel code is ${code}. It expires in 10 minutes.`,
  )
  go(P, ok ? 'Code sent. Enter it below.' : 'Could not send the SMS. Try again later.')
}

export async function verifyPhoneCode(form: FormData) {
  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null
  if (!player) go(P, 'Create your profile first.')
  const payload = await getPayloadClient()
  const full: any = await payload.findByID({
    collection: 'quiz-players',
    id: player.id,
    depth: 0,
    overrideAccess: true,
  })
  const code = String(form.get('code') ?? '').trim()
  const expired = !full.phoneCodeExpires || new Date(full.phoneCodeExpires).getTime() < Date.now()
  const a = Buffer.from(hash(code))
  const b = Buffer.from(String(full.phoneCodeHash ?? ''))
  if (expired || a.length !== b.length || !timingSafeEqual(a, b))
    go(P, 'That code is wrong or has expired.')
  await payload.update({
    collection: 'quiz-players',
    id: player.id,
    data: { phoneVerified: true, phoneCodeHash: '', phoneCodeExpires: null } as any,
    overrideAccess: true,
  })
  go(P, 'Phone verified.')
}
