'use client'
/**
 * SparkCards.tsx
 * Sparkline cards with a detail panel: one small card per item (label, total and a mini line of its
 * values over the months). Click, tap or press Enter on a card to open its detail panel: the value
 * for every month as bars, the peak month and the change from the month before. Server pages pass
 * plain numbers in.
 */
import { useState } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export type Spark = { label: string; values: number[]; note?: string }

function Line({ v, w = 110, h = 30 }: { v: number[]; w?: number; h?: number }) {
  const max = Math.max(1, ...v)
  const pts = v
    .map(
      (n, i) =>
        `${(v.length <= 1 ? w / 2 : (i / (v.length - 1)) * w).toFixed(1)},${(h - 2 - (n / max) * (h - 4)).toFixed(1)}`,
    )
    .join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <polyline
        points={pts}
        fill="none"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ stroke: T.a }}
      />
    </svg>
  )
}

export function SparkCards({
  items,
  months,
  name,
}: {
  items: Spark[]
  months: string[]
  name: string
}) {
  const [on, setOn] = useState(0)
  if (!items.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  const cur = items[Math.min(on, items.length - 1)]
  const max = Math.max(1, ...cur.values)
  const peak = cur.values.indexOf(Math.max(...cur.values))
  const last = cur.values[cur.values.length - 1] ?? 0
  const prev = cur.values[cur.values.length - 2] ?? 0
  return (
    <div>
      <ul className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label={name}>
        {items.map((s, i) => (
          <li key={s.label}>
            <button
              type="button"
              aria-pressed={on === i}
              onClick={() => setOn(i)}
              className="flex w-full items-center justify-between gap-3 rounded border p-3 text-left"
              style={{
                background: on === i ? T.hover : T.field,
                borderColor: on === i ? T.a : T.border,
              }}
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold" style={{ color: T.text }}>
                  {s.label}
                </span>
                <span
                  className="block text-xl font-bold tabular-nums"
                  style={{ color: T.hot, fontFamily: T.mono }}
                >
                  {fmt(s.values.reduce((a, b) => a + b, 0))}
                </span>
              </span>
              <Line v={s.values} />
            </button>
          </li>
        ))}
      </ul>
      <div className="rounded border p-4" style={{ borderColor: T.border, background: T.raised }}>
        <p className="mb-1 text-sm font-bold" style={{ color: T.text }}>
          {cur.label}
        </p>
        <p className="mb-3 text-[12.5px]" style={{ color: T.text2 }}>
          Busiest month: <strong>{months[peak]}</strong> ({cur.values[peak]}). Last month {last},
          month before {prev}
          {prev > 0
            ? ` (${last >= prev ? '+' : ''}${Math.round(((last - prev) / prev) * 100)}%)`
            : ''}
          .{cur.note ? ` ${cur.note}` : ''}
        </p>
        <ol className="space-y-1">
          {cur.values.map((v, i) => (
            <li
              key={months[i]}
              className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-2 text-xs"
            >
              <span style={{ color: T.text3, fontFamily: T.mono }}>{months[i]}</span>
              <span className="block h-2.5 rounded-sm" style={{ background: T.track }}>
                <span
                  className="block h-2.5 rounded-sm"
                  style={{ width: `${(v / max) * 100}%`, background: i === peak ? T.hot : T.a }}
                />
              </span>
              <span
                className="text-right tabular-nums"
                style={{ color: T.text, fontFamily: T.mono }}
              >
                {v}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
