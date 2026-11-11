'use client'
/**
 * BarChart.tsx
 * Interactive ranking bars.
 */
import { useEffect, useMemo, useState } from 'react'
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
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(id)
  }, [])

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
  const cur = active !== null ? shown[active] : null
  const pick = (s: Sort) => {
    setSort(s)
    setActive(null)
  }

  return (
    <div>
      {(rows.length > 3 || rows.length > max) && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {rows.length > 3 &&
            SORTS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={sort === k}
                onClick={() => pick(k)}
                className={`rounded-sm border px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest transition-colors ${
                  sort === k
                    ? 'border-ink bg-ink text-white dark:border-emerald-600 dark:bg-emerald-700'
                    : 'border-rule text-neutral-500 hover:border-ink hover:text-text dark:hover:border-emerald-600'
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
              className="ml-auto rounded-sm border border-rule px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-accent transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800"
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
            <li key={`${r.label}-${i}`}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(i)}
                className={`group grid w-full grid-cols-[minmax(5.5rem,11rem)_1fr_auto] items-center gap-3 rounded-sm px-2 py-1.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  on ? 'bg-neutral-100 dark:bg-neutral-800/50' : ''
                }`}
              >
                <span className="truncate text-[13px] font-bold text-text" title={r.label}>
                  {r.label}
                </span>
                <span
                  aria-hidden="true"
                  className="block h-3 w-full rounded-sm bg-neutral-100 dark:bg-neutral-800"
                >
                  <span
                    className="block h-3 rounded-sm transition-[width,filter] duration-700 ease-out group-hover:brightness-110 group-focus-visible:brightness-110 motion-reduce:transition-none"
                    style={{
                      width: ready ? `${w}%` : '0%',
                      transitionDelay: `${Math.min(i, 10) * 40}ms`,
                      background: r.hot ? T.hot : T.a,
                    }}
                  />
                </span>
                <span className="font-mono text-[13px] font-bold tabular-nums text-text">
                  {fmt(r.value)}
                  {unit}
                </span>
              </button>
            </li>
          )
        })}
      </ol>

      <div
        aria-live="polite"
        className="mt-4 min-h-[3rem] rounded-sm border border-rule bg-neutral-50 px-3 py-2 text-[12px] leading-relaxed text-neutral-500 dark:bg-neutral-900/50 dark:text-neutral-400"
      >
        {cur ? (
          <>
            <strong className="text-text">{cur.label}</strong>:{' '}
            <span className="font-mono font-bold text-accent">
              {fmt(cur.value)}
              {unit}
            </span>
            {' · '}rank {rankOf(cur.value)} of {rows.length}
            {unit !== '%' && total > 0 && (
              <>
                {' · '}
                {Math.round((cur.value / total) * 1000) / 10}% of the total {fmt(total)}
                {unit}
              </>
            )}
            {cur.note && <> · {cur.note}</>}
          </>
        ) : (
          'Hover, tap or press Tab on a bar to see its exact figure, rank and share.'
        )}
      </div>
    </div>
  )
}
