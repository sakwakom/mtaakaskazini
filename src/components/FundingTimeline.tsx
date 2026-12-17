/**
 * FundingTimeline.tsx
 * Funding history bars by year (disclosed amounts only; undisclosed raises contribute $0 and show
 * an "Undisclosed" marker/badge), with a dashed Founded marker and round list.
 */
import { T } from '@/lib/chartTheme'
import { ROUNDS, usdShort } from '@/lib/raises'

export type Round = {
  id: number
  t: number
  amount: number
  hideAmount?: boolean
  round: string
  investors: { name: string; lead: boolean }[]
  sourceLabel?: string
  sourceUrl?: string
}

const W = 640,
  H = 200,
  L = 52,
  B = 26,
  TOP = 10

export function FundingTimeline({ rounds, founded }: { rounds: Round[]; founded?: number | null }) {
  const by = new Map<number, number>()
  const undisclosedByYear = new Map<number, number>()

  for (const r of rounds) {
    const y = new Date(r.t).getUTCFullYear()
    if (r.hideAmount) {
      undisclosedByYear.set(y, (undisclosedByYear.get(y) ?? 0) + 1)
    } else {
      by.set(y, (by.get(y) ?? 0) + (Number(r.amount) || 0))
    }
  }

  const years = [...by.keys(), ...undisclosedByYear.keys(), ...(founded ? [founded] : [])]
  const y0 = years.length ? Math.min(...years) : new Date().getUTCFullYear()
  const y1 = years.length ? Math.max(...years) : y0
  const span = Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i)
  const max = Math.max(1, ...by.values())
  const step = (W - L) / Math.max(1, span.length)
  const x = (y: number) => L + step * (y - y0 + 0.5)
  const h = (v: number) => ((H - B - TOP) * v) / max
  const label = (v: string) => ROUNDS.find((r) => r.value === v)?.label ?? v
  const txt = { fill: T.text3, fontFamily: T.mono } as const

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="Funding raised per year with markers for undisclosed raises"
      >
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <line
              x1={L}
              x2={W}
              y1={H - B - (h(max) * i) / 2}
              y2={H - B - (h(max) * i) / 2}
              strokeDasharray="2 4"
              style={{ stroke: T.grid }}
            />
            <text
              x={L - 6}
              y={H - B - (h(max) * i) / 2 + 3}
              textAnchor="end"
              fontSize="10"
              style={txt}
            >
              {usdShort((max * i) / 2)}
            </text>
          </g>
        ))}
        {span.map((y) => (
          <text key={y} x={x(y)} y={H - 8} textAnchor="middle" fontSize="10" style={txt}>
            {y}
          </text>
        ))}
        {founded && (
          <g>
            <line
              x1={x(founded)}
              x2={x(founded)}
              y1={TOP}
              y2={H - B}
              strokeDasharray="4 3"
              style={{ stroke: T.d }}
            />
            <text
              x={x(founded) + 4}
              y={TOP + 8}
              fontSize="10"
              style={{ fill: T.d, fontFamily: T.mono }}
            >
              Founded
            </text>
          </g>
        )}
        {[...by.entries()].map(([y, v]) => (
          <rect
            key={y}
            x={x(y) - step * 0.2}
            y={H - B - h(v)}
            width={step * 0.4}
            height={h(v)}
            rx="4"
            style={{ fill: T.a }}
          >
            <title>{`${y}: ${usdShort(v)}`}</title>
          </rect>
        ))}
        {[...undisclosedByYear.entries()].map(([y, count]) => {
          const cx = x(y)
          const cy = H - B - 8
          return (
            <g key={`undisclosed-${y}`}>
              <polygon
                points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                fill="#fbbf24"
                stroke="#101a14"
                strokeWidth="1"
              >
                <title>{`${y}: ${count} undisclosed raise(s) ($0 in totals)`}</title>
              </polygon>
            </g>
          )
        })}
      </svg>

      <ol className="mt-4">
        {[...rounds]
          .sort((a, b) => b.t - a.t)
          .map((r) => (
            <li
              key={r.id}
              className="grid grid-cols-1 gap-1.5 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:items-start sm:gap-3 border-t border-rule py-3 text-sm"
            >
              <span className="flex flex-wrap items-center gap-1">
                <span
                  className="w-fit rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{ background: T.raised, color: T.hot }}
                >
                  {label(r.round)}
                </span>
                {r.hideAmount && (
                  <span className="rounded-[4px] border border-amber-400/70 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    Undisclosed
                  </span>
                )}
              </span>
              <span>
                {r.investors.length ? (
                  r.investors.map((i, k) => (
                    <span key={k}>
                      {k ? ', ' : ''}
                      {i.name}
                      {i.lead && (
                        <span
                          className="ml-1 rounded-[4px] px-1 text-[10px]"
                          style={{ background: T.raised, color: T.hot }}
                        >
                          Lead
                        </span>
                      )}
                    </span>
                  ))
                ) : (
                  <span style={{ color: T.text3 }}>Investors not disclosed</span>
                )}
                {r.sourceUrl && (
                  <a
                    href={r.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 block text-xs underline"
                    style={{ color: T.text2 }}
                  >
                    {r.sourceLabel || 'Source'}
                  </a>
                )}
              </span>
              <span className="text-right">
                {r.hideAmount ? (
                  <strong
                    className="inline-block rounded-[4px] border border-amber-400/70 px-2 py-0.5 text-xs text-amber-300"
                    style={{ fontFamily: T.mono }}
                  >
                    Amount undisclosed
                  </strong>
                ) : (
                  <strong className="block tabular-nums" style={{ fontFamily: T.mono }}>
                    {usdShort(r.amount)}
                  </strong>
                )}
                <span className="text-xs" style={{ color: T.text3 }}>
                  {new Date(r.t).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    timeZone: 'UTC',
                  })}
                </span>
              </span>
            </li>
          ))}
      </ol>
    </div>
  )
}
