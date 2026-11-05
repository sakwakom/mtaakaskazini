'use client'
/**
 * Treemap.tsx
 * Interactive treemap: one rectangle per item, area proportional to its value, laid out so shapes stay
 * close to square. Hover, tap or Tab to a rectangle to read its name, count and share in the strip
 * below. Good for a part-to-whole with many parts, such as players by nationality.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export type TItem = { label: string; value: number }
const COLORS = [
  '#2fbf5b',
  '#4aa8ff',
  '#ffc247',
  '#c084fc',
  '#ff7a90',
  '#5ad1c8',
  '#c9a227',
  '#9ae6b4',
  '#ff9f43',
  '#6c8cff',
]
const W = 640,
  H = 340
type Rect = { i: number; x: number; y: number; w: number; h: number }

function layout(vals: number[]): Rect[] {
  const total = vals.reduce((a, b) => a + b, 0)
  const areas = vals.map((v) => (v / total) * W * H)
  const out: Rect[] = []
  let x = 0,
    y = 0,
    w = W,
    h = H
  let row: number[] = []
  const worst = (r: number[], side: number) => {
    const s = r.reduce((a, i) => a + areas[i], 0)
    const mx = Math.max(...r.map((i) => areas[i])),
      mn = Math.min(...r.map((i) => areas[i]))
    return Math.max((side * side * mx) / (s * s), (s * s) / (side * side * mn))
  }
  const place = (r: number[]) => {
    const s = r.reduce((a, i) => a + areas[i], 0)
    if (w >= h) {
      const cw = s / h
      let yy = y
      for (const i of r) {
        const rh = areas[i] / cw
        out.push({ i, x, y: yy, w: cw, h: rh })
        yy += rh
      }
      x += cw
      w -= cw
    } else {
      const rh = s / w
      let xx = x
      for (const i of r) {
        const rw = areas[i] / rh
        out.push({ i, x: xx, y, w: rw, h: rh })
        xx += rw
      }
      y += rh
      h -= rh
    }
  }
  areas.forEach((_, i) => {
    const side = Math.min(w, h)
    if (!row.length || worst([...row, i], side) <= worst(row, side)) row.push(i)
    else {
      place(row)
      row = [i]
    }
  })
  if (row.length) place(row)
  return out
}

export function Treemap({
  items,
  name,
  unit = 'players',
}: {
  items: TItem[]
  name: string
  unit?: string
}) {
  const [on, setOn] = useState<number | null>(null)
  const list = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value)
  const total = list.reduce((a, b) => a + b.value, 0)
  if (!total) return <p className="text-sm">Not enough data yet to draw this.</p>
  const rects = layout(list.map((i) => i.value))
  const cur = on !== null ? list[on] : null
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={name}>
        {rects.map((r) => {
          const it = list[r.i]
          return (
            <g
              key={it.label}
              tabIndex={0}
              aria-label={`${it.label}: ${it.value} ${unit}`}
              onMouseEnter={() => setOn(r.i)}
              onMouseLeave={() => setOn(null)}
              onFocus={() => setOn(r.i)}
              onBlur={() => setOn(null)}
              onClick={() => setOn(r.i)}
              style={{ outline: 'none', cursor: 'pointer' }}
            >
              <rect
                x={r.x + 1}
                y={r.y + 1}
                width={Math.max(0, r.w - 2)}
                height={Math.max(0, r.h - 2)}
                rx="3"
                style={{
                  fill: COLORS[r.i % COLORS.length],
                  opacity: on === null || on === r.i ? 0.9 : 0.45,
                  stroke: on === r.i ? T.text : 'none',
                  strokeWidth: 2,
                }}
              />
              {r.w > 62 && r.h > 34 && (
                <>
                  <text
                    x={r.x + 8}
                    y={r.y + 18}
                    fontSize="12"
                    fontWeight="700"
                    style={{ fill: '#04140a' }}
                  >
                    {it.label.length > r.w / 7
                      ? `${it.label.slice(0, Math.max(3, Math.floor(r.w / 7)))}…`
                      : it.label}
                  </text>
                  <text
                    x={r.x + 8}
                    y={r.y + 33}
                    fontSize="11"
                    style={{ fill: '#04140a', fontFamily: T.mono }}
                  >
                    {it.value}
                  </text>
                </>
              )}
            </g>
          )
        })}
      </svg>
      <div
        aria-live="polite"
        className="mt-2 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {cur ? (
          <>
            <strong style={{ color: T.text }}>{cur.label}</strong>:{' '}
            <span style={{ color: T.hot, fontFamily: T.mono }}>{fmt(cur.value)}</span> {unit} ·{' '}
            {Math.round((cur.value / total) * 1000) / 10}% of {fmt(total)}
          </>
        ) : (
          'Hover, tap or press Tab on a block. A bigger block means more players.'
        )}
      </div>
    </div>
  )
}
