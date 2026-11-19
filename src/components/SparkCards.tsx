'use client'
/**
 * SparkCards.tsx
 * Pacer Dark Theme.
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
        style={{ stroke: '#83c68e' }}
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
  if (!items.length)
    return (
      <p className="font-mono text-[12px] text-white/40 uppercase">
        Not enough data yet to draw this.
      </p>
    )
  const cur = items[Math.min(on, items.length - 1)]
  const max = Math.max(1, ...cur.values)
  const peak = cur.values.indexOf(Math.max(...cur.values))
  const last = cur.values[cur.values.length - 1] ?? 0
  const prev = cur.values[cur.values.length - 2] ?? 0

  return (
    <div>
      <ul className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={name}>
        {items.map((s, i) => (
          <li key={s.label}>
            <button
              type="button"
              aria-pressed={on === i}
              onClick={() => setOn(i)}
              className={`flex w-full items-center justify-between gap-3 border p-4 text-left transition-all ${
                on === i
                  ? 'border-[#83c68e] bg-white/10'
                  : 'border-dotted border-white/15 bg-transparent hover:bg-white/5'
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate font-sans text-[14px] font-semibold text-white">
                  {s.label}
                </span>
                <span className="block font-mono text-[20px] font-bold text-white mt-1">
                  {fmt(s.values.reduce((a, b) => a + b, 0))}
                </span>
              </span>
              <Line v={s.values} />
            </button>
          </li>
        ))}
      </ul>
      <div className="border border-dotted border-white/15 bg-white/5 p-5">
        <p className="mb-2 font-sans text-[16px] font-semibold text-white">{cur.label}</p>
        <p className="mb-6 font-mono text-[11px] uppercase tracking-widest text-white/50">
          Busiest month: <strong className="text-white">{months[peak]}</strong> ({cur.values[peak]}
          ). Last month {last}, month before {prev}
          {prev > 0
            ? ` (${last >= prev ? '+' : ''}${Math.round(((last - prev) / prev) * 100)}%)`
            : ''}
          .{cur.note ? ` ${cur.note}` : ''}
        </p>
        <ol className="space-y-2">
          {cur.values.map((v, i) => (
            <li
              key={months[i]}
              className="grid grid-cols-[4.5rem_1fr_2rem] items-center gap-3 text-[12px]"
            >
              <span className="font-mono uppercase tracking-widest text-white/40">{months[i]}</span>
              <span className="block h-2.5 bg-white/10">
                <span
                  className="block h-2.5"
                  style={{
                    width: `${(v / max) * 100}%`,
                    background: i === peak ? '#83c68e' : 'rgba(131, 198, 142, 0.4)',
                  }}
                />
              </span>
              <span className="text-right font-mono tabular-nums text-white/80">{v}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
