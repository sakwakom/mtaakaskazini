'use client'

import { useEffect, useState } from 'react'
import { useDocumentInfo, useField } from '@payloadcms/ui'
import { formatRaiseAmount, instrumentOf, roundOf } from '../../lib/raises'

type RaiseDoc = {
  id: number | string
  startup: string
  date: string
  amount: number
  hideAmount?: boolean | null
  instrument?: string | null
  round: string
  sourceLabel?: string | null
}

function formatAnnounced(iso?: string) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function StartupRaisesTab() {
  const { id } = useDocumentInfo()
  const { value: startupName } = useField<string>({ path: 'name' })
  const name = String(startupName ?? '').trim()

  const [raises, setRaises] = useState<RaiseDoc[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      if (!name) {
        if (active) {
          setRaises([])
          setLoading(false)
          setError(null)
        }
        return
      }
      if (active) {
        setLoading(true)
        setError(null)
      }
      try {
        const params = new URLSearchParams({
          sort: '-date',
          limit: '100',
          depth: '0',
        })
        if (id !== undefined && id !== null) {
          params.set('where[or][0][startupProfile][equals]', String(id))
          params.set('where[or][1][startup][equals]', name)
        } else {
          params.set('where[startup][equals]', name)
        }

        const res = await fetch(`/api/startup-raises?${params.toString()}`)
        if (!res.ok) throw new Error(`Failed to load raises (${res.status})`)
        const data = await res.json()
        if (!active) return
        const docs: RaiseDoc[] = Array.isArray(data?.docs) ? data.docs : []
        const sorted = [...docs].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        )
        setRaises(sorted)
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load raises')
        }
      } finally {
        if (active) setLoading(false)
      }
    }, 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [id, name])

  const createHref = `/Kaskazini/collections/startup-raises/create?startup=${encodeURIComponent(name)}${
    id !== undefined && id !== null ? `&startupProfile=${encodeURIComponent(String(id))}` : ''
  }`

  return (
    <div className="space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">
            Funding raises ({raises.length}) · newest first
          </h3>
          <p className="text-xs opacity-75">
            {name
              ? `Showing raises matching "${name}".`
              : 'Enter a startup name on the Profile tab first to view or link raises.'}
          </p>
        </div>
        {name ? (
          <a
            href={createHref}
            className="inline-flex min-h-11 items-center rounded-[4px] border border-[#83c68e] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Add raise for {name}
          </a>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-11 cursor-not-allowed items-center rounded-[4px] border border-neutral-600 px-4 py-2 text-xs opacity-60"
          >
            Enter startup name first to add a raise
          </span>
        )}
      </div>

      {loading && <p className="text-xs opacity-75">Loading funding raises…</p>}
      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      {!loading && !error && raises.length === 0 && (
        <p className="rounded-[8px] border border-neutral-700 p-4 text-xs opacity-75">
          No funding raises recorded for this startup yet.
        </p>
      )}

      {raises.length > 0 && (
        <div className="overflow-x-auto rounded-[8px] border border-neutral-700">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-700">
                <th className="p-3 font-semibold">Announced</th>
                <th className="p-3 font-semibold">Round</th>
                <th className="p-3 font-semibold">Instrument</th>
                <th className="p-3 font-semibold">Amount</th>
                <th className="p-3 font-semibold">Source</th>
                <th className="p-3 font-semibold">Edit</th>
              </tr>
            </thead>
            <tbody>
              {raises.map((r) => {
                const inst = instrumentOf(r.instrument)
                const isUndisclosed = Boolean(r.hideAmount)
                return (
                  <tr key={r.id} className="border-b border-neutral-800 last:border-b-0">
                    <td className="p-3 whitespace-nowrap">{formatAnnounced(r.date)}</td>
                    <td className="p-3 whitespace-nowrap">{roundOf(r.round).label}</td>
                    <td className="p-3 whitespace-nowrap">{inst.label}</td>
                    <td className="p-3 whitespace-nowrap">
                      {isUndisclosed ? (
                        <span className="inline-flex rounded-[4px] border border-amber-400/60 px-2 py-0.5 font-mono text-[11px] text-amber-300">
                          Undisclosed
                        </span>
                      ) : (
                        formatRaiseAmount(Number(r.amount) || 0, false)
                      )}
                    </td>
                    <td className="p-3">{r.sourceLabel || '-'}</td>
                    <td className="p-3 whitespace-nowrap">
                      <a
                        href={`/Kaskazini/collections/startup-raises/${r.id}`}
                        className="inline-flex min-h-11 items-center underline focus-visible:outline-2 focus-visible:outline-[#83c68e]"
                      >
                        Open raise
                      </a>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
