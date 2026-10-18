/**
 * ContactForm.tsx (client component)
 * The contact form. The visitor picks a subject (a text box appears for "Other"), writes a
 * message, and presses Continue. A dialog then asks for their email and phone number (always,
 * even if they are signed in) and sends. The spam check sits in the form; a hidden field traps
 * bots. Server messages show in the form and inside the dialog.
 */
'use client'
import { useActionState, useRef, useState } from 'react'
import { sendContact, type ContactState } from '@/app/(frontend)/contact/actions'
import { SUBJECTS } from '@/lib/contact'
import { Field, inputCls as f } from './FormBits'
import { Turnstile } from './Turnstile'

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {})
  const form = useRef<HTMLFormElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [subject, setSubject] = useState('general')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [err, setErr] = useState('')

  if (state.ok)
    return (
      <p role="status" className="border-l-4 border-accent bg-neutral-50 p-4 text-lg">
        {state.message}
      </p>
    )

  const next = () => {
    const form_ = form.current
    if (!form_) return
    // check only the visible fields; the dialog fields are checked on Send
    const ok = [...form_.querySelectorAll<HTMLInputElement>('[data-step1]')].every((el) =>
      el.reportValidity(),
    )
    if (ok) dialog.current?.showModal()
  }

  const send = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErr('Enter a valid email address.')
    if (phone.replace(/\D/g, '').length < 9) return setErr('Enter your phone number.')
    setErr('')
    form.current?.requestSubmit()
  }

  const shown = err || state.message

  return (
    <form ref={form} action={action}>
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <Field t="Your name">
        <input data-step1 name="name" required minLength={2} maxLength={80} className={f} />
      </Field>
      <Field t="Subject">
        <select
          data-step1
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className={f}
        >
          {SUBJECTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </Field>
      {subject === 'other' && (
        <Field t="What is it about?">
          <input
            data-step1
            name="subjectOther"
            required
            minLength={3}
            maxLength={100}
            className={f}
          />
        </Field>
      )}
      <Field t="Message">
        <textarea
          data-step1
          name="message"
          required
          minLength={10}
          maxLength={3000}
          rows={6}
          className={f}
        />
      </Field>

      <Turnstile resetKey={state} />
      <button
        type="button"
        onClick={next}
        className="kicker bg-ink px-6 py-3 text-white hover:bg-accent"
      >
        Continue
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="contact-dialog-title"
        className="m-auto w-[min(92vw,28rem)] border border-ink bg-white p-5 text-text backdrop:bg-black/60"
      >
        <h2 id="contact-dialog-title" className="headline mb-1 text-3xl">
          Where can we reach you?
        </h2>
        <p className="mb-4 text-sm text-neutral-700">
          Please give your email and phone number, even if you have an account with us.
        </p>
        <Field t="Email">
          <input
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className={f}
          />
        </Field>
        <Field t="Phone number">
          <input
            name="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            placeholder="0712 345 678"
            className={f}
          />
        </Field>
        {shown && (
          <p role="alert" className="kicker mb-3 text-red-700">
            {shown}
          </p>
        )}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={send}
            className="kicker bg-ink px-5 py-3 text-white hover:bg-accent disabled:opacity-50"
          >
            {pending ? 'Sending...' : 'Send message'}
          </button>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="kicker border border-ink px-5 py-3 hover:bg-neutral-100"
          >
            Back
          </button>
        </div>
      </dialog>
    </form>
  )
}
