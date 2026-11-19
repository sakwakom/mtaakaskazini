'use client'
/**
 * LineChart.tsx
 * Pacer Dark Theme.
 */
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { SERIES, T, fmt } from '@/lib/chartTheme'

export type Line = { name: string; values: (number | null)[] }
type Pt = [number, number]
const PAD = { l: 48, r: 16, t: 14, b: 30 }

function niceMax(v: number) {
  if (v <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const f = v / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p
}

function curve(pts: Pt[]): string {
  const n = pts.length
  if (n === 0) return ''
  const f = (v: number) => v.toFixed(1)
  if (n === 1) return `M${f(pts[0][0])},${f(pts[0][1])}`
  const d: number[] = []
  for (let i = 0; i < n - 1; i++)
    d[i] = (pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0] || 1)
  const m: number[] = new Array(n)
  m[0] = d[0]
  m[n - 1] = d[n - 2]
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = 0
      m[i + 1] = 0
      continue
    }
    const a = m[i] / d[i]
    const b = m[i + 1] / d[i]
    const s = a * a + b * b
    if (s > 9) {
      const t = 3 / Math.sqrt(s)
      m[i] = t * a * d[i]
      m[i + 1] = t * b * d[i]
    }
  }
  let out = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < n - 1; i++) {
    const dx = (pts[i + 1][0] - pts[i][0]) / 3
    out += ` C${f(pts[i][0] + dx)},${f(pts[i][1] + m[i] * dx)} ${f(pts[i + 1][0] - dx)},${f(pts[i + 1][1] - m[i + 1] * dx)} ${f(pts[i + 1][0])},${f(pts[i + 1][1])}`
  }
  return out
}

