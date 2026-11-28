'use client'

import { useMemo, useState } from 'react'
import {
  formatRaiseAmount,
  instrumentOf,
  parseAmount,
  roundOf,
  usd,
  type RaiseRow,
} from '@/lib/raises'
import { ChartPopup } from '@/components/ChartPopup'
import { RaiseDetails } from '@/components/RaiseDetails'

const fieldClass =
  'min-h-11 rounded-[8px] border border-[#83c68e]/40 bg-[#132218] px-3 py-2 text-sm text-[#eef4ef] placeholder:text-[#9eb0a4] focus-visible:outline-2 focus-visible:outline-[#83c68e]'

export function RaiseExplorer({
  rows,
  niches: _niches,
}: {
  rows: RaiseRow[]
  niches?: { slug?: string; title: string }[]
}) {
  const [query, setQuery] = useState('')
  const [minRaw, setMinRaw] = useState('')
  const [maxRaw, setMaxRaw] = useState('')
  const [selectedNiches, setSelectedNiches] = useState<string[]>([])
  const [selectedRounds, setSelectedRounds] = useState<string[]>([])
  const [selectedCountries, setSelectedCountries] = useState<string[]>([])
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'startup'>('date')
  const [popupOpen, setPopupOpen] = useState(false)
  const [pickedRow, setPickedRow] = useState<RaiseRow | null>(null)

  const niches = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of rows) counts.set(r.niche, (counts.get(r.niche) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [rows])

  const rounds = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of rows) counts.set(r.round, (counts.get(r.round) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [rows])

  const countries = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of rows) {
      if (!r.country) continue
      counts.set(r.country, (counts.get(r.country) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [rows])

  const minVal = minRaw.trim() ? parseAmount(minRaw) : null
  const maxVal = maxRaw.trim() ? parseAmount(maxRaw) : null

  const hasActiveFilter =
    query.trim().length > 0 ||
    minRaw.trim().length > 0 ||
    maxRaw.trim().length > 0 ||
    selectedNiches.length > 0 ||
    selectedRounds.length > 0 ||
    selectedCountries.length > 0

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = rows.filter((r) => {
      if (q) {
        const hay = [
          r.startup,
          r.niche,
          r.country ?? '',
          r.round,
          r.instrument,
          ...r.investors.map((i) => i.name),
        ]
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      const amt = r.hideAmount ? 0 : Number(r.amount) || 0
      if (minVal !== null && !Number.isNaN(minVal) && amt < minVal) return false
      if (maxVal !== null && !Number.isNaN(maxVal) && amt > maxVal) return false

      const checks: boolean[] = []
      if (selectedNiches.length) checks.push(selectedNiches.includes(r.niche))
      if (selectedRounds.length) checks.push(selectedRounds.includes(r.round))
      if (selectedCountries.length)
        checks.push(Boolean(r.country && selectedCountries.includes(r.country)))

      if (!checks.length) return true
      return mode === 'all' ? checks.every(Boolean) : checks.some(Boolean)
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'amount') {
        const av = a.hideAmount ? 0 : Number(a.amount) || 0
        const bv = b.hideAmount ? 0 : Number(b.amount) || 0
        return bv - av
      }
      if (sortBy === 'startup') return a.startup.localeCompare(b.startup)
      return b.t - a.t
    })
  }, [rows, query, minVal, maxVal, selectedNiches, selectedRounds, selectedCountries, mode, sortBy])

  const toggleItem = (list: string[], val: string, setter: (v: string[]) => void) => {
    const next = list.includes(val) ? list.filter((x) => x !== val) : [...list, val]
    setter(next)
    setPickedRow(null)
    setPopupOpen(true)
  }

  const clearFilters = () => {
    setQuery('')
    setMinRaw('')
    setMaxRaw('')
    setSelectedNiches([])
    setSelectedRounds([])
    setSelectedCountries([])
    setMode('all')
    setPickedRow(null)
    setPopupOpen(false)
  }

  return (
    <div className="space-y-4">
      <div className="rounded-[12px] border border-[#83c68e]/30 bg-[#132218]/70 p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPickedRow(null)
              setPopupOpen(true)
            }}
            placeholder="Search startup, sector, investor or country"
            aria-label="Search startup, sector, investor or country"
            className={`${fieldClass} min-w-[240px] flex-1`}
          />
          <label className="flex items-center gap-2 font-mono text-xs text-[#eef4ef]">
            <span>Amount (USD)</span>
            <input
              type="text"
              inputMode="numeric"
              value={minRaw}
              onChange={(e) => {
                setMinRaw(e.target.value)
                setPickedRow(null)
                setPopupOpen(true)
              }}
              placeholder="min"
              aria-label="Minimum amount in USD"
              className={`${fieldClass} w-28 tabular-nums`}
            />
            <input
              type="text"
              inputMode="numeric"
              value={maxRaw}
              onChange={(e) => {
                setMaxRaw(e.target.value)
                setPickedRow(null)
                setPopupOpen(true)
              }}
              placeholder="max"
              aria-label="Maximum amount in USD"
              className={`${fieldClass} w-28 tabular-nums`}
            />
          </label>
          <button
            type="button"
            onClick={() => setMode('all')}
            aria-pressed={mode === 'all'}
            className={`inline-flex min-h-11 items-center rounded-[4px] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
              mode === 'all'
                ? 'bg-[#83c68e] text-[#0b140e]'
                : 'border border-[#83c68e]/35 bg-[#132218] text-[#eef4ef]'
            }`}
          >
            Match all
          </button>
          <button
            type="button"
            onClick={() => setMode('any')}
            aria-pressed={mode === 'any'}
            className={`inline-flex min-h-11 items-center rounded-[4px] px-3 py-2 font-mono text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
              mode === 'any'
                ? 'bg-[#83c68e] text-[#0b140e]'
                : 'border border-[#83c68e]/35 bg-[#132218] text-[#eef4ef]'
            }`}
          >
            Match any
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex min-h-11 items-center rounded-[4px] border border-transparent px-3 py-2 font-mono text-xs uppercase tracking-wider text-[#c5d3c9] hover:border-[#83c68e]/40 hover:text-[#eef4ef] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Reset filters
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#9eb0a4]">Sector</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {niches.map(([niche, count]) => {
                const active = selectedNiches.includes(niche)
                return (
                  <button
                    key={niche}
                    type="button"
                    onClick={() => toggleItem(selectedNiches, niche, setSelectedNiches)}
                    aria-pressed={active}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                      active
                        ? 'border-[#83c68e] bg-[#83c68e]/20 text-[#eef4ef]'
                        : 'border-[#83c68e]/25 bg-[#132218] text-[#d5e0d8] hover:border-[#83c68e]/60'
                    }`}
                  >
                    <span>{niche}</span>
                    <span className="font-mono text-[11px] text-[#83c68e]">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#9eb0a4]">Round</p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {rounds.map(([val, count]) => {
                const active = selectedRounds.includes(val)
                const meta = roundOf(val)
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => toggleItem(selectedRounds, val, setSelectedRounds)}
                    aria-pressed={active}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                      active
                        ? 'border-[#83c68e] bg-[#83c68e]/20 text-[#eef4ef]'
                        : 'border-[#83c68e]/25 bg-[#132218] text-[#d5e0d8] hover:border-[#83c68e]/60'
                    }`}
                  >
                    <span>{meta.label}</span>
                    <span className="font-mono text-[11px] text-[#83c68e]">{count}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {countries.length > 0 && (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9eb0a4]">
                Country
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {countries.map(([country, count]) => {
                  const active = selectedCountries.includes(country)
                  return (
                    <button
                      key={country}
                      type="button"
                      onClick={() => toggleItem(selectedCountries, country, setSelectedCountries)}
                      aria-pressed={active}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                        active
                          ? 'border-[#83c68e] bg-[#83c68e]/20 text-[#eef4ef]'
                          : 'border-[#83c68e]/25 bg-[#132218] text-[#d5e0d8] hover:border-[#83c68e]/60'
                      }`}
                    >
                      <span>{country}</span>
                      <span className="font-mono text-[11px] text-[#83c68e]">{count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <p className="font-mono text-xs text-[#9eb0a4]">
            {filtered.length} of {rows.length} matching raise{filtered.length === 1 ? '' : 's'}
            {hasActiveFilter ? ' (filtered)' : ''}.
          </p>
          <button
            type="button"
            onClick={() => {
              setPickedRow(null)
              setPopupOpen(true)
            }}
            className="inline-flex min-h-11 items-center rounded-[4px] bg-[#83c68e] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0b140e] focus-visible:outline-2 focus-visible:outline-[#eef4ef]"
          >
            View {filtered.length} raise{filtered.length === 1 ? '' : 's'} in popup
          </button>
        </div>
      </div>

      {popupOpen && (
        <ChartPopup
          title={
            pickedRow
              ? `${pickedRow.startup} · ${pickedRow.hideAmount ? 'Amount undisclosed' : usd(pickedRow.amount)}`
              : `Matching raises (${filtered.length} of ${rows.length})`
          }
          onCloseAction={() => {
            setPickedRow(null)
            setPopupOpen(false)
          }}
        >
          {pickedRow ? (
            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setPickedRow(null)}
                className="inline-flex min-h-11 items-center rounded-[4px] border border-[#83c68e]/40 px-3 py-1.5 font-mono text-xs uppercase text-[#83c68e] hover:bg-[#83c68e]/10 focus-visible:outline-2 focus-visible:outline-[#83c68e]"
              >
                Back to {filtered.length} matching raise{filtered.length === 1 ? '' : 's'}
              </button>
              <RaiseDetails row={pickedRow} />
            </div>
          ) : filtered.length === 0 ? (
            <p className="py-4 text-sm text-[#c5d3c9]">
              No raises match the current filters. Reset filters or broaden your search.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-[8px] border border-[#83c68e]/25 bg-[#132218]/60">
              <table className="w-full border-collapse text-left text-sm text-[#eef4ef]">
                <thead>
                  <tr className="border-b border-[#83c68e]/25 font-mono text-xs uppercase text-[#9eb0a4]">
                    <th className="p-3">
                      <button
                        type="button"
                        onClick={() => setSortBy('startup')}
                        className="min-h-11 font-mono text-xs uppercase text-[#eef4ef] hover:text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
                      >
                        Startup
                      </button>
                    </th>
                    <th className="p-3">Sector</th>
                    <th className="p-3">Round</th>
                    <th className="p-3">Instrument</th>
                    <th className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSortBy('amount')}
                        className="min-h-11 font-mono text-xs uppercase text-[#eef4ef] hover:text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
                      >
                        Amount
                      </button>
                    </th>
                    <th className="p-3">
                      <button
                        type="button"
                        onClick={() => setSortBy('date')}
                        className="min-h-11 font-mono text-xs uppercase text-[#eef4ef] hover:text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
                      >
                        Date
                      </button>
                    </th>
                    <th className="p-3">Country</th>
                    <th className="p-3">Investors</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => setPickedRow(r)}
                      className="cursor-pointer border-b border-white/10 transition-colors hover:bg-[#83c68e]/10 last:border-b-0"
                    >
                      <td className="p-3 font-semibold text-[#eef4ef]">{r.startup}</td>
                      <td className="p-3 text-[#d5e0d8]">{r.niche}</td>
                      <td className="p-3 text-[#d5e0d8]">{roundOf(r.round).label}</td>
                      <td className="p-3 text-[#d5e0d8]">{instrumentOf(r.instrument).label}</td>
                      <td className="p-3 text-right font-mono tabular-nums">
                        {r.hideAmount ? (
                          <span className="rounded-[4px] border border-amber-400/70 px-2 py-0.5 text-xs text-amber-300">
                            Amount undisclosed
                          </span>
                        ) : (
                          formatRaiseAmount(r.amount, false)
                        )}
                      </td>
                      <td className="p-3 font-mono text-xs text-[#d5e0d8]">
                        {new Date(r.t).toISOString().slice(0, 10)}
                      </td>
                      <td className="p-3 text-[#d5e0d8]">{r.country || '-'}</td>
                      <td className="p-3 text-[#d5e0d8]">
                        {r.investors.length ? r.investors.map((i) => i.name).join(', ') : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ChartPopup>
      )}
    </div>
  )
}
