/**
 * TierRanges.tsx
 * What each team charges, for Regular, VIP and VVIP: a floating bar from the lowest to the highest
 * price with a marker at the most common price. A team with no tickets of a tier shows a plain note
 * ("No VIP tickets recorded"). Server component.
 */
import { T } from '@/lib/chartTheme'

type R = { min: number; max: number; mode: number; n: number } | null
export type TierRow = { team: string; regular: R; vip: R; vvip: R }
const TIERS = [
  ['regular', 'Regular', T.a],
  ['vip', 'VIP', T.d],
  ['vvip', 'VVIP', T.c],
] as const

export function TierRanges({ rows }: { rows: TierRow[] }) {
  const top = Math.max(1, ...rows.flatMap((r) => TIERS.map(([k]) => r[k]?.max ?? 0)))
  return (
    <div>
      <p className="mb-3 flex flex-wrap gap-4 text-xs">
        {TIERS.map(([, l, c]) => (
          <span key={l} className="flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-5 rounded-sm"
              style={{ background: c }}
            />
            {l}
          </span>
        ))}
        <span style={{ color: T.text3 }}>The thin line on a bar is the most common price.</span>
      </p>
      <ol className="space-y-4">
        {rows.map((r) => (
          <li key={r.team}>
            <strong className="mb-1 block text-sm">{r.team}</strong>
            <div className="space-y-1.5">
              {TIERS.map(([k, l, c]) => {
                const v = r[k]
                return v ? (
                  <div key={k} className="grid grid-cols-[3.5rem_minmax(0,1fr)] sm:grid-cols-[3.5rem_1fr_auto] items-center gap-x-2 gap-y-1">
                    <span className="text-[11px]" style={{ color: T.text2, fontFamily: T.mono }}>
                      {l}
                    </span>
                    <div
                      className="relative h-2.5 rounded-sm"
                      style={{ background: T.track }}
                      role="img"
                      aria-label={`${r.team} ${l}: lowest ${v.min}, highest ${v.max}, most common ${v.mode}`}
                    >
                      <div
                        className="absolute h-2.5 rounded-sm"
                        style={{
                          left: `${(v.min / top) * 100}%`,
                          width: `${Math.max(1, ((v.max - v.min) / top) * 100)}%`,
                          background: c,
                        }}
                      />
                      <div
                        className="absolute -top-0.5 h-3.5 w-0.5"
                        style={{ left: `${(v.mode / top) * 100}%`, background: T.text }}
                      />
                    </div>
                    <span
                      className="col-span-2 sm:col-span-1 text-[11px] tabular-nums sm:whitespace-nowrap"
                      style={{ fontFamily: T.mono }}
                    >
                      {v.min.toLocaleString('en-US')} to {v.max.toLocaleString('en-US')} ·{' '}
                      {v.mode.toLocaleString('en-US')}
                    </span>
                  </div>
                ) : (
                  <div key={k} className="grid grid-cols-[3.5rem_1fr] items-center gap-2">
                    <span className="text-[11px]" style={{ color: T.text3, fontFamily: T.mono }}>
                      {l}
                    </span>
                    <span className="text-xs italic" style={{ color: T.text3 }}>
                      No {l} tickets recorded
                    </span>
                  </div>
                )
              })}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
