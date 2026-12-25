/**
 * actions-profile.ts
 * Quiz profile actions. createProfile() registers two names, a public username and a private
 * phone number (spam-checked; username and phone must be unique). There is no age check.
 * requestPhoneCode() and verifyPhoneCode() are the DORMANT SMS verification: they do nothing
 * until SMS is switched on in the environment.
 */
'use server'

import { createHash, timingSafeEqual } from 'crypto'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { getPlayerFor } from '@/lib/quizAccess'
import { grantInitialPlayerSetup } from '@/lib/quizBadges'
import { NAME_RE, USERNAME_RE, normalizePhone } from '@/lib/quizCore'
import { go } from '@/lib/quizNav'
import { sendSmsDetailed, smsEnabled } from '@/lib/sms'
import { isKenya, matchCounty } from '@/lib/counties'
import { matchCountry } from '@/lib/countries'
import { derivePlayerSafetyDefaults, resolveAgeBand } from '@/lib/quizSafety'

const P = '/quiz/profile'
const hash = (code: string) =>
  createHash('sha256').update(`${code}:${process.env.PAYLOAD_SECRET}`).digest('hex')

const ProfileSchema = z
  .object({
    firstName: z.string().trim().regex(NAME_RE, 'Enter your first name and your last name.'),
    lastName: z.string().trim().regex(NAME_RE, 'Enter your first name and your last name.'),
    username: z
      .string()
      .trim()
      .regex(USERNAME_RE, 'Username: 3 to 20 letters, numbers or underscores.'),
    phoneRaw: z.string().trim().min(7, 'Enter a valid phone number, for example 0712 345 678.'),
  })
  .strict()

export async function createProfile(form: FormData) {
  const user: any = await getCurrentUser()
  if (!user) go(P, 'Please log in first.')
  if (!user._verified) go(P, 'Please verify your email first.')
  if (await getPlayerFor(user.id)) go(P, 'You already have a quiz profile.')

  const ageBand = resolveAgeBand(form.get('birthYear'))
  if (!ageBand) {
    go(P, 'Please enter your birth year to continue.')
  }
  if (ageBand === 'under13') {
    go(P, 'Players under 13 use Safe Play mode without a stored profile. Head to /quiz to play.')
  }
  const safety = derivePlayerSafetyDefaults(ageBand, false)

  const parsed = ProfileSchema.safeParse({
    firstName: form.get('firstName') ?? '',
    lastName: form.get('lastName') ?? '',
    username: form.get('username') ?? '',
    phoneRaw: form.get('phone') ?? '',
  })
  if (!parsed.success) {
    go(P, parsed.error.issues[0]?.message || 'Check your profile details.')
  }
  const { firstName, lastName, username, phoneRaw } = parsed.data
  const phone = normalizePhone(phoneRaw)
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

  const confirmLoc = form.get('confirmLocation') === 'on'
  const rawCountry = String(form.get('country') ?? '').trim()
  const rawCounty = String(form.get('county') ?? '').trim()
  const country = matchCountry(rawCountry) ?? 'Kenya'
  const county = isKenya(country) ? matchCounty(rawCounty) : null
  const locationConfirmed = confirmLoc && (isKenya(country) ? Boolean(country) : true)

  const rawBirthYear = Math.floor(Number(form.get('birthYear')))
  try {
    const created: any = await payload.create({
      collection: 'quiz-players',
      data: {
        user: user.id,
        firstName,
        lastName,
        username,
        phone,
        rank: 'kurutu',
        country,
        county: county ?? undefined,
        locationConfirmed,
        birthYear: rawBirthYear,
        ageBand,
        isMinor: safety.isMinor,
        guardianVerified: safety.guardianVerified,
        publicLeaderboardOptIn: safety.publicLeaderboardOptIn,
        soloRating: 1200,
        soloMatches: 0,
      } as any,
      overrideAccess: true,
    })
    await grantInitialPlayerSetup(payload, created.id)
  } catch {
    go(P, 'Could not create the profile. Please try again.')
  }
  go(P, 'Profile created with 100 KI Points and your Kurutu badge. Play on!')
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
  const smsResult = await sendSmsDetailed(
    player.phone,
    `Your Kaskazini Intel code is ${code}. It expires in 10 minutes.`,
  )
  go(
    P,
    smsResult.ok
      ? 'Code sent. Enter it below.'
      : `Could not send the SMS (ref: ${smsResult.requestId}). Please check your number or tap Send code again.`,
  )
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

export async function updatePlayerLocation(form: FormData) {
  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null
  if (!player) go(P, 'Create your profile first.')

  const country = matchCountry(form.get('country'))
  if (!country) go(P, 'Please select a valid country.')
  const rawCounty = String(form.get('county') ?? '').trim()
  let county: string | null = null
  if (isKenya(country) && rawCounty) {
    county = matchCounty(rawCounty)
    if (!county) go(P, 'Please select a valid Kenya county.')
  }

  const confirmed = form.get('confirmLocation') === 'on'
  if (!confirmed) {
    go(P, 'Please tick the confirmation box to save your country and county.')
  }

  const payload = await getPayloadClient()
  await payload.update({
    collection: 'quiz-players',
    id: player.id,
    data: {
      country,
      county: isKenya(country) ? county : null,
      locationConfirmed: true,
    } as any,
    overrideAccess: true,
  })
  go(
    P,
    isKenya(country) && county
      ? `Location confirmed: ${county}, Kenya.`
      : `Location confirmed: ${country}.`,
  )
}

