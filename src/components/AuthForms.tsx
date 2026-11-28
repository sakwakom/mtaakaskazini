'use client'
import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { signUp } from '@/app/(frontend)/actions'
import { Turnstile } from './Turnstile'

const input = 'mb-4 w-full neu-input font-mono text-sm'
const btn = 'w-full neu-btn-green font-bold uppercase tracking-wider text-sm py-4 mt-2 rounded-lg'

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, {})
  if (state.ok) return <p className="text-lg">{state.message}</p>
  return (
    <form action={action} className="neu-card space-y-1">
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input name="name" required placeholder="Your name" className={input} />
      <input name="email" type="email" required placeholder="Email" className={input} />
      <input
        name="password"
        type="password"
        required
        minLength={8}
        placeholder="Password (8+ characters)"
        className={input}
      />
      <Turnstile resetKey={state} />
      <p className="kicker mb-3 text-neutral-500">
        By signing up you will also receive our weekly newsletter. You can unsubscribe at any time.
      </p>
      <button disabled={pending} className={btn}>
        {pending ? 'Creating...' : 'Create account'}
      </button>
      {state.message && <p className="kicker mt-3 text-red-700">{state.message}</p>}
    </form>
  )
}

export function LoginForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const f = new FormData(e.currentTarget)
    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: f.get('email'), password: f.get('password') }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setError(data?.errors?.[0]?.message || 'Login failed.')
      return
    }
    const rawNext = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('next') : null

    // Determine default redirect based on role
    let defaultRedirect = '/'
    
    // Check for agent roles (team-agent or super-agent)
    const isAgent = 
      data?.user?.role === 'team-agent' || 
      data?.user?.role === 'super-agent' || 
      (Array.isArray(data?.user?.roles) && (data.user.roles.includes('team-agent') || data.user.roles.includes('super-agent') || data.user.roles.includes('individual-agent')))

    if (data?.user?.role === 'admin') {
      defaultRedirect = '/admin'
    } else if (isAgent) {
      defaultRedirect = '/agent'
    } else if (['editor', 'author', 'reader'].includes(data?.user?.role)) {
      defaultRedirect = '/admin-dashboard'
    }
    const safeNext = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : defaultRedirect
    router.push(safeNext)
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="neu-card space-y-1">
      <input name="email" type="email" required placeholder="Email" className={input} />
      <input name="password" type="password" required placeholder="Password" className={input} />
      <button disabled={busy} className={btn}>
        {busy ? 'Signing in...' : 'Log in'}
      </button>
      {error && <p className="kicker mt-3 text-red-700">{error}</p>}
    </form>
  )
}
