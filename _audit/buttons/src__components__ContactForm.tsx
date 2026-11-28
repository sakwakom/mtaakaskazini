/**
 * ContactForm.tsx
 * Pacer Dark Theme.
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
      <p
        role="status"
        className="border-l-2 border-[#83c68e] bg-white/5 p-4 font-mono text-[13px] text-white"
      >
        {state.message}
      </p>
    )

  const next = () => {
    const form_ = form.current
    if (!form_) return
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
        className="font-mono text-[13px] uppercase tracking-widest bg-white/10 px-6 py-3 text-white hover:bg-white/20 transition-colors"
      >
        Continue
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="contact-dialog-title"
        className="m-auto w-[min(92vw,28rem)] border border-dotted border-white/30 bg-[#101a14] p-6 text-white backdrop:bg-black/80"
      >
        <h2 id="contact-dialog-title" className="font-display text-[28px] uppercase mb-2">
          Where can we reach you?
        </h2>
        <p className="mb-6 font-sans text-[14px] text-white/60">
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
          <p
            role="alert"
            className="font-mono text-[11px] uppercase tracking-widest mb-4 text-red-400"
          >
            {shown}
          </p>
        )}
        <div className="flex gap-3 mt-6">
          <button
            type="button"
            disabled={pending}
            onClick={send}
            className="font-mono text-[13px] uppercase tracking-widest bg-[#83c68e] text-[#101a14] px-5 py-3 hover:opacity-90 disabled:opacity-50 transition-colors"
          >
            {pending ? 'Sending...' : 'Send message'}
          </button>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="font-mono text-[13px] uppercase tracking-widest border border-dotted border-white/30 px-5 py-3 hover:bg-white/5 transition-colors text-white"
          >
            Back
          </button>
        </div>
      </dialog>
    </form>
  )
}
