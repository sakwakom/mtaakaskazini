/**
 * VisualThumb.tsx
 * A small preview of a chart for the From Our Past grid, drawn as SVG from the chart's own
 * data (lines, bars or dots; no external service). Maps, timelines and embeds show a plain
 * label tile instead.
 */
import type { ReactNode } from 'react'
import type { Visual } from '@/payload-types'
import { PALETTE, parseChartData, type ChartKind } from '@/lib/visualData'

const W = 300
const H = 150
const P = 12

export function VisualThumb({ visual }: { visual: Visual }) {
  const p =
    visual.kind === 'chart'
      ? parseChartData((visual.chartType ?? 'line') as ChartKind, visual.chartData ?? '')
      : null
  if (!p || !p.ok) {
    return (
      <div className="flex h-[150px] items-center justify-center border border-rule bg-neutral-50">
        <span className="kicker text-neutral-500">{visual.kind}</span>
      </div>
    )
  }

  // maps a value to a vertical position (zero stays at the bottom when all values are positive)
  const scaleY = (all: number[]) => {
    const lo = Math.min(0, ...all)
    const hi = Math.max(...all, 1)
    return (v: number) => H - P - ((v - lo) / (hi - lo || 1)) * (H - 2 * P)
  }

  let art: ReactNode
  if (p.kind === 'scatter') {
    const xs = p.points.map((q) => q.x)
    const lo = Math.min(...xs)
    const hi = Math.max(...xs)
    const y = scaleY(p.points.map((q) => q.y))
    art = p.points.map((q, i) => (
      <circle
        key={i}
        cx={P + ((q.x - lo) / (hi - lo || 1)) * (W - 2 * P)}
        cy={y(q.y)}
        r={3}
        fill={PALETTE[0]}
      />
    ))
  } else if (p.kind === 'line') {
    const y = scaleY(p.series.flatMap((s) => s.data))
    art = p.series.map((s, i) => {
      const n = s.data.length
      const pts = s.data
        .map((v, k) => `${P + (n > 1 ? (k / (n - 1)) * (W - 2 * P) : (W - 2 * P) / 2)},${y(v)}`)
        .join(' ')
      return (
        <polyline
          key={s.label}
          points={pts}
          fill="none"
          stroke={PALETTE[i % PALETTE.length]}
          strokeWidth={2}
        />
      )
    })
  } else {
    const data = p.series[0].data
    const y = scaleY(data)
    const w = (W - 2 * P) / data.length
    art = data.map((v, i) => (
      <rect
        key={i}
        x={P + i * w + 1}
        y={y(v)}
        width={Math.max(w - 2, 1)}
        height={Math.max(H - P - y(v), 1)}
        fill={PALETTE[(p.kind === 'bar' ? 0 : i) % PALETTE.length]}
      />
    ))
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full border border-rule bg-white"
      role="img"
      aria-label={`${visual.title} preview`}
    >
      {art}
    </svg>
  )
}
