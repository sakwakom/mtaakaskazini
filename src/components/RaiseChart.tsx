/**
 * RaiseChart.tsx (client component)
 * One line chart per niche. Disclosed raises contribute to numeric totals and height;
 * undisclosed raises (hideAmount: true) contribute $0 and render a distinct "Undisclosed"
 * diamond marker, opening a floating ChartPopup on click/focus.
 */
'use client'

import { useMemo, useState } from 'react'
import { usd, usdShort, type RaiseRow } from '@/lib/raises'
import { ChartPopup } from './ChartPopup'
import { RaiseDetails } from './RaiseDetails'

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
const DAY = 86_400_000
const tick = (t: number) =>
  new Date(t).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })

function niceCeil(v: number) {
  if (v <= 0) return 1000
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

const effectiveAmount = (r: RaiseRow) => (r.hideAmount ? 0 : Number(r.amount) || 0)

type Series = {
  key: string
  name: string
  total: number
  undisclosedCount: number
  points: RaiseRow[]
}

export function NicheRaiseChart({ rows }: { rows: RaiseRow[] }) {
  const [sel, setSel] = useState<string | null>(null)
  const [pick, setPick] = useState<RaiseRow | null>(null)

  const series = useMemo(() => {
    const m = new Map<string, Series>()
    for (const r of [...rows].sort((a, b) => a.t - b.t)) {
      const key = r.startup.trim().toLowerCase()
      const amt = effectiveAmount(r)
      const s = m.get(key) ?? {
        key,
        name: r.startup.trim(),
        total: 0,
        undisclosedCount: 0,
        points: [],
      }
      s.total += amt
      if (r.hideAmount) s.undisclosedCount++
      s.points.push(r)
      m.set(key, s)
    }
    return [...m.values()].sort((a, b) => b.total - a.total || b.points.length - a.points.length)
  }, [rows])

  if (series.length === 0) return <p className="kicker text-neutral-500">No raises reported yet.</p>

  const W = 700,
    H = 320,
    L = 56,
    R = 16,
    T = 16,
    B = 36
  let tMin = Math.min(...rows.map((r) => r.t))
  let tMax = Math.max(...rows.map((r) => r.t))
  if (tMin === tMax) {
    tMin -= 15 * DAY
    tMax += 15 * DAY
  } else {
    const pad = (tMax - tMin) * 0.03
    tMin -= pad
    tMax += pad
  }
  const yMax = niceCeil(Math.max(...rows.map(effectiveAmount)))
  const x = (t: number) => L + ((t - tMin) / (tMax - tMin)) * (W - L - R)
  const y = (v: number) => T + (1 - v / yMax) * (H - T - B)
  const yTicks = [0, 1, 2, 3, 4].map((i) => (yMax / 4) * i)
  const xTicks = [0, 1, 2, 3].map((i) => tMin + ((tMax - tMin) / 3) * i)
  const grand = series.reduce((a, s) => a + s.total, 0)
  const undisclosedTotalCount = rows.filter((r) => r.hideAmount).length
  const maxTotal = Math.max(1, series[0].total)

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <p className="kicker text-neutral-500">
          {usdShort(grand)} disclosed · {rows.length} raise{rows.length === 1 ? '' : 's'} ·{' '}
          {series.length} startup{series.length === 1 ? '' : 's'}
        </p>
        {undisclosedTotalCount > 0 && (
          <span className="kicker rounded-[4px] border border-amber-400/70 bg-amber-500/15 px-2 py-0.5 text-amber-300">
            {undisclosedTotalCount} Undisclosed ($0)
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="rounded-[12px] border border-rule bg-white/[0.02] p-3 shadow-card">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full"
            role="group"
            aria-label="Raises by date. Circles show disclosed amounts; diamonds show undisclosed amounts."
          >
            {yTicks.map((v) => (
              <g key={v}>
                <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="currentColor" opacity="0.15" />
                <text
                  x={L - 6}
                  y={y(v) + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="currentColor"
                  opacity="0.6"
                >
                  {usdShort(v)}
                </text>
              </g>
            ))}
            {xTicks.map((t) => (
              <text
                key={t}
                x={x(t)}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
                opacity="0.6"
              >
                {tick(t)}
              </text>
            ))}

            {series.map((s, i) => {
              const color = COLORS[i % COLORS.length]
              const dim = sel !== null && sel !== s.key
              const disclosedPts = s.points.filter((p) => !p.hideAmount)
              return (
                <g key={s.key} opacity={dim ? 0.15 : 1}>
                  {disclosedPts.length > 1 && (
                    <polyline
                      points={disclosedPts
                        .map((p) => `${x(p.t)},${y(effectiveAmount(p))}`)
                        .join(' ')}
                      fill="none"
                      stroke={color}
                      strokeWidth={sel === s.key ? 3 : 1.75}
                      strokeDasharray={i >= COLORS.length ? '5 4' : undefined}
                    />
                  )}
                  {s.points.map((p) => {
                    const on = pick?.id === p.id
                    const cx = x(p.t)
                    const cy = p.hideAmount ? y(0) - 8 : y(effectiveAmount(p))
                    const labelText = p.hideAmount
                      ? `${s.name}, Undisclosed amount, ${tick(p.t)}. Open details popup.`
                      : `${s.name}, ${usd(effectiveAmount(p))}, ${tick(p.t)}. Open details popup.`
                    return (
                      <g
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        aria-label={labelText}
                        onClick={() => setPick(p)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setPick(p)
                          }
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <circle cx={cx} cy={cy} r={14} fill="transparent" />
                        {p.hideAmount ? (
                          <polygon
                            points={`${cx},${cy - (on ? 8 : 6)} ${cx + (on ? 8 : 6)},${cy} ${cx},${cy + (on ? 8 : 6)} ${cx - (on ? 8 : 6)},${cy}`}
                            fill="#fbbf24"
                            stroke="#101a14"
                            strokeWidth={on ? 2 : 1}
                          />
                        ) : (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={on ? 8 : 5}
                            fill={color}
                            stroke="currentColor"
                            strokeWidth={on ? 2 : 0}
                          />
                        )}
                      </g>
                    )
                  })}
                </g>
              )
            })}
          </svg>
        </div>

        <aside className="rounded-[12px] border border-rule bg-white/[0.02] p-3 shadow-card">
          <h4 className="kicker mb-2 border-b border-ink pb-1">Total raised by startup</h4>
          <ul className="max-h-[360px] overflow-y-auto pr-1">
            {series.map((s, i) => (
              <li key={s.key}>
                <button
                  type="button"
                  onClick={() => setSel(sel === s.key ? null : s.key)}
                  aria-pressed={sel === s.key}
                  className={`min-h-11 w-full rounded-[4px] border-b border-rule px-2 py-2 text-left ${
                    sel === s.key ? 'bg-white/10' : ''
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <span
                      className="h-3 w-3 shrink-0 rounded-[4px]"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    <span className="flex-1 truncate">
                      {s.name} <span className="kicker text-neutral-500">({s.points.length})</span>
                      {s.undisclosedCount > 0 && (
                        <span className="ml-1 rounded-[4px] border border-amber-400/60 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                          Undisclosed
                        </span>
                      )}
                    </span>
                    <strong className="whitespace-nowrap">{usdShort(s.total)}</strong>
                  </span>
                  <span className="mt-1 block h-2 rounded-[4px] bg-white/10">
                    <span
                      className="block h-2 rounded-[4px]"
                      style={{
                        width: `${(s.total / maxTotal) * 100}%`,
                        background: COLORS[i % COLORS.length],
                      }}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {pick && (
        <ChartPopup title={`${pick.startup} raise details`} onCloseAction={() => setPick(null)}>
          <RaiseDetails row={pick} />
        </ChartPopup>
      )}
    </div>
  )
}
