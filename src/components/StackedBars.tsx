/**
 * StackedBars.tsx
 * 100% stacked horizontal bars: one row per team with its share of wins, draws and losses. Each segment
 * has a hover text and the counts are written beside the row. Server component.
 */
import { T } from '@/lib/chartTheme'

export type Stack = { team: string; w: number; d: number; l: number; n: number }

export function StackedBars({ rows }: { rows: Stack[] }) {
  const p = (x: number, n: number) => Math.round((x / n) * 100)
  return (
    <div>
      <p className="mb-3 flex flex-wrap gap-4 text-xs">
        <span>
          <i
            className="mr-1 inline-block h-3 w-3 rounded-sm align-middle"
            style={{ background: T.a }}
          />
          Win
        </span>
        <span>
          <i
            className="mr-1 inline-block h-3 w-3 rounded-sm align-middle"
            style={{ background: T.d }}
          />
          Draw
        </span>
        <span>
          <i
            className="mr-1 inline-block h-3 w-3 rounded-sm align-middle"
            style={{ background: T.bad }}
          />
          Loss
        </span>
      </p>
      <ol className="space-y-2">
        {rows.map((r) => (
          <li
            key={r.team}
            className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(6rem,10rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-2"
          >
            <span className="truncate text-sm font-bold" title={r.team}>
              {r.team}
            </span>
            <span
              className="flex h-4 overflow-hidden rounded-sm"
              style={{ background: T.track }}
              role="img"
              aria-label={`${r.team}: won ${p(r.w, r.n)}%, drew ${p(r.d, r.n)}%, lost ${p(r.l, r.n)}%`}
            >
              <span
                title={`Won ${r.w} of ${r.n}`}
                style={{ width: `${(r.w / r.n) * 100}%`, background: T.a }}
              />
              <span
                title={`Drew ${r.d} of ${r.n}`}
                style={{ width: `${(r.d / r.n) * 100}%`, background: T.d }}
              />
              <span
                title={`Lost ${r.l} of ${r.n}`}
                style={{ width: `${(r.l / r.n) * 100}%`, background: T.bad }}
              />
            </span>
            <span
              className="whitespace-nowrap text-[11px] tabular-nums"
              style={{ fontFamily: T.mono }}
            >
              {p(r.w, r.n)}% W · {r.n} matches
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
