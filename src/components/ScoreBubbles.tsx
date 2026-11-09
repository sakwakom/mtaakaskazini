'use client'
/**
 * ScoreBubbles.tsx
 * Bar list of scorelines. Hover, tap or Tab to a row: a bubble beside it lists every fixture that ended
 * with that score, and the strip below keeps the count and share.
 */
import { useState } from 'react'
import { T } from '@/lib/chartTheme'

export type BubbleRow = { label: string; n: number; fixtures: string[] }

export function ScoreBubbles({ rows, max = 12 }: { rows: BubbleRow[]; max?: number }) {
  const [on, setOn] = useState<string | null>(null)
  const list = rows.slice(0, max)
  if (!list.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  const top = Math.max(1, ...list.map((r) => r.n))
  const total = rows.reduce((a, r) => a + r.n, 0)
  const cur = list.find((r) => r.label === on)
  return (
    <div>
      <ul className="space-y-1.5">
        {list.map((r) => (
          <li key={r.label} className="relative">
            <button
              type="button"
              aria-label={`${r.label}: ${r.n} matches`}
              onMouseEnter={() => setOn(r.label)}
              onMouseLeave={() => setOn(null)}
              onFocus={() => setOn(r.label)}
              onBlur={() => setOn(null)}
              onClick={() => setOn(r.label)}
              className="grid w-full grid-cols-[3rem_1fr_2rem] items-center gap-2 rounded px-1 py-0.5 text-left"
              style={{ background: on === r.label ? T.hover : 'transparent' }}
            >
              <span className="text-sm font-bold tabular-nums" style={{ fontFamily: T.mono }}>
                {r.label}
              </span>
              <span className="block h-3 rounded-sm" style={{ background: T.track }}>
                <span
                  className="block h-3 rounded-sm"
                  style={{
                    width: `${(r.n / top) * 100}%`,
                    background: on === r.label ? T.hot : T.a,
                  }}
                />
              </span>
              <span className="text-right text-sm tabular-nums" style={{ fontFamily: T.mono }}>
                {r.n}
              </span>
            </button>
            {on === r.label && (
              <div
                className="pointer-events-none absolute left-16 top-full z-20 mt-1 max-h-60 w-72 max-w-[80vw] overflow-auto rounded border p-2 text-xs shadow-lg"
                style={{ background: T.raised, borderColor: T.strong, color: T.text }}
              >
                <p className="mb-1 font-bold">
                  {r.label}: {r.n} match{r.n === 1 ? '' : 'es'}
                </p>
                {r.fixtures.slice(0, 12).map((f, i) => (
                  <p key={i} className="border-t py-0.5" style={{ borderColor: T.border }}>
                    {f}
                  </p>
                ))}
                {r.fixtures.length > 12 && (
                  <p style={{ color: T.text3 }}>and {r.fixtures.length - 12} more</p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <div
        aria-live="polite"
        className="mt-3 min-h-[2.5rem] rounded border px-3 py-2 text-[12.5px]"
        style={{ borderColor: T.border, background: T.raised, color: T.text2 }}
      >
        {cur ? (
          <>
            <strong style={{ color: T.text }}>{cur.label}</strong>: {cur.n} match
            {cur.n === 1 ? '' : 'es'} · {Math.round((cur.n / total) * 1000) / 10}% of {total}
          </>
        ) : (
          'Hover, tap or press Tab on a score to see its fixtures.'
        )}
      </div>
    </div>
  )
}
