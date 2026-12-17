
'use client'
import { useActionState } from 'react'
import { subscribe } from '@/app/(frontend)/actions'
import { Turnstile } from './Turnstile'

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, {})
  return (
    <form action={action} className="w-full max-w-md">
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          className="min-w-0 flex-1 border border-ink px-3 py-2"
        />
        <select name="frequency" className="w-full sm:w-auto shrink-0 border border-ink px-2" defaultValue="weekly">
          <option value="weekly">Weekly</option>
          <option value="daily">Daily</option>
        </select>
      </div>
      <Turnstile resetKey={state} />
      <button disabled={pending} className="btn-cta mt-2 w-full justify-center sm:w-auto disabled:opacity-50">
        {pending ? 'Joining...' : 'Subscribe'}
      </button>
      {state.message && <p className="kicker mt-2">{state.message}</p>}
    </form>
  )
}