'use client'
/**
 * Heatmap.tsx
 * Activity heatmap: rows by columns (for example weekday by month), each cell shaded by its count.
 * Hover, tap or Tab to a cell to read its exact count and share of the total in the strip below.
 * Cells with no activity stay at the track colour.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export function Heatmap({
  rows,
  cols,
  values,
  name,
  unit = 'matches',
}: {
  rows: string[]
  cols: string[]
  values: number[][]
  name: string
  unit?: string
}) {
  const [on, setOn] = useState<[number, number] | null>(null)
  const max = Math.max(1, ...values.flat())
  const total = values.flat().reduce((a, b) => a + b, 0)
  if (!total) return <p className="text-sm">Not enough data yet to draw this.</p>
  return (
    <div>
      <div className="overflow-x-auto">
        <div
          role="grid"
          aria-label={name}
          className="grid min-w-[520px] gap-1"
          style={{ gridTemplateColumns: `minmax(7rem,11rem) repeat(${cols.length}, minmax(0, 1fr))` }}
        >
          <span />
          {cols.map((c) => (
            <span
              key={c}
              className="text-center text-[10px] uppercase"
              style={{ color: T.text3, fontFamily: T.mono }}
            >
              {c}
            </span>
          ))}
          {rows.map((r, i) => (
            <div key={r} className="contents">
              <span
                className="self-center truncate text-[10px] uppercase"
                style={{ color: T.text3, fontFamily: T.mono }}
              >
                {r}
              </span>
              {cols.map((c, j) => {
                const v = values[i]?.[j] ?? 0
                const sel = on?.[0] === i && on?.[1] === j
                return (
                  <button
                    key={c}
                    type="button"
                    aria-label={`${r} ${c}: ${v} ${unit}`}
                    onMouseEnter={() => setOn([i, j])}
                    onMouseLeave={() => setOn(null)}
                    onFocus={() => setOn([i, j])}
                    onBlur={() => setOn(null)}
                    onClick={() => setOn([i, j])}
                    className="h-7 rounded-[3px]"
                    style={{
                      background: v
                        ? `color-mix(in srgb, ${T.a} ${Math.round(18 + (v / max) * 82)}%, ${T.track})`
                        : T.track,
                      outline: sel ? `2px solid ${T.text}` : 'none',
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
      </div>
      <div
        aria-live="polite"
        className="mt-3 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {on ? (
          <>
            <strong style={{ color: T.text }}>
              {rows[on[0]]} · {cols[on[1]]}
            </strong>
            :{' '}
            <span style={{ color: T.hot, fontFamily: T.mono }}>
              {fmt(values[on[0]]?.[on[1]] ?? 0)}
            </span>{' '}
            {unit} · {Math.round(((values[on[0]]?.[on[1]] ?? 0) / total) * 1000) / 10}% of{' '}
            {fmt(total)}
          </>
        ) : (
          'Hover, tap or press Tab on a cell. Darker means more.'
        )}
      </div>
    </div>
  )
}
