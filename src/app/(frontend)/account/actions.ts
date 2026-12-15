'use server'

import { revalidatePath } from 'next/cache'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

export async function updateNewsletter(formData: FormData) {
  const user = await getCurrentUser()
  if (!user || !user.email) throw new Error('Unauthorized')

  const frequency = String(formData.get('frequency') || '')
  const action = String(formData.get('action') || 'update')

  const payload = await getPayloadClient()

  const res = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: user.email } },
    limit: 1,
    overrideAccess: true,
  })

  const sub = res.docs[0]
  if (!sub) {
    // Avoid disclosing whether an email exists in subscribers; return cleanly.
    revalidatePath('/account')
    return
  }

  if (action === 'unsubscribe') {
    await payload.update({
      collection: 'subscribers',
      id: sub.id,
      data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
      overrideAccess: true,
    })
  } else if (action === 'update' && (frequency === 'daily' || frequency === 'weekly')) {
    await payload.update({
      collection: 'subscribers',
      id: sub.id,
      data: { frequency, status: 'active', unsubscribedAt: null },
      overrideAccess: true,
    })
  }

  revalidatePath('/account')
}

export async function updatePreferences(formData: FormData) {
  const user = await getCurrentUser()
  if (!user || !user.email) throw new Error('Unauthorized')

  const payload = await getPayloadClient()

  // 1. Handle Newsletter (Subscribers collection)
  const wantsNewsletter = formData.get('newsletter') === 'on'
  const subRes = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: user.email } },
    limit: 1,
    overrideAccess: true,
  })

  if (wantsNewsletter) {
    if (subRes.docs.length > 0) {
      const sub = subRes.docs[0]
      if (sub.status === 'unsubscribed') {
        await payload.update({
          collection: 'subscribers',
          id: sub.id,
          data: { status: 'active', unsubscribedAt: null },
          overrideAccess: true,
        })
      }
    } else {
      await payload.create({
        collection: 'subscribers',
        data: {
          email: user.email,
          frequency: 'weekly', // default
          status: 'active',
          source: 'form',
        },
        overrideAccess: true,
      })
    }
  } else if (subRes.docs.length > 0 && subRes.docs[0].status === 'active') {
    await payload.update({
      collection: 'subscribers',
      id: subRes.docs[0].id,
      data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
      overrideAccess: true,
    })
  }

  // 2. Handle NotificationPrefs (Events, Quizzes, Polls, Jobs, Raises, Matches, Data Updates)
  const prefsData = {
    events: formData.get('events') === 'on',
    quizzes: formData.get('quizzes') === 'on',
    matches: formData.get('matches') === 'on',
    raises: formData.get('raises') === 'on',
    dataUpdates: formData.get('dataUpdates') === 'on',
    polls: formData.get('polls') === 'on',
    jobs: formData.get('jobs') === 'on',
  }

  const prefsRes = await payload.find({
    collection: 'notification-prefs',
    where: { user: { equals: user.id } },
    limit: 1,
    overrideAccess: true,
  })

  if (prefsRes.docs.length > 0) {
    await payload.update({
      collection: 'notification-prefs',
      id: prefsRes.docs[0].id,
      data: prefsData,
      overrideAccess: true,
    })
  } else {
    await payload.create({
      collection: 'notification-prefs',
      data: { user: user.id, ...prefsData },
      overrideAccess: true,
    })
  }

  revalidatePath('/account')
}
