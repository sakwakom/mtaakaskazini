'use client'
/**
 * Scatter.tsx
 * Scatter plot with quadrants. The two dashed lines sit at the medians of the points, splitting the
 * chart into four labelled quadrants (for example "busy and full"). Hover, tap or Tab to a dot to
 * read its label and both values. Needs at least 4 points to draw quadrants; fewer are plotted
 * without them.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export type Pt = { label: string; x: number; y: number; note?: string }
const W = 620
const H = 340
const P = { l: 54, r: 16, t: 18, b: 44 }
const median = (v: number[]) => {
  const a = [...v].sort((x, y) => x - y)
  const m = Math.floor(a.length / 2)
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

export function Scatter({
  points,
  xLabel,
  yLabel,
  yUnit = '',
  quads,
  name,
}: {
  points: Pt[]
  xLabel: string
  yLabel: string
  yUnit?: string
  quads: [string, string, string, string] // top-left, top-right, bottom-left, bottom-right
  name: string
}) {
  const [on, setOn] = useState<number | null>(null)
  if (!points.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const x0 = Math.min(...xs),
    x1 = Math.max(...xs) || 1
  const y0 = Math.min(...ys),
    y1 = Math.max(...ys) || 1
  const sx = (v: number) => P.l + (x1 === x0 ? 0.5 : (v - x0) / (x1 - x0)) * (W - P.l - P.r)
  const sy = (v: number) => H - P.b - (y1 === y0 ? 0.5 : (v - y0) / (y1 - y0)) * (H - P.t - P.b)
  const q = points.length >= 4
  const mx = q ? median(xs) : 0
  const my = q ? median(ys) : 0
  const cur = on !== null ? points[on] : null
  const txt = { fill: T.text3, fontFamily: T.mono } as const
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={name}>
        <rect
          x={P.l}
          y={P.t}
          width={W - P.l - P.r}
          height={H - P.t - P.b}
          fill="none"
          style={{ stroke: T.border }}
        />
        {q && (
          <>
            <line
              x1={sx(mx)}
              x2={sx(mx)}
              y1={P.t}
              y2={H - P.b}
              strokeDasharray="4 4"
              style={{ stroke: T.strong }}
            />
            <line
              x1={P.l}
              x2={W - P.r}
              y1={sy(my)}
              y2={sy(my)}
              strokeDasharray="4 4"
              style={{ stroke: T.strong }}
            />
            <text x={P.l + 6} y={P.t + 12} fontSize="10" style={txt}>
              {quads[0]}
            </text>
            <text x={W - P.r - 6} y={P.t + 12} fontSize="10" textAnchor="end" style={txt}>
              {quads[1]}
            </text>
            <text x={P.l + 6} y={H - P.b - 6} fontSize="10" style={txt}>
              {quads[2]}
            </text>
            <text x={W - P.r - 6} y={H - P.b - 6} fontSize="10" textAnchor="end" style={txt}>
              {quads[3]}
            </text>
          </>
        )}
        <text x={P.l} y={H - P.b + 14} fontSize="10" style={txt}>
          {fmt(x0)}
        </text>
        <text x={W - P.r} y={H - P.b + 14} fontSize="10" textAnchor="end" style={txt}>
          {fmt(x1)}
        </text>
        <text x={P.l - 6} y={H - P.b} fontSize="10" textAnchor="end" style={txt}>
          {fmt(y0)}
          {yUnit}
        </text>
        <text x={P.l - 6} y={P.t + 8} fontSize="10" textAnchor="end" style={txt}>
          {fmt(y1)}
          {yUnit}
        </text>
        <text x={(P.l + W - P.r) / 2} y={H - 6} fontSize="10" textAnchor="middle" style={txt}>
          {xLabel}
        </text>
        <text
          x="12"
          y={(P.t + H - P.b) / 2}
          fontSize="10"
          textAnchor="middle"
          transform={`rotate(-90 12 ${(P.t + H - P.b) / 2})`}
          style={txt}
        >
          {yLabel}
        </text>
        {points.map((p, i) => (
          <circle
            key={p.label}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={on === i ? 8 : 5.5}
            tabIndex={0}
            aria-label={`${p.label}: ${p.x} and ${p.y}${yUnit}`}
            onMouseEnter={() => setOn(i)}
            onMouseLeave={() => setOn(null)}
            onFocus={() => setOn(i)}
            onBlur={() => setOn(null)}
            onClick={() => setOn(i)}
            style={{
              fill: T.a,
              fillOpacity: 0.8,
              stroke: T.field,
              strokeWidth: 1.5,
              cursor: 'pointer',
              outline: 'none',
            }}
          />
        ))}
      </svg>
      <div
        aria-live="polite"
        className="mt-2 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {cur ? (
          <>
            <strong style={{ color: T.text }}>{cur.label}</strong>: {xLabel}{' '}
            <span style={{ color: T.hot, fontFamily: T.mono }}>{fmt(cur.x)}</span> · {yLabel}{' '}
            <span style={{ color: T.hot, fontFamily: T.mono }}>
              {fmt(cur.y)}
              {yUnit}
            </span>
            {cur.note && <> · {cur.note}</>}
          </>
        ) : (
          `Hover, tap or press Tab on a dot.${q ? ' The dashed lines are the medians.' : ' Quadrants appear from 4 points.'}`
        )}
      </div>
    </div>
  )
}
