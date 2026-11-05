'use client'
/**
 * Donut.tsx
 * Donut chart with a live centre total. The centre shows the total; hover, tap or Tab to a slice
 * or a legend item and it shows that slice's name, count and share instead. Plain SVG with a
 * legend of buttons, so keyboard and screen reader users get the same numbers.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

const PALETTE = [T.a, T.b, T.c, T.d, '#9b8cff', '#ff7a90', '#5ad1c8', '#c9a227']
export type Seg = { label: string; value: number }

export function Donut({
  segments,
  name,
  unit = 'matches',
}: {
  segments: Seg[]
  name: string
  unit?: string
}) {
  const [on, setOn] = useState<number | null>(null)
  const segs = segments.filter((s) => s.value > 0)
  const total = segs.reduce((n, s) => n + s.value, 0)
  if (!total) return <p className="text-sm">Not enough data yet to draw this.</p>
  let acc = 0
  const cur = on !== null ? segs[on] : null
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg
        viewBox="0 0 160 160"
        width="200"
        height="200"
        role="img"
        aria-label={name}
        className="shrink-0"
      >
        <g transform="rotate(-90 80 80)">
          <circle cx="80" cy="80" r="60" fill="none" strokeWidth="22" style={{ stroke: T.track }} />
          {segs.map((s, i) => {
            const pct = (s.value / total) * 100
            const el = (
              <circle
                key={s.label}
                cx="80"
                cy="80"
                r="60"
                fill="none"
                pathLength={100}
                strokeWidth={on === i ? 26 : 22}
                strokeDasharray={`${pct} ${100 - pct}`}
                strokeDashoffset={-acc}
                tabIndex={0}
                onMouseEnter={() => setOn(i)}
                onMouseLeave={() => setOn(null)}
                onFocus={() => setOn(i)}
                onBlur={() => setOn(null)}
                onClick={() => setOn(i)}
                style={{
                  stroke: PALETTE[i % PALETTE.length],
                  transition: 'stroke-width 150ms',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              />
            )
            acc += pct
            return el
          })}
        </g>
        <text
          x="80"
          y="74"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          style={{ fill: T.text, fontFamily: T.mono }}
        >
          {fmt(cur ? cur.value : total)}
        </text>
        <text
          x="80"
          y="92"
          textAnchor="middle"
          fontSize="9"
          style={{ fill: T.text2, fontFamily: T.mono }}
        >
          {cur ? `${Math.round((cur.value / total) * 1000) / 10}%` : unit}
        </text>
        {cur && (
          <text
            x="80"
            y="106"
            textAnchor="middle"
            fontSize="8"
            style={{ fill: T.text3, fontFamily: T.mono }}
          >
            {cur.label.length > 22 ? `${cur.label.slice(0, 21)}…` : cur.label}
          </text>
        )}
      </svg>
      <ul className="min-w-[12rem] flex-1 space-y-1">
        {segs.map((s, i) => (
          <li key={s.label}>
            <button
              type="button"
              onMouseEnter={() => setOn(i)}
              onMouseLeave={() => setOn(null)}
              onFocus={() => setOn(i)}
              onBlur={() => setOn(null)}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm"
              style={{ background: on === i ? T.hover : 'transparent', color: T.text }}
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-sm"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="min-w-0 flex-1 truncate">{s.label}</span>
              <span className="tabular-nums" style={{ fontFamily: T.mono }}>
                {fmt(s.value)} · {Math.round((s.value / total) * 1000) / 10}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
