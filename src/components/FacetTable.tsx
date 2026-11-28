'use client'

import { useMemo, useState } from 'react'
import { ChartPopup } from '@/components/ChartPopup'

export type FRow = {
  id: number | string
  cells: Record<string, string>
  facets: Record<string, string>
  text: string
  num: Record<string, number>
}

type Column = {
  key: string
  label: string
  right?: boolean
}

type FacetDef = {
  key: string
  label: string
}

type RangeDef = {
  key: string
  label: string
}

const COLORS = [
  '#83c68e',
  '#38bdf8',
  '#fbbf24',
  '#f87171',
  '#c084fc',
  '#2dd4bf',
  '#fb923c',
  '#a3e635',
]

const inputCls =
  'min-h-11 rounded-[8px] border border-[#83c68e]/40 bg-[#132218] px-3 py-2 text-sm text-[#eef4ef] placeholder:text-[#9eb0a4] focus-visible:outline-2 focus-visible:outline-[#83c68e]'

export function FacetTable({
  rows,
  searchHint = 'Search',
  columns,
  facets,
  ranges = [],
  openInPopup = false,
}: {
  rows: FRow[]
  searchHint?: string
  columns: Column[]
  facets: FacetDef[]
  ranges?: RangeDef[]
  openInPopup?: boolean
}) {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'all' | 'any'>('all')
  const [pickedFacets, setPickedFacets] = useState<Record<string, string[]>>({})
  const [rangeBounds, setRangeBounds] = useState<Record<string, { min: string; max: string }>>({})
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [popupOpen, setPopupOpen] = useState(false)

  const facetOptions = useMemo(() => {
    const out: Record<string, { value: string; count: number; color: string }[]> = {}
    for (const f of facets) {
      const counts = new Map<string, number>()
      for (const r of rows) {
        const val = r.facets[f.key]
        if (val) counts.set(val, (counts.get(val) ?? 0) + 1)
      }
      out[f.key] = [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .map(([value, count], idx) => ({
          value,
          count,
          color: COLORS[idx % COLORS.length],
        }))
    }
    return out
  }, [rows, facets])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = rows.filter((r) => {
      if (q && !r.text.includes(q)) return false

      for (const rg of ranges) {
        const b = rangeBounds[rg.key]
        const val = r.num[rg.key] ?? 0
        if (b?.min?.trim()) {
          const minNum = Number(b.min.replace(/,/g, ''))
          if (!Number.isNaN(minNum) && val < minNum) return false
        }
        if (b?.max?.trim()) {
          const maxNum = Number(b.max.replace(/,/g, ''))
          if (!Number.isNaN(maxNum) && val > maxNum) return false
        }
      }

      const activeGroups = facets
        .map((f) => ({ key: f.key, vals: pickedFacets[f.key] ?? [] }))
        .filter((g) => g.vals.length > 0)

      if (!activeGroups.length) return true
      if (mode === 'all') {
        return activeGroups.every((g) => g.vals.includes(r.facets[g.key] ?? ''))
      }
      return activeGroups.some((g) => g.vals.includes(r.facets[g.key] ?? ''))
    })

    if (!sortKey) return list

    return [...list].sort((a, b) => {
      const avNum = a.num[sortKey]
      const bvNum = b.num[sortKey]
      if (typeof avNum === 'number' && typeof bvNum === 'number') {
        return sortDir === 'asc' ? avNum - bvNum : bvNum - avNum
      }
      const av = a.cells[sortKey] ?? ''
      const bv = b.cells[sortKey] ?? ''
      return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
    })
  }, [rows, query, ranges, rangeBounds, facets, pickedFacets, mode, sortKey, sortDir])

  const toggleFacet = (key: string, val: string) => {
    setPickedFacets((prev) => {
      const cur = prev[key] ?? []
      const next = cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val]
      return { ...prev, [key]: next }
    })
    if (openInPopup) setPopupOpen(true)
  }

  const setRangeVal = (key: string, side: 'min' | 'max', val: string) => {
    setRangeBounds((prev) => ({
      ...prev,
      [key]: { min: prev[key]?.min ?? '', max: prev[key]?.max ?? '', [side]: val },
    }))
    if (openInPopup) setPopupOpen(true)
  }

  const resetAll = () => {
    setQuery('')
    setPickedFacets({})
    setRangeBounds({})
    setMode('all')
    setSortKey(null)
    if (openInPopup) setPopupOpen(false)
  }

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  const summaryParts: string[] = []
  for (const f of facets) {
    const vals = pickedFacets[f.key] ?? []
    if (vals.length) summaryParts.push(`${f.label} is ${vals.join(' or ')}`)
  }
  if (query.trim()) summaryParts.push(`search contains "${query.trim()}"`)

  const resultsTable = (
    <div className="overflow-x-auto rounded-[8px] border border-[#83c68e]/25 bg-[#132218]/60">
      <table className="w-full border-collapse text-left text-sm text-[#eef4ef]">
        <thead>
          <tr className="border-b border-[#83c68e]/25 font-mono text-xs uppercase text-[#9eb0a4]">
            {columns.map((col) => (
              <th key={col.key} className={`p-3 ${col.right ? 'text-right' : ''}`}>
                <button
                  type="button"
                  onClick={() => handleSort(col.key)}
                  className="inline-flex min-h-11 items-center font-mono text-xs uppercase text-[#eef4ef] hover:text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
                >
                  {col.label}
                  {sortKey === col.key ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="p-4 text-sm text-[#c5d3c9]">
                No matching rows.
              </td>
            </tr>
          ) : (
            filtered.map((r) => (
              <tr
                key={r.id}
                className="border-b border-white/10 transition-colors hover:bg-[#83c68e]/10 last:border-b-0"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`p-3 ${col.right ? 'text-right font-mono tabular-nums' : 'text-[#d5e0d8]'}`}
                  >
                    {r.cells[col.key] ?? '-'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="rounded-[12px] border border-[#83c68e]/30 bg-[#132218]/70 p-4 shadow-card">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (openInPopup) setPopupOpen(true)
            }}
            placeholder={searchHint}
            aria-label={searchHint}
            className={`${inputCls} min-w-[220px] flex-1`}
          />

          {ranges.map((rg) => (
            <label
              key={rg.key}
              className="flex items-center gap-2 font-mono text-xs text-[#eef4ef]"
            >
              <span>{rg.label}</span>
              <input
                type="text"
                inputMode="numeric"
                value={rangeBounds[rg.key]?.min ?? ''}
                onChange={(e) => setRangeVal(rg.key, 'min', e.target.value)}
                placeholder="min"
                aria-label={`${rg.label} minimum`}
                className={`${inputCls} w-24 tabular-nums`}
              />
              <input
                type="text"
                inputMode="numeric"
                value={rangeBounds[rg.key]?.max ?? ''}
                onChange={(e) => setRangeVal(rg.key, 'max', e.target.value)}
                placeholder="max"
                aria-label={`${rg.label} maximum`}
                className={`${inputCls} w-24 tabular-nums`}
              />
            </label>
          ))}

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
            onClick={resetAll}
            className="inline-flex min-h-11 items-center rounded-[4px] border border-transparent px-3 py-2 font-mono text-xs uppercase tracking-wider text-[#c5d3c9] hover:border-[#83c68e]/40 hover:text-[#eef4ef] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Reset filters
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {facets.map((f) => (
            <div key={f.key}>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9eb0a4]">
                {f.label}
              </p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {(facetOptions[f.key] ?? []).map((opt) => {
                  const active = (pickedFacets[f.key] ?? []).includes(opt.value)
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => toggleFacet(f.key, opt.value)}
                      aria-pressed={active}
                      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                        active
                          ? 'border-[#83c68e] bg-[#83c68e]/20 text-[#eef4ef]'
                          : 'border-[#83c68e]/25 bg-[#132218] text-[#d5e0d8] hover:border-[#83c68e]/60'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span>{opt.value}</span>
                      <span className="font-mono text-[11px] text-[#83c68e]">{opt.count}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <p className="font-mono text-xs text-[#9eb0a4]">
            {filtered.length} of {rows.length} shown
            {summaryParts.length
              ? ` where ${summaryParts.join(mode === 'all' ? ' and ' : ' or ')}`
              : ''}
            .
          </p>
          {openInPopup && (
            <button
              type="button"
              onClick={() => setPopupOpen(true)}
              className="inline-flex min-h-11 items-center rounded-[4px] bg-[#83c68e] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#0b140e] focus-visible:outline-2 focus-visible:outline-[#eef4ef]"
            >
              Open {filtered.length} result{filtered.length === 1 ? '' : 's'} in popup
            </button>
          )}
        </div>
      </div>

      {openInPopup
        ? popupOpen && (
            <ChartPopup
              title={`Explorer results (${filtered.length} of ${rows.length})`}
              onCloseAction={() => setPopupOpen(false)}
            >
              {resultsTable}
            </ChartPopup>
          )
        : resultsTable}
    </div>
  )
}
