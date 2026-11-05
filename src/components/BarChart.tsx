'use client'
/**
 * BarChart.tsx
 * Interactive ranking bars. Bars grow from zero when the chart loads. Hover, tap or Tab to a bar
 * to see its exact value, rank and share of the total (and any note) in the details strip.
 * Sort buttons switch between the order given, highest first and A to Z; "Show all" expands a
 * long list. A percent chart (unit "%") is scaled to 100; other charts scale to the largest bar.
 * Highlighted rows (hot) glow. Plain markup, no image, so screen readers get the numbers.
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
const pill = 'rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em]'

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
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {rows.length > 3 &&
            SORTS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={sort === k}
                onClick={() => pick(k)}
                className={pill}
                style={{
                  background: sort === k ? T.hot : 'transparent',
                  color: sort === k ? T.inverse : T.text2,
                  borderColor: sort === k ? T.hot : T.strong,
                  fontFamily: T.mono,
                }}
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
              className={`${pill} ml-auto`}
              style={{ color: T.a, borderColor: T.strong, fontFamily: T.mono }}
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
                className="group grid w-full grid-cols-[minmax(5.5rem,11rem)_1fr_auto] items-center gap-3 rounded px-2 py-1.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ki-a,#00e5ff)]"
                style={{ background: on ? T.hover : 'transparent' }}
              >
                <span
                  className="truncate text-sm font-bold"
                  style={{ color: T.text }}
                  title={r.label}
                >
                  {r.label}
                </span>
                <span
                  aria-hidden="true"
                  className="block h-3.5 w-full rounded-[2px]"
                  style={{ background: T.track }}
                >
                  <span
                    className="block h-3.5 rounded-[2px] transition-[width,filter] duration-700 ease-out group-hover:brightness-125 group-focus-visible:brightness-125 motion-reduce:transition-none"
                    style={{
                      width: ready ? `${w}%` : '0%',
                      transitionDelay: `${Math.min(i, 10) * 40}ms`,
                      background: r.hot ? T.hot : T.a,
                      boxShadow: on || r.hot ? `0 0 12px ${T.glow}` : 'none',
                    }}
                  />
                </span>
                <span
                  className="text-sm tabular-nums"
                  style={{ color: T.text, fontFamily: T.mono }}
                >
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
        className="mt-3 min-h-[3rem] rounded border px-3 py-2 text-[12.5px] leading-snug"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {cur ? (
          <>
            <strong style={{ color: T.text }}>{cur.label}</strong>:{' '}
            <span style={{ color: T.hot, fontFamily: T.mono }}>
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
