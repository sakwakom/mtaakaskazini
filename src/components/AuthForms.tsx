'use client'
import Link from 'next/link'
import { useActionState, useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signUp } from '@/app/(frontend)/actions'
import { isValidResetToken, validateClientPasswordReset } from '@/lib/passwordReset'
import { sanitizeRedirectPath } from '@/lib/safeRedirect'
import { Turnstile } from './Turnstile'

const labelCls =
  'mb-1.5 block font-mono text-[11px] font-bold uppercase tracking-widest text-white/65'

const inputCls =
  'w-full min-h-[44px] border border-dotted border-white/25 bg-[#0a120d] px-3.5 py-2.5 ' +
  'font-mono text-sm text-white placeholder:text-white/35 transition-colors ' +
  'hover:border-white/40 focus:border-[#83c68e] focus-visible:outline-2 ' +
  'focus-visible:outline-[#83c68e] focus-visible:outline-offset-2 ' +
  '[&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#0a120d] ' +
  '[&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff]'

const btnCls =
  'btn-cta relative inline-flex w-full min-h-[44px] items-center justify-center py-3.5 mt-2 ' +
  'disabled:opacity-60 disabled:cursor-not-allowed'

function PasswordField({
  id,
  name,
  placeholder,
  minLength,
  autoComplete,
}: {
  id: string
  name: string
  placeholder: string
  minLength?: number
  autoComplete: string
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`${inputCls} pr-16`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex items-center px-3 font-mono text-[11px] uppercase tracking-widest text-white/55 hover:text-[#83c68e] bg-transparent border-0"
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}

export function SignUpForm() {
  const uid = useId()
  const [state, action, pending] = useActionState(signUp, {})

  if (state.ok) {
    const rawNext =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('next') : null
    const safeNext = sanitizeRedirectPath(rawNext, '')
    const loginHref = safeNext ? `/login?next=${encodeURIComponent(safeNext)}` : '/login'
    return (
      <div
        role="status"
        className="border border-dotted border-[#83c68e]/50 bg-[#83c68e]/10 p-4 font-mono text-sm text-[#83c68e]"
      >
        <p>{state.message}</p>
        <Link
          href={loginHref}
          className="mt-3 inline-block rounded-sm bg-[#83c68e] px-3 py-2 text-xs font-semibold uppercase tracking-widest text-[#101a14]"
        >
          {safeNext ? 'Continue to log in & accept invite' : 'Go to log in'}
        </Link>
      </div>
    )
  }

  return (
    <form action={action} className="space-y-4">
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div>
        <label htmlFor={`${uid}-name`} className={labelCls}>
          Full name
        </label>
        <input
          id={`${uid}-name`}
          name="name"
          type="text"
          required
          autoComplete="name"
          placeholder="Your name"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor={`${uid}-email`} className={labelCls}>
          Email address
        </label>
        <input
          id={`${uid}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={inputCls}
        />
      </div>

      <div>
        <label htmlFor={`${uid}-password`} className={labelCls}>
          Password
        </label>
        <PasswordField
          id={`${uid}-password`}
          name="password"
          minLength={8}
          autoComplete="new-password"
          placeholder="8+ characters"
        />
      </div>

      <Turnstile resetKey={state} />

      <p className="font-mono text-[11px] leading-relaxed text-white/50">
        Signing up includes our weekly editorial digest. You can unsubscribe at any time.
      </p>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        aria-label={pending ? 'Creating account, please wait' : undefined}
        className={btnCls}
      >
        <span className={pending ? 'invisible' : ''}>Create account</span>
        {pending && (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          </span>
        )}
      </button>

      {state.message && (
        <p
          role="alert"
          className="border border-dotted border-red-400/50 bg-red-950/30 px-3.5 py-2.5 font-mono text-xs text-red-200"
        >
          <span className="font-bold uppercase tracking-wider text-red-300">Error: </span>
          {state.message}
        </p>
      )}
    </form>
  )
}

export function LoginForm() {
  const uid = useId()
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [turnstileReset, setTurnstileReset] = useState(0)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: f.get('email'),
        password: f.get('password'),
        turnstileToken: String(f.get('cf-turnstile-response') || ''),
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setError(data?.errors?.[0]?.message || 'Login failed.')
      setTurnstileReset((k) => k + 1)
      return
    }
    const rawNext =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('next') : null

    let defaultRedirect = '/'

    const isAgent =
      data?.user?.role === 'team-agent' ||
      data?.user?.role === 'super-agent' ||
      (Array.isArray(data?.user?.roles) &&
        (data.user.roles.includes('team-agent') ||
          data.user.roles.includes('super-agent') ||
          data.user.roles.includes('individual-agent')))

    if (data?.user?.role === 'admin') {
      defaultRedirect = '/Kaskazini'
    } else if (isAgent) {
      defaultRedirect = '/agent'
    } else if (['editor', 'author', 'reader'].includes(data?.user?.role)) {
      defaultRedirect = '/admin-dashboard'
    }
    const safeNext = sanitizeRedirectPath(rawNext, defaultRedirect)
    router.push(safeNext)
    router.refresh()
  }

  const showResetHelp =
    error.toLowerCase().includes('incorrect') || error.toLowerCase().includes('locked')

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-email`} className={labelCls}>
          Email address
        </label>
        <input
          id={`${uid}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={inputCls}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <label
            htmlFor={`${uid}-password`}
            className="font-mono text-[11px] font-bold uppercase tracking-widest text-white/65"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="font-mono text-[11px] uppercase tracking-widest text-white/65 underline decoration-dotted underline-offset-4 transition-colors hover:text-[#83c68e]"
          >
            Forgot password?
          </Link>
        </div>
        <PasswordField
          id={`${uid}-password`}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
        />
      </div>

      <Turnstile resetKey={turnstileReset} />

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={busy ? 'Signing in, please wait' : undefined}
        className={btnCls}
      >
        <span className={busy ? 'invisible' : ''}>Log in</span>
        {busy && (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          </span>
        )}
      </button>

      {error && (
        <div
          role="alert"
          className="border border-dotted border-red-400/50 bg-red-950/30 px-3.5 py-2.5 font-mono text-xs text-red-200"
        >
          <p>
            <span className="font-bold uppercase tracking-wider text-red-300">Error: </span>
            {error}
          </p>
          {showResetHelp && (
            <p className="mt-2 border-t border-dotted border-red-400/30 pt-2">
              <Link
                href="/forgot-password"
                className="font-bold uppercase tracking-wider text-[#83c68e] underline decoration-dotted underline-offset-4 hover:text-white"
              >
                Reset your password or unlock access
              </Link>
            </p>
          )}
        </div>
      )}
    </form>
  )
}

export function ForgotPasswordForm() {
  const uid = useId()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sentMessage, setSentMessage] = useState('')
  const [turnstileReset, setTurnstileReset] = useState(0)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    const submittedEmail = String(f.get('email') || '').trim()

    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: submittedEmail,
        turnstileToken: String(f.get('cf-turnstile-response') || ''),
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setError(data?.errors?.[0]?.message || 'Could not process your request. Please try again.')
      setTurnstileReset((k) => k + 1)
      return
    }
    setEmail(submittedEmail)
    setSentMessage(
      data?.message ||
        "If an account exists for that email address, we've sent password reset instructions.",
    )
  }

  if (sentMessage) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="border border-dotted border-[#83c68e]/50 bg-[#83c68e]/10 p-4 font-mono text-xs leading-relaxed text-[#83c68e]"
        >
          <p className="font-bold uppercase tracking-wider text-white">Check your inbox</p>
          <p className="mt-2">{sentMessage}</p>
          {email && <p className="mt-2 text-white/70">Address entered: {email}</p>}
        </div>
        <button
          type="button"
          onClick={() => {
            setSentMessage('')
            setTurnstileReset((k) => k + 1)
          }}
          className="btn-ghost flex min-h-[44px] w-full items-center justify-center px-4 py-3 text-center transition-colors"
        >
          Try another email
        </button>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-email`} className={labelCls}>
          Email address
        </label>
        <input
          id={`${uid}-email`}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className={inputCls}
        />
      </div>

      <Turnstile resetKey={turnstileReset} />

      <p className="font-mono text-[11px] leading-relaxed text-white/50">
        Resetting your password also clears any temporary 15-minute login lockout.
      </p>

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={busy ? 'Sending reset link, please wait' : undefined}
        className={btnCls}
      >
        <span className={busy ? 'invisible' : ''}>Send reset link</span>
        {busy && (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          </span>
        )}
      </button>

      {error && (
        <p
          role="alert"
          className="border border-dotted border-red-400/50 bg-red-950/30 px-3.5 py-2.5 font-mono text-xs text-red-200"
        >
          <span className="font-bold uppercase tracking-wider text-red-300">Error: </span>
          {error}
        </p>
      )}
    </form>
  )
}

export function ResetPasswordForm({ initialToken }: { initialToken: string }) {
  const uid = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [doneMessage, setDoneMessage] = useState('')

  const tokenValid = isValidResetToken(initialToken)

  if (!tokenValid) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="border border-dotted border-red-400/50 bg-red-950/30 p-4 font-mono text-xs leading-relaxed text-red-200"
        >
          <p className="font-bold uppercase tracking-wider text-red-300">
            Error: Reset link missing or invalid
          </p>
          <p className="mt-2">
            Open the password reset link directly from your email, or request a fresh reset link.
          </p>
        </div>
        <Link
          href="/forgot-password"
          className="btn-cta flex min-h-[44px] w-full items-center justify-center px-4 py-3 text-center"
        >
          Request a new reset link
        </Link>
      </div>
    )
  }

  if (doneMessage) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="border border-dotted border-[#83c68e]/50 bg-[#83c68e]/10 p-4 font-mono text-xs leading-relaxed text-[#83c68e]"
        >
          <p className="font-bold uppercase tracking-wider text-white">Password updated</p>
          <p className="mt-2">{doneMessage}</p>
        </div>
        <Link
          href="/login"
          className="btn-cta flex min-h-[44px] w-full items-center justify-center px-4 py-3 text-center"
        >
          Log in with new password
        </Link>
      </div>
    )
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')

    const f = new FormData(e.currentTarget)
    const password = String(f.get('password') || '')
    const confirmPassword = String(f.get('confirmPassword') || '')

    const validationError = validateClientPasswordReset(password, confirmPassword)
    if (validationError) {
      setError(validationError)
      return
    }

    setBusy(true)
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: initialToken.trim(),
        password,
        confirmPassword,
      }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)

    if (!res.ok) {
      setError(
        data?.errors?.[0]?.message ||
          'This reset link is invalid or has expired. Please request a new one.',
      )
      return
    }
    setDoneMessage(data?.message || 'Your password has been updated. You can now log in.')
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor={`${uid}-password`} className={labelCls}>
          New password
        </label>
        <PasswordField
          id={`${uid}-password`}
          name="password"
          minLength={8}
          autoComplete="new-password"
          placeholder="8+ characters"
        />
      </div>

      <div>
        <label htmlFor={`${uid}-confirm-password`} className={labelCls}>
          Confirm new password
        </label>
        <PasswordField
          id={`${uid}-confirm-password`}
          name="confirmPassword"
          minLength={8}
          autoComplete="new-password"
          placeholder="Re-enter new password"
        />
      </div>

      <button
        type="submit"
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={busy ? 'Updating password, please wait' : undefined}
        className={btnCls}
      >
        <span className={busy ? 'invisible' : ''}>Update password</span>
        {busy && (
          <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
          </span>
        )}
      </button>

      {error && (
        <div
          role="alert"
          className="border border-dotted border-red-400/50 bg-red-950/30 px-3.5 py-2.5 font-mono text-xs text-red-200"
        >
          <p>
            <span className="font-bold uppercase tracking-wider text-red-300">Error: </span>
            {error}
          </p>
          {error.toLowerCase().includes('expired') && (
            <p className="mt-2 border-t border-dotted border-red-400/30 pt-2">
              <Link
                href="/forgot-password"
                className="font-bold uppercase tracking-wider text-[#83c68e] underline decoration-dotted underline-offset-4 hover:text-white"
              >
                Request a new reset link
              </Link>
            </p>
          )}
        </div>
      )}
    </form>
  )
}

