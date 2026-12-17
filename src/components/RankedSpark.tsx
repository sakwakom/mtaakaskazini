/**
 * RankedSpark.tsx
 * A ranked list where every row has a small sparkline: rank, name, a line over time, the total as a
 * bar against the leader, and a line of detail. Server component.
 */
import { T } from '@/lib/chartTheme'

export type RankedRow = {
  label: string
  total: number
  totalText: string
  detail: string
  values: number[]
}

export function RankedSpark({ rows, periods }: { rows: RankedRow[]; periods: string[] }) {
  const top = Math.max(1, ...rows.map((r) => r.total))
  return (
    <ol className="space-y-2">
      {rows.map((r, i) => {
        const m = Math.max(1, ...r.values)
        const pts = r.values
          .map(
            (v, k) =>
              `${(r.values.length <= 1 ? 50 : (k / (r.values.length - 1)) * 100).toFixed(1)},${(26 - (v / m) * 22).toFixed(1)}`,
          )
          .join(' ')
        return (
          <li
            key={r.label}
            className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] sm:grid-cols-[1.5rem_minmax(7rem,12rem)_1fr_auto] items-center gap-x-3 gap-y-1.5 border-b border-rule pb-2"
          >
            <span className="text-sm tabular-nums" style={{ color: T.text3, fontFamily: T.mono }}>
              {i + 1}
            </span>
            <span className="min-w-0">
              <strong className="block truncate text-sm" title={r.label}>
                {r.label}
              </strong>
              <span className="block truncate text-xs" style={{ color: T.text2 }}>
                {r.detail}
              </span>
            </span>
            <span className="flex items-center gap-3 col-span-3 sm:col-span-1 order-last sm:order-none">
              <svg
                viewBox="0 0 100 28"
                width="100"
                height="28"
                className="shrink-0"
                role="img"
                aria-label={`${r.label} deals by quarter, ${periods[0]} to ${periods[periods.length - 1]}`}
              >
                <polyline
                  points={pts}
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  style={{ stroke: T.a }}
                />
              </svg>
              <span className="block h-2 flex-1 rounded-sm" style={{ background: T.track }}>
                <span
                  className="block h-2 rounded-sm"
                  style={{ width: `${(r.total / top) * 100}%`, background: T.hot }}
                />
              </span>
            </span>
            <span className="text-sm font-bold tabular-nums whitespace-nowrap" style={{ fontFamily: T.mono }}>
              {r.totalText}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
