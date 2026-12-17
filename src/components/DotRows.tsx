'use client'
/**
 * DotRows.tsx
 * One row per team with one square per home match: filled for a free-entry match, outlined for a
 * paid one. Rows arrive sorted from most free matches to none. Hover, tap or Tab to a square to read
 * that match (date, opponent, free or price) in the strip below.
 */
import { useState } from 'react'
import { T } from '@/lib/chartTheme'

export type DotRow = { team: string; free: number; dots: { free: boolean; label: string }[] }

export function DotRows({ rows }: { rows: DotRow[] }) {
  const [on, setOn] = useState<string | null>(null)
  if (!rows.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  return (
    <div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li
            key={r.team}
            className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(6rem,11rem)_1fr_auto] sm:items-center sm:gap-3"
          >
            <span className="truncate text-sm font-bold" title={r.team}>
              {r.team}
            </span>
            <span className="flex flex-wrap gap-1">
              {r.dots.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${r.team}: ${d.label}`}
                  onMouseEnter={() => setOn(`${r.team}: ${d.label}`)}
                  onMouseLeave={() => setOn(null)}
                  onFocus={() => setOn(`${r.team}: ${d.label}`)}
                  onBlur={() => setOn(null)}
                  onClick={() => setOn(`${r.team}: ${d.label}`)}
                  className="h-3.5 w-3.5 rounded-[3px] border"
                  style={{
                    background: d.free ? T.hot : 'transparent',
                    borderColor: d.free ? T.hot : T.strong,
                  }}
                />
              ))}
            </span>
            <span className="text-xs tabular-nums" style={{ color: T.text2, fontFamily: T.mono }}>
              {r.free} of {r.dots.length} free
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12.5px]" style={{ color: T.text2 }}>
        <span
          aria-hidden="true"
          className="mr-1 inline-block h-3 w-3 rounded-[3px]"
          style={{ background: T.hot }}
        />{' '}
        free entry
        <span
          aria-hidden="true"
          className="ml-3 mr-1 inline-block h-3 w-3 rounded-[3px] border"
          style={{ borderColor: T.strong }}
        />{' '}
        paid
      </p>
      <div
        aria-live="polite"
        className="mt-2 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {on ?? 'Hover, tap or press Tab on a square to see the match.'}
      </div>
    </div>
  )
}
