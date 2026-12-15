/**
 * contact/actions.ts
 * sendContact(): saves a contact message. Checks a hidden honeypot, a rate limit (5 per hour per
 * trusted client IP), the spam check, and Zod-validated fields. Stores the message for
 * the editors, and emails it to CONTACT_TO if that is set.
 */
'use server'

import { headers } from 'next/headers'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { verifyTurnstile } from '@/lib/turnstile'
import { rateLimited } from '@/lib/analytics'
import { getClientIp } from '@/lib/requestIp'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { normalizePhone } from '@/lib/quizCore'
import { SUBJECTS, subjectLabel } from '@/lib/contact'

export type ContactState = { ok?: boolean; message?: string }

const ContactSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your name.').max(80),
    subject: z
      .string()
      .refine((v) => SUBJECTS.some((s) => s.value === v), 'Choose a subject.'),
    subjectOther: z.string().trim().max(100),
    message: z
      .string()
      .trim()
      .min(10, 'Please write a message of at least 10 characters.')
      .max(3000),
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(120),
    phoneRaw: z.string(),
  })
  .strict()

export async function sendContact(_p: ContactState, form: FormData): Promise<ContactState> {
  if (form.get('website')) return { ok: true, message: 'Thank you.' } // honeypot
  const ip = getClientIp(await headers())
  if (rateLimited(`contact:${ip}`, 5, 3_600_000)) {
    return { message: 'Too many messages from this connection. Please try again later.' }
  }
  if (!(await verifyTurnstile(String(form.get('cf-turnstile-response') ?? '')))) {
    return { message: 'Spam check failed. Please try again.' }
  }

  const parsed = ContactSchema.safeParse({
    name: form.get('name') ?? '',
    subject: form.get('subject') ?? '',
    subjectOther: form.get('subjectOther') ?? '',
    message: form.get('message') ?? '',
    email: form.get('email') ?? '',
    phoneRaw: String(form.get('phone') ?? ''),
  })
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message || 'Check your contact form details.' }
  }

  const { name, subject, subjectOther: other, message, email, phoneRaw } = parsed.data
  if (subject === 'other' && other.length < 3) {
    return { message: 'Tell us what your message is about.' }
  }
  const phone = normalizePhone(phoneRaw)
  if (!phone) {
    return { message: 'Enter a valid phone number, for example 0712 345 678.' }
  }

  const requestId = createRequestId()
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
  } catch (err) {
    logRouteEvent('error', 'contact.create_failed', {
      requestId,
      error: err instanceof Error ? err.message : String(err),
    })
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
      logRouteEvent('error', 'contact.email_failed', {
        requestId,
        error: e instanceof Error ? e.message : String(e),
      })
    }
  }
  return { ok: true, message: 'Thank you. We have your message and will reply by email or phone.' }
}
