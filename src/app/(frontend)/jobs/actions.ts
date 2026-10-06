/**
 * jobs/actions.ts
 * submitJob(): the server action behind /jobs/post. Needs a logged-in user with a verified
 * email and a spam check. Checks every field, limits non-staff to 5 submissions a day, and
 * saves the job. Editors and admins go live at once; everyone else waits for approval.
 */
'use server'

import { redirect } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { isEditorOrAdmin } from '@/access/roles'
import { CURRENCIES, EMPLOYMENT, LEVELS, PERIODS, WORK_MODES, safeHttp } from '@/lib/jobs'

function back(msg: string): never {
  redirect(`/jobs/post?msg=${encodeURIComponent(msg.slice(0, 250))}`)
}
const pick = (v: FormDataEntryValue | null, list: { value: string }[], d: string) =>
  list.some((o) => o.value === String(v)) ? String(v) : d
const text = (v: FormDataEntryValue | null, n: number) =>
  String(v ?? '')
    .trim()
    .slice(0, n)
const lines = (v: FormDataEntryValue | null, n: number) =>
  String(v ?? '')
    .split(/\r?\n/)
    .map((s) =>
      s
        .replace(/^[-•*\s]+/, '')
        .trim()
        .slice(0, 200),
    )
    .filter(Boolean)
    .slice(0, n)
const money = (v: FormDataEntryValue | null) => (String(v ?? '').trim() === '' ? null : Number(v))

export async function submitJob(form: FormData) {
  const user: any = await getCurrentUser()
  if (!user) back('Please log in first.')
  if (!user._verified) back('Please verify your email first.')
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
    back('Spam check failed. Please try again.')

  const staff = isEditorOrAdmin(user)
  const payload = await getPayloadClient()
  if (!staff) {
    const n = await payload.count({
      collection: 'jobs',
      where: {
        and: [
          { owner: { equals: user.id } },
          { createdAt: { greater_than: new Date(Date.now() - 86_400_000).toISOString() } },
        ],
      },
      overrideAccess: true,
    })
    if (n.totalDocs >= 5) back('Daily limit reached: 5 job posts. Please try again tomorrow.')
  }

  const title = text(form.get('title'), 120)
  const companyName = text(form.get('companyName'), 100)
  const overview = text(form.get('overview'), 500)
  if (title.length < 4) back('Give the job a title.')
  if (companyName.length < 2) back('Enter the company that is hiring.')
  if (overview.length < 30) back('Write a short overview of the role (at least 30 characters).')

  const workMode = pick(form.get('workMode'), WORK_MODES, 'onsite')
  const city = text(form.get('city'), 60)
  const country = text(form.get('country'), 60)
  const remoteRegion = text(form.get('remoteRegion'), 60)
  if (workMode === 'remote' && !remoteRegion)
    back('Say where remote applicants may live, for example Global or Kenya only.')
  if (workMode !== 'remote' && (!city || !country))
    back('Enter the city and country for on-site and hybrid jobs.')

  const nicheId = Number(form.get('niche'))
  const niche = nicheId
    ? await payload.findByID({ collection: 'job-niches', id: nicheId, depth: 0 }).catch(() => null)
    : null
  if (!niche) back('Choose a niche.')

  const applyRaw = text(form.get('applyUrl'), 300)
  const applyUrl = applyRaw ? safeHttp(applyRaw) : null
  const applyEmail = text(form.get('applyEmail'), 120)
  if (applyRaw && !applyUrl) back('The apply link must start with https://')
  if (applyEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applyEmail))
    back('Enter a valid apply email.')
  if (!applyUrl && !applyEmail) back('Add an apply link or an apply email.')

  const companyUrlRaw = text(form.get('companyUrl'), 300)
  if (companyUrlRaw && !safeHttp(companyUrlRaw))
    back('The company website must start with https://')

  const payMin = money(form.get('payMin'))
  const payMax = money(form.get('payMax'))
  if (
    (payMin != null && (Number.isNaN(payMin) || payMin < 0)) ||
    (payMax != null && (Number.isNaN(payMax) || payMax < 0))
  )
    back('Pay must be a number.')
  if (payMin != null && payMax != null && payMax < payMin)
    back('"Pay up to" cannot be lower than "Pay from".')

  const closes = text(form.get('closesAt'), 10)
  if (closes && !/^\d{4}-\d{2}-\d{2}$/.test(closes)) back('Closing date is not valid.')

  const responsibilities = lines(form.get('responsibilities'), 8).map((t) => ({ text: t }))
  const requirements = lines(form.get('requirements'), 8).map((t) => ({ text: t }))

  let doc: any
  try {
    doc = await payload.create({
      collection: 'jobs',
      data: {
        title,
        companyName,
        companyUrl: companyUrlRaw ? safeHttp(companyUrlRaw) : undefined,
        niche: niche!.id,
        workMode,
        city: workMode === 'remote' ? undefined : city,
        country: workMode === 'remote' ? undefined : country,
        remoteRegion: workMode === 'remote' ? remoteRegion : undefined,
        timezoneNote:
          workMode === 'remote' ? text(form.get('timezoneNote'), 100) || undefined : undefined,
        level: pick(form.get('level'), LEVELS, 'mid'),
        employment: pick(form.get('employment'), EMPLOYMENT, 'full-time'),
        payMin: payMin ?? undefined,
        payMax: payMax ?? undefined,
        payCurrency: pick(form.get('payCurrency'), CURRENCIES, 'KES'),
        payPeriod: pick(form.get('payPeriod'), PERIODS, 'month'),
        overview,
        responsibilities,
        requirements,
        applyUrl: applyUrl ?? undefined,
        applyEmail: applyEmail || undefined,
        closesAt: closes ? `${closes}T23:59:59+03:00` : undefined,
        status: staff ? 'live' : 'pending',
        owner: user.id,
      } as any,
      overrideAccess: true,
    })
  } catch {
    back('Could not save the job. Please check the fields and try again.')
  }
  if (staff) redirect(`/jobs/${doc.slug}`)
  redirect(
    '/jobs?msg=' +
      encodeURIComponent('Thank you. Your job is with the editors and will appear once approved.'),
  )
}
