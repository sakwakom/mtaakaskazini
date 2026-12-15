'use client'
import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signUp } from '@/app/(frontend)/actions'
import { sanitizeRedirectPath } from '@/lib/safeRedirect'
import { Turnstile } from './Turnstile'

// Shared field class.
// Rule 1: mb-4 spacing preserved.
// Rule 5: explicit focus-visible ring. Requires removal of
//         `.neu-input { outline: none !important }` from styles.css
//         (P1 in the audit). Until then the ring is silently stripped.
const inputCls =
  'mb-4 w-full neu-input font-mono text-sm ' +
  'focus-visible:outline-2 focus-visible:outline-[var(--color-accent,#83c68e)] ' +
  'focus-visible:outline-offset-2'

// Shared button class.
// Rule 1: min-h-11 (44px), even if the label shrinks.
// Rule 3: single primary per page — safe here because only one form
//         of the pair is mounted at a time (/login XOR /signup).
// Rule 4: relative + inline-flex lets the spinner overlay the hidden
//         label; width is preserved because `invisible` keeps layout.
// Rule 5: focus-visible ring.
// Rule 6: disabled state carries a reason via aria-label + aria-busy;
//         the reason is set per-button below since it differs.
const btnCls =
  'relative inline-flex items-center justify-center w-full min-h-11 ' +
  'neu-btn-green font-bold uppercase tracking-wider text-sm py-4 mt-2 rounded-lg ' +
  'focus-visible:outline-2 focus-visible:outline-[var(--color-accent,#83c68e)] ' +
  'focus-visible:outline-offset-2 ' +
  'disabled:opacity-60 disabled:cursor-not-allowed'

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {})
  if (state.ok) return <p className="text-lg">{state.message}</p>

  return (
    <form action={action} className="neu-card space-y-1">
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input name="name" required placeholder="Your name" className={inputCls} />
      <input name="email" type="email" required placeholder="Email" className={inputCls} />
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="Password (8+ characters)"
        className={inputCls}
      />
      <Turnstile resetKey={state} />
      <p className="kicker mb-3 text-neutral-500">
        By signing up you will also receive our weekly newsletter. You can unsubscribe at any time.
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
            <span className="inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          </span>
        )}
      </button>

      {state.message && <p className="kicker mt-3 text-red-700">{state.message}</p>}
    </form>
  )
}

export function LoginForm() {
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

    // Determine default redirect based on role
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

  return (
    <form onSubmit={onSubmit} className="neu-card space-y-1">
      <input name="email" type="email" required placeholder="Email" className={inputCls} />
      <input name="password" type="password" required placeholder="Password" className={inputCls} />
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
            <span className="inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" />
          </span>
        )}
      </button>

      {error && <p className="kicker mt-3 text-red-700">{error}</p>}
    </form>
  )
}
