/**
 * error.tsx (client component)
 * The page shown when something breaks while a page is loading, with a "Try again" button.
 */
'use client'

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-20 text-center">
      <p className="kicker">Something went wrong</p>
      <h1 className="headline mb-4 text-5xl">We hit a snag</h1>
      <p className="mb-6 text-neutral-700">
        Please try again. If it keeps happening, come back in a few minutes.
      </p>
      <button onClick={reset} className="kicker bg-ink px-6 py-3 text-white hover:bg-accent">
        Try again
      </button>
    </div>
  )
}
