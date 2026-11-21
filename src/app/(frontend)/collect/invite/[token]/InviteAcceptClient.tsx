'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export function InviteAcceptClient({
  token,
  loggedIn,
  roleLabel,
  teamLabel,
  compLabel,
  invalidReason,
}: {
  token: string
  loggedIn: boolean
  roleLabel: string
  teamLabel: string | null
  compLabel: string | null
  invalidReason: string | null
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function accept() {
    setBusy(true)
    setErr('')
    const res = await fetch('/api/data-engine/invites/accept', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not accept invite.')
      return
    }
    router.push('/collect')
    router.refresh()
  }

  if (invalidReason) {
    return (
      <div className="rounded-sm border border-rule bg-paper p-6">
        <p className="kicker text-red-600">Invite unavailable</p>
        <p className="mt-2 text-base">{invalidReason}</p>
        <Link href="/collect" className="kicker mt-5 inline-block text-accent underline">
          Go to Collector Hub
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-sm border border-rule bg-paper p-6">
      <p className="kicker text-accent">Invitation</p>
      <h2 className="headline mt-1 text-3xl">Join as {roleLabel}</h2>
      {teamLabel && (
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
          Team: <strong className="text-text">{teamLabel}</strong>
        </p>
      )}
      {compLabel && (
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
          Competition: <strong className="text-text">{compLabel}</strong>
        </p>
      )}

      {!loggedIn ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(`/collect/invite/${token}`)}`}
            className="kicker rounded-sm bg-accent px-4 py-3 text-white transition-colors hover:opacity-90"
          >
            Log in to accept
          </Link>
          <Link
            href="/signup"
            className="kicker rounded-sm border border-rule px-4 py-3 transition-colors hover:border-accent hover:text-accent"
          >
            Create account
          </Link>
        </div>
      ) : (
        <div className="mt-6">
          <button
            type="button"
            onClick={accept}
            disabled={busy}
            className="kicker rounded-sm bg-accent px-5 py-3 text-white transition-colors hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Joining...' : 'Accept invite & open collector'}
          </button>
          {err && <p className="kicker mt-3 text-red-600">{err}</p>}
        </div>
      )}
    </div>
  )
}