/**
 * events/actions.ts
 * submitEvent(): the server action behind /events/submit. Needs a logged-in user with a
 * verified email and a spam check. Checks every field, limits non-staff to 5 submissions a
 * day and saves the event as free listing. Editors and admins go live at once; everyone else
 * waits for approval. Paid promotion is never set here; editors do that in the admin.
 */
'use server'

import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { isEditorOrAdmin } from '@/access/roles'
import { EVENT_CURRENCIES, EVENT_TYPES, FOCUS, FORMATS, safeHttp } from '@/lib/events'
import { isMapUrl } from '@/lib/events'
import { readImage, storeImage } from '@/lib/upload'

function back(msg: string): never {
  redirect(`/events/submit?msg=${encodeURIComponent(msg.slice(0, 250))}`)
}
const pick = (v: FormDataEntryValue | null, list: { value: string }[], d: string) =>
  list.some((o) => o.value === String(v)) ? String(v) : d
const text = (v: FormDataEntryValue | null, n: number) =>
  String(v ?? '')
    .trim()
    .slice(0, n)
const when = (v: string) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? new Date(`${v}:00+03:00`) : null

export async function submitEvent(form: FormData) {
  const user: any = await getCurrentUser()
  if (!user) back('Please log in first.')
  if (!user._verified) back('Please verify your email first.')
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
    back('Spam check failed. Please try again.')

  const staff = isEditorOrAdmin(user)
  const payload = await getPayloadClient()
  if (!staff) {
    const n = await payload.count({
      collection: 'events',
      where: {
        and: [
          { owner: { equals: user.id } },
          { createdAt: { greater_than: new Date(Date.now() - 86_400_000).toISOString() } },
        ],
      },
      overrideAccess: true,
    })
    if (n.totalDocs >= 5) back('Daily limit reached: 5 events. Please try again tomorrow.')
  }

  const title = text(form.get('title'), 140)
  const description = text(form.get('description'), 2000)
  const organiser = text(form.get('organiser'), 100)
  if (title.length < 4) back('Give the event a title.')
  if (description.length < 30) back('Describe the event (at least 30 characters).')
  if (organiser.length < 2) back('Enter the organiser.')

  const start = when(text(form.get('startsAt'), 16))
  const endRaw = text(form.get('endsAt'), 16)
  const end = endRaw ? when(endRaw) : null
  if (!start) back('Enter the start date and time.')
  if (start!.getTime() < Date.now() - 86_400_000) back('The start date is in the past.')
  if (endRaw && !end) back('The end date is not valid.')
  if (end && end.getTime() <= start!.getTime()) back('The end must be after the start.')

  const format = pick(form.get('format'), FORMATS, 'in-person')
  const city = text(form.get('city'), 60)
  if (format !== 'online' && !city) back('Enter the city for in-person and hybrid events.')
  const address = text(form.get('address'), 200)
  if (format !== 'online' && !address) back('Enter the address for in-person and hybrid events.')
  const mapRaw = text(form.get('mapUrl'), 300)
  if (mapRaw && !isMapUrl(mapRaw)) back('The map link must be a Google Maps link.')
  const onlineRaw = text(form.get('onlineUrl'), 300)
  if (onlineRaw && !safeHttp(onlineRaw)) back('The online link must start with https://')
  if (format !== 'in-person' && !onlineRaw)
    back('Add the online link for online and hybrid events.')

  const ticketRaw = text(form.get('ticketUrl'), 300)
  if (ticketRaw && !safeHttp(ticketRaw)) back('The tickets link must start with https://')
  const orgRaw = text(form.get('organiserUrl'), 300)
  if (orgRaw && !safeHttp(orgRaw)) back('The organiser website must start with https://')
  const hero = await readImage(form.get('image'))
  if (!hero.ok) back(hero.error)

  const isFree = form.get('isFree') === 'on'
  const priceRaw = text(form.get('priceFrom'), 12)
  const priceFrom = priceRaw === '' ? null : Number(priceRaw)
  if (!isFree && priceFrom != null && (Number.isNaN(priceFrom) || priceFrom < 0))
    back('The ticket price must be a number.')

  let doc: any
  try {
    doc = await payload.create({
      collection: 'events',
      data: {
        title,
        description,
        image: hero.image ? await storeImage(hero.image, title) : undefined,
        organiser,
        organiserUrl: orgRaw ? safeHttp(orgRaw) : undefined,
        type: pick(form.get('type'), EVENT_TYPES, 'other'),
        focus: pick(form.get('focus'), FOCUS, 'tech'),
        format,
        startsAt: start!.toISOString(),
        endsAt: end ? end.toISOString() : undefined,
        venue: format === 'online' ? undefined : text(form.get('venue'), 100) || undefined,
        city: format === 'online' ? undefined : city,
        address: format === 'online' ? undefined : address,
        mapUrl: mapRaw || undefined,
        country: format === 'online' ? undefined : text(form.get('country'), 60) || 'Kenya',
        onlineUrl: onlineRaw ? safeHttp(onlineRaw) : undefined,
        isFree,
        priceFrom: isFree ? undefined : (priceFrom ?? undefined),
        priceCurrency: pick(form.get('priceCurrency'), EVENT_CURRENCIES, 'KES'),
        ticketUrl: ticketRaw ? safeHttp(ticketRaw) : undefined,
        status: staff ? 'live' : 'pending',
        owner: user.id,
      } as any,
      overrideAccess: true,
    })
  } catch {
    back('Could not save the event. Please check the fields and try again.')
  }
  if (staff) redirect(`/events/${doc.slug}`)
  redirect(
    '/events?msg=' +
      encodeURIComponent(
        'Thank you. Your event is with the editors and will appear once approved.',
      ),
  )
}
