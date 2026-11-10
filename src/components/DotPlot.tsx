'use client'
/**
 * DotPlot.tsx
 * Goal minute density: minute on the vertical axis (1 at the top, to 90+ and beyond), one small dot for
 * every goal, dots at the same minute stacked side by side so clusters show (for example a heavy
 * cluster at minute 45 from stoppage time). Dashed lines mark 45 and 90. Each dot has a hover text.
 */
import { useState } from 'react'
import { T } from '@/lib/chartTheme'

const W = 640,
  TOP = 12,
  LEFT = 40

export function DotPlot({ minutes }: { minutes: number[] }) {
  const [hover, setHover] = useState<{ x: number; y: number; text: string } | null>(null)

  if (!minutes.length) return <p className="text-sm">Not enough data yet to draw this.</p>
  const max = Math.max(95, ...minutes)
  const H = Math.min(520, 40 + max * 4)
  const y = (m: number) => TOP + (m / max) * (H - TOP - 8)
  const by = new Map<number, number>()
  for (const m of minutes) by.set(m, (by.get(m) ?? 0) + 1)
  const cx = (W + LEFT) / 2
  const dots = [...by.entries()].flatMap(([m, n]) =>
    Array.from({ length: n }, (_, k) => ({ m, x: cx + (k - (n - 1) / 2) * 6, n })),
  )
  const ticks = [1, 15, 30, 45, 60, 75, 90, ...(max > 100 ? [105, 120] : [])].filter(
    (t) => t <= max + 5,
  )
  const txt = { fill: T.text3, fontFamily: T.mono } as const

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Goal minutes: ${minutes.length} goals`}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={LEFT}
              x2={W - 8}
              y1={y(t)}
              y2={y(t)}
              strokeDasharray={t === 45 || t === 90 ? '4 3' : '1 5'}
              style={{ stroke: t === 45 || t === 90 ? T.strong : T.grid }}
            />
            <text x={LEFT - 6} y={y(t) + 3} textAnchor="end" fontSize="10" style={txt}>
              {t === 90 ? '90+' : t}
            </text>
          </g>
        ))}
        {dots.map((d, i) => (
          <circle
            key={i}
            cx={d.x}
            cy={y(d.m)}
            r="3"
            className="transition-all duration-150 hover:r-5"
            style={{ fill: T.a, fillOpacity: 0.8, cursor: 'pointer' }}
            onMouseEnter={() => {
              // Calculate percentage position for the absolute tooltip
              const pctX = (d.x / W) * 100
              const pctY = (y(d.m) / H) * 100
              setHover({
                x: pctX,
                y: pctY,
                text: `Minute ${d.m}: ${d.n} goal${d.n === 1 ? '' : 's'}`,
              })
            }}
            onMouseLeave={() => setHover(null)}
          />
        ))}
      </svg>

      {/* Custom instant tooltip */}
      {hover && (
        <div
          className="pointer-events-none absolute z-50 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-black"
          style={{ left: `${hover.x}%`, top: `${hover.y}%`, marginTop: '-6px' }}
        >
          {hover.text}
        </div>
      )}
    </div>
  )
}
