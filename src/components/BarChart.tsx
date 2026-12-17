'use client'
/**
 * BarChart.tsx
 * Pacer Dark Theme. Bars animate via CSS keyframe, not JS state.
 */
import { useMemo, useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export type Bar = { label: string; value: number; note?: string; hot?: boolean }
type Sort = 'listed' | 'high' | 'name'
const SORTS: [Sort, string][] = [
  ['listed', 'Listed'],
  ['high', 'Highest first'],
  ['name', 'A to Z'],
]

export function BarChart({
  rows,
  unit = '',
  max = 10,
  scaleMax,
  name,
}: {
  rows: Bar[]
  unit?: string
  max?: number
  scaleMax?: number
  name: string
}) {
  const [sort, setSort] = useState<Sort>('listed')
  const [all, setAll] = useState(false)
  const [active, setActive] = useState<number | null>(null)

  const total = useMemo(() => rows.reduce((n, r) => n + r.value, 0), [rows])
  const byValue = useMemo(() => [...rows].sort((a, b) => b.value - a.value), [rows])
  const ordered = useMemo(
    () =>
      sort === 'high'
        ? byValue
        : sort === 'name'
          ? [...rows].sort((a, b) => a.label.localeCompare(b.label))
          : rows,
    [sort, rows, byValue],
  )
  const shown = all ? ordered : ordered.slice(0, max)
  const top = scaleMax ?? (unit === '%' ? 100 : Math.max(...rows.map((r) => r.value), 0))
  const rankOf = (v: number) => byValue.filter((r) => r.value > v).length + 1
  const pick = (s: Sort) => {
    setSort(s)
    setActive(null)
  }

  return (
    <div>
      {(rows.length > 3 || rows.length > max) && (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {rows.length > 3 &&
            SORTS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={sort === k}
                onClick={() => pick(k)}
                className={`border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  sort === k
                    ? 'border-[#83c68e] bg-[#83c68e] text-[#101a14]'
                    : 'border-dotted border-white/30 text-white/60 hover:border-white hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          {rows.length > max && (
            <button
              type="button"
              onClick={() => {
                setAll((v) => !v)
                setActive(null)
              }}
              className="ml-auto border border-dotted border-white/30 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-white/60 transition-colors hover:border-white hover:text-white"
            >
              {all ? `Show top ${max}` : `Show all ${rows.length}`}
            </button>
          )}
        </div>
      )}

      <ol className="space-y-1" aria-label={name}>
        {shown.map((r, i) => {
          const on = active === i
          const w =
            top > 0 ? Math.max(r.value > 0 ? 2 : 0, Math.min(100, (r.value / top) * 100)) : 0
          return (
            <li key={`${r.label}-${i}`} className="group relative">
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className={`grid w-full grid-cols-[minmax(4.5rem,7.5rem)_minmax(0,1fr)_auto] sm:grid-cols-[minmax(5.5rem,11rem)_1fr_auto] items-center gap-2 sm:gap-4 px-2 sm:px-3 py-2 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                  on ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
              >
                <span
                  className="truncate font-sans text-[14px] font-semibold text-white"
                  title={r.label}
                >
                  {r.label}
                </span>
                <span aria-hidden="true" className="block h-3 w-full bg-white/10">
                  <span
                    className="ki-bar-grow block h-3 transition-[filter] duration-200 group-hover:brightness-110"
                    style={{
                      width: `${w}%`,
                      animationDelay: `${Math.min(i, 10) * 40}ms`,
                      background: r.hot ? T.hot : T.a,
                    }}
                  />
                </span>
                <span className="font-mono text-[13px] font-bold tabular-nums text-[#83c68e]">
                  {fmt(r.value)}
                  {unit}
                </span>
              </button>

              {/* Metadata Hover Tooltip */}
              {on && (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 hidden max-w-[calc(100vw-2rem)] -translate-x-1/2 border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 font-mono text-[11px] text-white shadow-float group-hover:block sm:whitespace-nowrap">
                  <strong className="text-white font-sans text-[13px]">{r.label}</strong>:{' '}
                  <span className="font-bold text-[#83c68e]">
                    {fmt(r.value)}
                    {unit}
                  </span>
                  {' · '}rank {rankOf(r.value)} of {rows.length}
                  {unit !== '%' && total > 0 && (
                    <>
                      {' · '}
                      {Math.round((r.value / total) * 1000) / 10}% of the total {fmt(total)}
                      {unit}
                    </>
                  )}
                  {r.note && <span className="ml-2">· {r.note}</span>}
                </div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
