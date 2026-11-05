/**
 * RangeChart.tsx
 * What each team charges: a floating bar from its lowest to its highest regular price, with a marker
 * at its most common price. The numbers are written beside every row. Server component.
 */
import { T } from '@/lib/chartTheme'

export type Range = { team: string; min: number; max: number; mode: number; n: number }

export function RangeChart({ rows, markLabel = 'most common' }: { rows: Range[]; markLabel?: string }) {
  const top = Math.max(1, ...rows.map((r) => r.max))
  return (
    <ol className="space-y-3">
      {rows.map((r) => (
        <li key={r.team}>
          <div className="mb-1 flex justify-between gap-3 text-sm">
            <strong className="truncate">{r.team}</strong>
            <span className="whitespace-nowrap" style={{ fontFamily: T.mono }}>
              {r.min.toLocaleString('en-US')} to {r.max.toLocaleString('en-US')} · most common{' '}
              {r.mode.toLocaleString('en-US')}
            </span>
          </div>
          <div
            className="relative h-3 rounded-sm"
            style={{ background: T.track }}
            role="img"
            aria-label={`${r.team}: lowest ${r.min}, highest ${r.max}, most common ${r.mode}`}
          >
            <div
              className="absolute h-3 rounded-sm"
              style={{
                left: `${(r.min / top) * 100}%`,
                width: `${Math.max(1, ((r.max - r.min) / top) * 100)}%`,
                background: T.a,
              }}
            />
            <div
              className="absolute -top-1 h-5 w-0.5"
              style={{ left: `${(r.mode / top) * 100}%`, background: T.text }}
            />
          </div>
        </li>
      ))}
    </ol>
  )
}
