/**
 * error.tsx (client component)
 * Route-level fallback shown when a page throws during rendering.
 * Reports a sanitized crash payload to POST /api/logs/client-error without clearing local data.
 */
'use client'
import { useEffect } from 'react'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    const route = typeof window !== 'undefined' ? window.location.pathname : '/'
    void fetch('/api/logs/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        layer: 'client-crash',
        severity: 'error',
        route,
        workspace: 'route-error-boundary',
        message: error?.message || 'Unhandled route error',
        context: error?.digest ? { digest: error.digest } : {},
      }),
      keepalive: true,
    }).catch(() => {
      // Ignore reporting failures on fallback screen
    })
  }, [error])

  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="kicker">Something went wrong</p>
      <h1 className="headline mb-4 text-5xl">We hit a snag</h1>
      <p className="mb-6 text-neutral-700">
        Your saved local data is safe. Please try again. If it keeps happening, come back in a few
        minutes.
      </p>
      <button onClick={reset} className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">
        Try again
      </button>
    </div>
  )
}
