/**
 * contact/actions.ts
 * sendContact(): saves a contact message. Checks a hidden honeypot, a rate limit (5 per hour per
 * connection), the spam check, and every field (name, subject, typed subject for "Other",
 * message, email and phone are all required, even for signed-in users). Stores the message for
 * the editors, and emails it to CONTACT_TO if that is set.
 */
'use server'

import { headers } from 'next/headers'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { rateLimited } from '@/lib/analytics'
import { normalizePhone } from '@/lib/quizCore'
import { SUBJECTS, subjectLabel } from '@/lib/contact'

export type ContactState = { ok?: boolean; message?: string }
const text = (v: FormDataEntryValue | null, n: number) =>
  String(v ?? '')
    .trim()
    .slice(0, n)

export async function sendContact(_p: ContactState, form: FormData): Promise<ContactState> {
  if (form.get('website')) return { ok: true, message: 'Thank you.' } // honeypot
  const ip = ((await headers()).get('x-forwarded-for') ?? 'local').split(',')[0].trim()
  if (rateLimited(`contact:${ip}`, 5, 3_600_000))
    return { message: 'Too many messages from this connection. Please try again later.' }
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? ''))))
    return { message: 'Spam check failed. Please try again.' }

  const name = text(form.get('name'), 80)
  const subject = String(form.get('subject') ?? '')
  const other = text(form.get('subjectOther'), 100)
  const message = text(form.get('message'), 3000)
  const email = text(form.get('email'), 120).toLowerCase()
  const phone = normalizePhone(String(form.get('phone') ?? ''))

  if (name.length < 2) return { message: 'Please enter your name.' }
  if (!SUBJECTS.some((s) => s.value === subject)) return { message: 'Choose a subject.' }
  if (subject === 'other' && other.length < 3)
    return { message: 'Tell us what your message is about.' }
  if (message.length < 10) return { message: 'Please write a message of at least 10 characters.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { message: 'Enter a valid email address.' }
  if (!phone) return { message: 'Enter a valid phone number, for example 0712 345 678.' }

  const user: any = await getCurrentUser()
  const payload = await getPayloadClient()
  try {
    await payload.create({
      collection: 'contact-messages',
      data: {
        subject,
        subjectOther: subject === 'other' ? other : undefined,
        message,
        name,
        email,
        phone,
        user: user?.id,
      } as never,
      overrideAccess: true,
    })
  } catch {
    return { message: 'Could not send your message. Please try again.' }
  }

  if (process.env.CONTACT_TO) {
    try {
      await payload.sendEmail({
        to: process.env.CONTACT_TO,
        subject: `[Contact] ${subject === 'other' ? other : subjectLabel(subject)}`,
        text: `From: ${name}\nEmail: ${email}\nPhone: ${phone}\n\n${message}`,
        replyTo: email,
      })
    } catch (e) {
      payload.logger.error(`Contact email failed: ${String(e)}`)
    }
  }
  return { ok: true, message: 'Thank you. We have your message and will reply by email or phone.' }
}