export function LineChart({
  x,
  series,
  unit = '',
  notes,
  height = 240,
  name,
}: {
  x: string[]
  series: Line[]
  unit?: string
  notes?: (string | undefined)[]
  height?: number
  name: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hidden, setHidden] = useState<number[]>([])
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(el)
    setWidth(Math.round(el.getBoundingClientRect().width) || 640)
    return () => ro.disconnect()
  }, [])

  const n = x.length
  if (n === 0)
    return (
      <p className="font-mono text-[12px] text-white/40 uppercase">
        Not enough data yet to draw this.
      </p>
    )

  const W = Math.max(280, width)
  const iw = W - PAD.l - PAD.r
  const ih = height - PAD.t - PAD.b
  const live = series.map((s, i) => ({ s, i })).filter(({ i }) => !hidden.includes(i))
  const vals = live.flatMap(({ s }) => s.values.filter((v): v is number => v !== null))
  const top = niceMax(vals.length ? Math.max(...vals) : 1)
  const px = (i: number) => PAD.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw)
  const py = (v: number) => PAD.t + ih - (v / top) * ih
  const base = PAD.t + ih
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 72))))

  const runs = (vs: (number | null)[]): Pt[][] => {
    const out: Pt[][] = []
    let cur: Pt[] = []
    vs.forEach((v, i) => {
      if (v === null) {
        if (cur.length) out.push(cur)
        cur = []
      } else cur.push([px(i), py(v)])
    })
    if (cur.length) out.push(cur)
    return out
  }
  const path = (vs: (number | null)[]) => runs(vs).map(curve).join(' ')

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const rel = e.clientX - r.left - PAD.l
    setActive(n <= 1 ? 0 : Math.min(n - 1, Math.max(0, Math.round((rel / iw) * (n - 1)))))
  }
  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight') setActive((a) => Math.min(n - 1, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? n) - 1))
    else if (e.key === 'Home') setActive(0)
    else if (e.key === 'End') setActive(n - 1)
    else if (e.key === 'Escape') setActive(null)
    else return
    e.preventDefault()
  }

  const ax = active !== null ? px(active) : 0
  const flip = ax > W / 2
  const axis = (v: number) => `${fmt(v)}${unit === '%' ? '%' : ''}`

  return (
    <div>
      {series.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {series.map((s, i) => {
            const off = hidden.includes(i)
            return (
              <button
                key={s.name}
                type="button"
                aria-pressed={!off}
                onClick={() => setHidden((h) => (off ? h.filter((k) => k !== i) : [...h, i]))}
                className="flex items-center gap-2 border border-dotted border-white/30 bg-transparent px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                style={{ opacity: off ? 0.4 : 1 }}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ background: off ? 'rgba(255,255,255,0.2)' : SERIES[i % 4] }}
                />
                {s.name}
              </button>
            )
          })}
        </div>
      )}

      <div ref={box} className="relative w-full">
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={name}
          tabIndex={0}
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          className="block touch-pan-y outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#83c68e]"
        >
          <defs>
            {series.map((_, i) => (
              <linearGradient key={i} id={`${uid}g${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" style={{ stopColor: SERIES[i % 4], stopOpacity: 0.22 }} />
                <stop offset="100%" style={{ stopColor: SERIES[i % 4], stopOpacity: 0 }} />
              </linearGradient>
            ))}
          </defs>

          {[0, 1, 2, 3, 4].map((k) => {
            const y = base - (ih * k) / 4
            return (
              <g key={k}>
                <line
                  x1={PAD.l}
                  x2={W - PAD.r}
                  y1={y}
                  y2={y}
                  strokeDasharray="2 4"
                  style={{ stroke: 'rgba(255,255,255,0.1)' }}
                />
                <text
                  x={PAD.l - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  className="tabular-nums"
                  style={{ fill: 'rgba(255,255,255,0.4)', fontFamily: T.mono }}
                >
                  {axis((top * k) / 4)}
                </text>
              </g>
            )
          })}

          {x.map((label, i) =>
            i % step === 0 ? (
              <text
                key={i}
                x={px(i)}
                y={height - 9}
                textAnchor="middle"
                fontSize="10"
                style={{ fill: 'rgba(255,255,255,0.4)', fontFamily: T.mono }}
              >
                {label}
              </text>
            ) : null,
          )}

          {active !== null && (
            <line
              x1={ax}
              x2={ax}
              y1={PAD.t}
              y2={base}
              style={{ stroke: 'rgba(255,255,255,0.3)' }}
            />
          )}

          {live.map(({ s, i }) => {
            const c = SERIES[i % 4]
            const whole = s.values.every((v) => v !== null)
            return (
              <g key={s.name}>
                {whole && n > 1 && (
                  <path
                    d={`${path(s.values)} L${px(n - 1).toFixed(1)},${base} L${px(0).toFixed(1)},${base} Z`}
                    fill={`url(#${uid}g${i})`}
                  />
                )}
                <path
                  d={path(s.values)}
                  fill="none"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  pathLength={1}
                  className="ki-draw"
                  style={{ stroke: c }}
                />
                {s.values.map((v, k) =>
                  v === null ? null : (
                    <circle
                      key={k}
                      cx={px(k)}
                      cy={py(v)}
                      r={active === k ? 5 : 3}
                      strokeWidth="2"
                      style={{ fill: c, stroke: '#101a14' }}
                    />
                  ),
                )}
              </g>
            )
          })}
        </svg>

        {active !== null && (
          <div
            className="pointer-events-none absolute z-10 min-w-[9rem] border border-dotted border-white/30 bg-[#101a14] px-4 py-3 text-[12px] shadow-2xl"
            style={{
              top: PAD.t,
              left: flip ? undefined : ax + 12,
              right: flip ? W - ax + 12 : undefined,
            }}
          >
            <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-white/40">
              {x[active]}
            </p>
            {live.map(({ s, i }) => (
              <p key={s.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ background: SERIES[i % 4] }}
                />
                {series.length > 1 && <span className="text-white/60 font-sans">{s.name}</span>}
                <strong className="ml-auto font-mono tabular-nums text-white">
                  {s.values[active] === null ? '-' : `${fmt(s.values[active] as number)}${unit}`}
                </strong>
              </p>
            ))}
            {notes?.[active] && (
              <p className="mt-2 text-white/40 font-mono text-[11px]">{notes[active]}</p>
            )}
          </div>
        )}
      </div>

      <table className="sr-only" aria-label={name}>
        <thead>
          <tr>
            <th />
            {series.map((s) => (
              <th key={s.name}>{s.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {x.map((label, i) => (
            <tr key={label + i}>
              <th scope="row">{label}</th>
              {series.map((s) => (
                <td key={s.name}>{s.values[i] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-white/30">
        Hover, tap, or use the left and right arrow keys on the chart to read each point.
      </p>
    </div>
  )
}
