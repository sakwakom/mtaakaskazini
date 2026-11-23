'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export function DualJoinClient({
  matchId,
  matchLabel,
  side,
  token,
}: {
  matchId: string
  matchLabel: string
  side: 'home' | 'away'
  token: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function joinMatch() {
    setBusy(true)
    setErr('')
    const res = await fetch(`/api/data-engine/matches/${matchId}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ token }),
    })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Could not join match.')
      return
    }
    router.replace(`/collect/${matchId}`)
    router.refresh()
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-6 text-white">
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          Dual-Agent Collector Link
        </p>
        <h1 className="headline mt-1 text-3xl text-white">{matchLabel}</h1>
        <p className="mt-2 text-sm text-white/60">
          You have been invited to join live collection as the{' '}
          <strong className="uppercase text-white">{side}</strong> team agent.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={joinMatch}
            disabled={busy}
            className="rounded-sm bg-[#83c68e] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Joining...' : `Join as ${side.toUpperCase()} Agent`}
          </button>
          <Link
            href="/collect"
            className="rounded-sm border border-white/25 px-4 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
          >
            Back to Hub
          </Link>
        </div>
        {err && (
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-red-400">{err}</p>
        )}
      </div>
    </div>
  )
}
