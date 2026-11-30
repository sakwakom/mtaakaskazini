'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiFetch } from '@/lib/dataEngine/apiClient'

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
    if (busy) return
    setErr('')
    const res = await apiFetch(
      `/api/data-engine/matches/${matchId}/join`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      },
      { onBusy: setBusy },
    )
    if (!res.ok) {
      setErr(res.error || 'Could not join match.')
      return
    }
    await router.replace(`/agent/${matchId}`)
    router.refresh()
  }

  return (
    <div className="collect-page mx-auto max-w-lg px-4 py-12">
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
            aria-busy={busy}
            disabled={busy}
            className="btn-cta min-w-[200px] rounded-sm px-5 py-3 font-mono text-xs font-semibold uppercase tracking-widest"
          >
            <span>{busy ? 'Joining...' : `Join as ${side.toUpperCase()} Agent`}</span>
          </button>
          <Link
            href="/agent"
            className="rounded-sm border border-white/25 px-4 py-3 font-mono text-xs uppercase tracking-widest text-white"
          >
            Back to Hub
          </Link>
        </div>
        {err && (
          <p role="alert" className="mt-3 font-mono text-xs uppercase tracking-widest text-red-400">{err}</p>
        )}
      </div>
    </div>
  )
}
