
'use client'
import { useActionState } from 'react'
import { subscribe } from '@/app/(frontend)/actions'
import { Turnstile } from './Turnstile'

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, {})
  return (
    <form action={action} className="max-w-md">
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="flex gap-2">
        <input
          type="email"
          name="email"
          required
          placeholder="you@example.com"
          className="w-full border border-ink px-3 py-2"
        />
        <select name="frequency" className="border border-ink px-2" defaultValue="weekly">
          <option value="weekly">Weekly</option>
          <option value="daily">Daily</option>
        </select>
      </div>
      <Turnstile resetKey={state} />
      <button disabled={pending} className="kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50">
        {pending ? 'Joining...' : 'Subscribe'}
      </button>
      {state.message && <p className="kicker mt-2">{state.message}</p>}
    </form>
  )
}