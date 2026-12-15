/**
 * account/notifications/actions.ts
 * saveNotifications(): saves the signed-in user's notification choices (creating the row on first
 * save). Followed teams are trimmed to 10 lines of 40 characters. Needs a verified account.
 */
'use server'

import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

const KEYS = ['events', 'quizzes', 'matches', 'raises', 'dataUpdates'] as const

export async function saveNotifications(form: FormData) {
  const user: any = await getCurrentUser()
  const done = (msg: string): never =>
    redirect(`/account/notifications?msg=${encodeURIComponent(msg)}`)
  if (!user?._verified) done('Please log in with a verified account.')

  const data: Record<string, unknown> = Object.fromEntries(
    KEYS.map((k) => [k, form.get(k) === 'on']),
  )
  data.followedTeams = String(form.get('followedTeams') ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean)
    .slice(0, 10)
    .join('\n')

  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'notification-prefs',
    where: { user: { equals: user.id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (found.docs[0])
    await payload.update({
      collection: 'notification-prefs',
      id: found.docs[0].id,
      data: data as any,
      overrideAccess: true,
    })
  else
    await payload.create({
      collection: 'notification-prefs',
      data: { ...data, user: user.id } as any,
      overrideAccess: true,
    })
  done('Saved.')
}
