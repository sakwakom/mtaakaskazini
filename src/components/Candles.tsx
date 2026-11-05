'use client'
/**
 * Candles.tsx
 * Candlestick chart with volume for monthly funding. Each candle: body from the first to the last raise
 * of the month (green if the last was larger, red if smaller), wick from the smallest to the largest
 * raise. Volume bars underneath are the number of deals. Hover, tap or Tab to a month for its figures.
 */
import { useState } from 'react'
import { T } from '@/lib/chartTheme'
import { usdShort } from '@/lib/raises'
import type { Candle } from '@/lib/raiseStats'

const W = 700,
  H = 330,
  L = 56,
  R = 12,
  TOP = 12,
  PH = 220,
  VT = 262,
  VH = 48
const nice = (v: number) => {
  if (v <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

export function Candles({ candles }: { candles: Candle[] }) {
  const [on, setOn] = useState<number | null>(null)
  if (!candles.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  const max = nice(Math.max(...candles.map((c) => c.high)))
  const step = (W - L - R) / candles.length
  const x = (i: number) => L + step * (i + 0.5)
  const y = (v: number) => TOP + PH - (v / max) * PH
  const vmax = Math.max(...candles.map((c) => c.deals))
  const cur = on !== null ? candles[on] : null
  const txt = { fill: T.text3, fontFamily: T.mono } as const
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Monthly funding candlesticks with deal volume"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              x1={L}
              x2={W - R}
              y1={y((max / 4) * i)}
              y2={y((max / 4) * i)}
              strokeDasharray="2 4"
              style={{ stroke: T.grid }}
            />
            <text x={L - 6} y={y((max / 4) * i) + 3} textAnchor="end" fontSize="10" style={txt}>
              {usdShort((max / 4) * i)}
            </text>
          </g>
        ))}
        {candles.map((c, i) => {
          const up = c.close >= c.open
          const col = up ? T.hot : T.bad
          const top = y(Math.max(c.open, c.close))
          const bot = y(Math.min(c.open, c.close))
          const w = Math.max(4, step * 0.55)
          return (
            <g
              key={c.month}
              tabIndex={0}
              aria-label={`${c.month}: ${c.deals} deals, ${usdShort(c.total)}`}
              onMouseEnter={() => setOn(i)}
              onMouseLeave={() => setOn(null)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(null)}
              onClick={() => setOn(i)}
              style={{ outline: 'none', cursor: 'pointer' }}
            >
              <rect
                x={x(i) - step / 2}
                y={TOP}
                width={step}
                height={VT + VH - TOP}
                fill={on === i ? T.hover : 'transparent'}
              />
              <line
                x1={x(i)}
                x2={x(i)}
                y1={y(c.high)}
                y2={y(c.low)}
                strokeWidth="1.5"
                style={{ stroke: col }}
              />
              <rect
                x={x(i) - w / 2}
                y={top}
                width={w}
                height={Math.max(2, bot - top)}
                rx="1"
                style={{ fill: col }}
              />
              <rect
                x={x(i) - w / 2}
                y={VT + VH - (c.deals / vmax) * VH}
                width={w}
                height={(c.deals / vmax) * VH}
                rx="1"
                style={{ fill: T.a, opacity: 0.8 }}
              />
              {i % Math.ceil(candles.length / 8) === 0 && (
                <text x={x(i)} y={H - 4} textAnchor="middle" fontSize="10" style={txt}>
                  {c.month}
                </text>
              )}
            </g>
          )
        })}
        <text x={L} y={VT - 4} fontSize="10" style={txt}>
          Deals per month
        </text>
      </svg>
      <div
        aria-live="polite"
        className="mt-2 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {cur ? (
          <>
            <strong style={{ color: T.text }}>{cur.month}</strong>: {cur.deals} deal
            {cur.deals === 1 ? '' : 's'}, {usdShort(cur.total)} in total · first raise{' '}
            {usdShort(cur.open)}, last {usdShort(cur.close)}, smallest {usdShort(cur.low)}, largest{' '}
            {usdShort(cur.high)}
          </>
        ) : (
          'Hover, tap or press Tab on a month. Green: the month ended with a larger raise than it began. Red: smaller.'
        )}
      </div>
    </div>
  )
}
