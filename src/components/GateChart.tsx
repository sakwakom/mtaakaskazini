'use client'
import { useState } from 'react'

export type Point = { t: number; date: string; opponent: string; amount: number }
export type ClubSeries = { name: string; total: number; points: Point[] }

const COLORS = [
  '#0a7cff',
  '#e63946',
  '#2a9d8f',
  '#f4a261',
  '#6a4c93',
  '#1d3557',
  '#8d6e63',
  '#00897b',
  '#c2185b',
  '#7cb342',
]
const kes = (n: number) => `KES ${n.toLocaleString('en-KE')}`
const short = (n: number) =>
  n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : String(n)
const day = (v: string | number) =>
  new Date(v).toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Nairobi',
  })

function niceCeil(v: number) {
  if (v <= 0) return 1000
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

export function GateChart({ series }: { series: ClubSeries[] }) {
  const [sel, setSel] = useState<string | null>(null)
  const [tip, setTip] = useState<{ club: string; p: Point } | null>(null)

  if (series.length === 0)
    return <p className="kicker text-neutral-500">No gate reports yet for this level.</p>

  const W = 700,
    H = 320,
    L = 52,
    R = 16,
    T = 16,
    B = 36
  const all = series.flatMap((s) => s.points)
  let tMin = Math.min(...all.map((p) => p.t))
  let tMax = Math.max(...all.map((p) => p.t))
  if (tMin === tMax) {
    tMin -= 86400000
    tMax += 86400000
  }
  const yMax = niceCeil(Math.max(...all.map((p) => p.amount)))
  const x = (t: number) => L + ((t - tMin) / (tMax - tMin)) * (W - L - R)
  const y = (v: number) => T + (1 - v / yMax) * (H - T - B)
  const yTicks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i)
  const xTicks = [0, 1, 2, 3].map((i) => tMin + ((tMax - tMin) / 3) * i)
  const leagueTotal = series.reduce((a, s) => a + s.total, 0)

  return (
    <div className="bg-paper border border-rule p-5 rounded-md shadow-sm transition-colors duration-300">
      <p className="kicker mb-3 text-neutral-500">
        League total {kes(leagueTotal)} from {all.length} reported game(s)
      </p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            role="img"
            aria-label="Gate collection by date"
          >
            {/* Gridlines and Y-axis labels */}
            {yTicks.map((v) => (
              <g key={v}>
                <line
                  x1={L}
                  x2={W - R}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="var(--color-rule)"
                  strokeDasharray="4 4"
                />
                <text
                  x={L - 6}
                  y={y(v) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--color-text-secondary)"
                  className="font-mono"
                >
                  {short(v)}
                </text>
              </g>
            ))}
            {/* X-axis labels */}
            {xTicks.map((t) => (
              <text
                key={t}
                x={x(t)}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fill="var(--color-text-secondary)"
                className="font-mono"
              >
                {day(t)}
              </text>
            ))}

            {/* Lines and Points */}
            {series.map((s, i) => {
              const color = COLORS[i % COLORS.length]
              const dim = sel && sel !== s.name
              const pathString = s.points.map((p) => `${x(p.t)},${y(p.amount)}`).join(' ')

              return (
                <g
                  key={s.name}
                  opacity={dim ? 0.15 : 1}
                  className="transition-opacity duration-300"
                >
                  <polyline
                    points={pathString}
                    fill="none"
                    stroke={color}
                    strokeWidth={sel === s.name ? 3 : 1.75}
                    strokeDasharray={i >= COLORS.length ? '5 4' : undefined}
                    className="animate-[draw_1s_ease-out_forwards]"
                    style={{ strokeDasharray: 1000, strokeDashoffset: 0 }}
                  />
                  {s.points.map((p, j) => (
                    <g
                      key={j}
                      onClick={() => setTip({ club: s.name, p })}
                      onMouseEnter={() => setTip({ club: s.name, p })}
                      style={{ cursor: 'pointer' }}
                    >
                      <circle cx={x(p.t)} cy={y(p.amount)} r={11} fill="transparent" />
                      <circle
                        cx={x(p.t)}
                        cy={y(p.amount)}
                        r={4}
                        fill={color}
                        className="transition-all hover:r-6"
                      />
                      <title>{`${s.name} v ${p.opponent}, ${day(p.date)}: ${kes(p.amount)}`}</title>
                    </g>
                  ))}
                </g>
              )
            })}
          </svg>

          <p className="kicker mt-2 min-h-[2.5rem] border-t border-rule pt-2">
            {tip ? (
              <>
                <strong className="text-text">{tip.club}</strong> v {tip.p.opponent} ·{' '}
                {day(tip.p.date)} ·{' '}
                <span className="text-accent font-bold">{kes(tip.p.amount)}</span>
              </>
            ) : (
              <span className="text-neutral-500">Tap or hover a point for the details.</span>
            )}
          </p>
        </div>

        <aside>
          <h4 className="kicker mb-2 border-b border-rule pb-1">Club totals</h4>
          <ul className="max-h-[320px] overflow-y-auto pr-1">
            {series.map((s, i) => (
              <li key={s.name}>
                <button
                  onClick={() => setSel(sel === s.name ? null : s.name)}
                  className={`flex w-full items-center gap-2 border-b border-rule py-2 text-left text-sm transition-colors ${sel === s.name ? 'bg-neutral-100 dark:bg-neutral-800' : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'}`}
                >
                  <span
                    className="h-3 w-3 shrink-0 rounded-sm"
                    style={{ background: COLORS[i % COLORS.length] }}
                  />
                  <span className="flex-1 truncate text-text">
                    {s.name}{' '}
                    <span className="kicker text-neutral-500 font-normal">({s.points.length})</span>
                  </span>
                  <strong className="whitespace-nowrap font-mono text-text">{kes(s.total)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}
