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
  canViewMinors = false,
  invitedEmailHint = null,
  invalidReason,
}: {
  token: string
  loggedIn: boolean
  roleLabel: string
  teamLabel: string | null
  compLabel: string | null
  canViewMinors?: boolean
  invitedEmailHint?: string | null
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
    router.push('/agent')
    router.refresh()
  }

  if (invalidReason) {
    return (
      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-6 text-white">
        <p className="font-mono text-xs uppercase tracking-widest text-red-400">Invite unavailable</p>
        <p className="mt-2 text-base text-white/80">{invalidReason}</p>
        <Link
          href="/agent"
          className="mt-5 inline-block font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
        >
          Go to Agent Hub
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-6 text-white">
      <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">Invitation</p>
      <h2 className="headline mt-1 text-3xl text-white">Join as {roleLabel}</h2>
      {teamLabel && (
        <p className="mt-3 text-sm text-white/60">
          Team: <strong className="text-white">{teamLabel}</strong>
        </p>
      )}
      {compLabel && (
        <p className="mt-1 text-sm text-white/60">
          Competition: <strong className="text-white">{compLabel}</strong>
        </p>
      )}
      {canViewMinors && (
        <p className="mt-3 rounded-sm border border-[#83c68e]/35 bg-[#83c68e]/10 p-3 text-xs text-[#c7e9cd]">
          Includes internal-only authorization for protected under-18 records.
          {invitedEmailHint ? ` Sign up or log in with ${invitedEmailHint} to activate access.` : ''}
        </p>
      )}

      {!loggedIn ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(`/agent/invite/${token}`)}`}
            className="rounded-sm bg-[#83c68e] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-opacity hover:opacity-90"
          >
            Log in to accept
          </Link>
          <Link
            href={`/signup?next=${encodeURIComponent(`/agent/invite/${token}`)}`}
            className="rounded-sm border border-white/25 px-4 py-3 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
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
            className="rounded-sm bg-[#83c68e] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Joining...' : 'Accept invite & open collector'}
          </button>
          {err && (
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-red-400">{err}</p>
          )}
        </div>
      )}
    </div>
  )
}