'use client'
/**
 * Donut.tsx
 * Pacer Dark Theme.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

const PALETTE = ['#83c68e', '#ffffff', '#9fd0a3', '#5b6b5d', '#d1d5db', '#4b554b']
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
  if (!total)
    return (
      <p className="font-mono text-[12px] text-white/40 uppercase">
        Not enough data yet to draw this.
      </p>
    )
  let acc = 0
  const cur = on !== null ? segs[on] : null
  return (
    <div className="flex flex-wrap items-center gap-8">
      <svg
        viewBox="0 0 160 160"
        width="200"
        height="200"
        role="img"
        aria-label={name}
        className="shrink-0"
      >
        <g transform="rotate(-90 80 80)">
          <circle
            cx="80"
            cy="80"
            r="60"
            fill="none"
            strokeWidth="22"
            style={{ stroke: 'rgba(255,255,255,0.05)' }}
          />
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
          style={{ fill: '#ffffff', fontFamily: T.mono }}
        >
          {fmt(cur ? cur.value : total)}
        </text>
        <text
          x="80"
          y="92"
          textAnchor="middle"
          fontSize="9"
          style={{ fill: 'rgba(255,255,255,0.4)', fontFamily: T.mono }}
        >
          {cur ? `${Math.round((cur.value / total) * 1000) / 10}%` : unit}
        </text>
        {cur && (
          <text
            x="80"
            y="106"
            textAnchor="middle"
            fontSize="8"
            style={{ fill: 'rgba(255,255,255,0.6)', fontFamily: T.mono }}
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
              className={`flex w-full items-center gap-3 px-3 py-2 text-left font-mono text-[12px] transition-colors ${on === i ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-sm"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="min-w-0 flex-1 truncate uppercase tracking-widest">{s.label}</span>
              <span className="tabular-nums">
                {fmt(s.value)} · {Math.round((s.value / total) * 1000) / 10}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
