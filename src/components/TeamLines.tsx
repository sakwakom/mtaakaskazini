'use client'
/**
 * TeamLines.tsx
 * One line per team on a shared axis, with a chip for every team to hide or show it, and buttons:
 * Show all, Top 5, Bottom 3 and Hide all (ranked by each series' score, for example its average price
 * or its total). Lines join a team's points across gaps. Hover, tap or use the arrow keys to read the
 * visible teams at one point. Plain SVG that measures its own width.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { T, fmt } from '@/lib/chartTheme'

export type TLine = {
  name: string
  values: (number | null)[]
  notes?: (string | undefined)[]
  score: number
}
const COLORS = [
  '#2fbf5b',
  '#4aa8ff',
  '#ffc247',
  '#c084fc',
  '#ff7a90',
  '#5ad1c8',
  '#c9a227',
  '#9ae6b4',
  '#ff9f43',
  '#6c8cff',
  '#e056fd',
  '#95a5a6',
]
const PAD = { l: 54, r: 14, t: 12, b: 28 }
const nice = (v: number) => {
  if (v <= 0) return 1
  const p = 10 ** Math.floor(Math.log10(v))
  const f = v / p
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p
}
const btn = 'rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.08em]'

export function TeamLines({
  x,
  series,
  name,
  scoreLabel = 'average price',
  height = 300,
}: {
  x: string[]
  series: TLine[]
  name: string
  scoreLabel?: string
  height?: number
}) {
  const box = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(680)
  const [off, setOff] = useState<string[]>([])
  const [active, setActive] = useState<number | null>(null)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(el)
    setW(Math.round(el.getBoundingClientRect().width) || 680)
    return () => ro.disconnect()
  }, [])
  const ranked = useMemo(
    () => [...series].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
    [series],
  )
  const color = (n: string) => COLORS[series.findIndex((s) => s.name === n) % COLORS.length]
  const only = (names: string[]) =>
    setOff(series.map((s) => s.name).filter((n) => !names.includes(n)))
  const live = series.filter((s) => !off.includes(s.name))
  if (!x.length || !series.length)
    return <p className="text-sm">Not enough data yet to draw this.</p>

  const W = Math.max(300, w),
    iw = W - PAD.l - PAD.r,
    ih = height - PAD.t - PAD.b,
    n = x.length
  const top = nice(
    Math.max(0, ...live.flatMap((s) => s.values.filter((v): v is number => v !== null))) || 1,
  )
  const px = (i: number) => PAD.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw)
  const py = (v: number) => PAD.t + ih - (v / top) * ih
  const step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 80))))
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setActive(
      n <= 1
        ? 0
        : Math.min(n - 1, Math.max(0, Math.round(((e.clientX - r.left - PAD.l) / iw) * (n - 1)))),
    )
  }
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'ArrowRight') setActive((a) => Math.min(n - 1, (a ?? -1) + 1))
    else if (e.key === 'ArrowLeft') setActive((a) => Math.max(0, (a ?? n) - 1))
    else if (e.key === 'Escape') setActive(null)
    else return
    e.preventDefault()
  }
  const here =
    active === null
      ? []
      : live
          .map((s) => ({ s, v: s.values[active] }))
          .filter((o): o is { s: TLine; v: number } => o.v !== null && o.v !== undefined)
          .sort((a, b) => b.v - a.v)
  const flip = active !== null && px(active) > W / 2

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-2">
        {(
          [
            ['Show all', () => setOff([])],
            ['Top 5', () => only(ranked.slice(0, 5).map((s) => s.name))],
            ['Bottom 3', () => only(ranked.slice(-3).map((s) => s.name))],
            ['Hide all', () => setOff(series.map((s) => s.name))],
          ] as [string, () => void][]
        ).map(([l, f]) => (
          <button
            key={l}
            type="button"
            onClick={f}
            className={btn}
            style={{ borderColor: T.strong, color: T.text, fontFamily: T.mono }}
          >
            {l}
          </button>
        ))}
        <span className="self-center text-[11px]" style={{ color: T.text3 }}>
          Top and bottom are ranked by {scoreLabel}.
        </span>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {ranked.map((s) => {
          const hidden = off.includes(s.name)
          return (
            <button
              key={s.name}
              type="button"
              aria-pressed={!hidden}
              onClick={() =>
                setOff((o) => (hidden ? o.filter((k) => k !== s.name) : [...o, s.name]))
              }
              className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
              style={{
                borderColor: hidden ? T.border : color(s.name),
                color: hidden ? T.text3 : T.text,
                opacity: hidden ? 0.6 : 1,
              }}
            >
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ background: hidden ? T.strong : color(s.name) }}
              />
              {s.name}
            </button>
          )
        })}
      </div>
      <div ref={box} className="relative w-full">
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={name}
          tabIndex={0}
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setActive(null)}
          onKeyDown={key}
          onBlur={() => setActive(null)}
          className="block touch-pan-y outline-none"
        >
          {[0, 1, 2, 3, 4].map((k) => {
            const y = PAD.t + ih - (ih * k) / 4
            return (
              <g key={k}>
                <line
                  x1={PAD.l}
                  x2={W - PAD.r}
                  y1={y}
                  y2={y}
                  strokeDasharray="2 4"
                  style={{ stroke: T.grid }}
                />
                <text
                  x={PAD.l - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="10"
                  style={{ fill: T.text3, fontFamily: T.mono }}
                >
                  {fmt((top * k) / 4)}
                </text>
              </g>
            )
          })}
          {x.map((l, i) =>
            i % step === 0 ? (
              <text
                key={i}
                x={px(i)}
                y={height - 8}
                textAnchor="middle"
                fontSize="10"
                style={{ fill: T.text3, fontFamily: T.mono }}
              >
                {l.replace('Home match ', '#').replace('Match ', '#')}
              </text>
            ) : null,
          )}
          {active !== null && (
            <line
              x1={px(active)}
              x2={px(active)}
              y1={PAD.t}
              y2={PAD.t + ih}
              style={{ stroke: T.strong }}
            />
          )}
          {live.map((s) => {
            const pts = s.values
              .map((v, i) => (v === null ? null : ([px(i), py(v)] as [number, number])))
              .filter((p): p is [number, number] => p !== null)
            return (
              <g key={s.name}>
                {pts.length > 1 && (
                  <polyline
                    points={pts.map((p) => p.join(',')).join(' ')}
                    fill="none"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    style={{ stroke: color(s.name) }}
                  />
                )}
                {pts.map((p, k) => (
                  <circle
                    key={k}
                    cx={p[0]}
                    cy={p[1]}
                    r={active !== null && Math.abs(p[0] - px(active)) < 1 ? 5 : 3}
                    style={{ fill: color(s.name), stroke: T.field, strokeWidth: 1.5 }}
                  />
                ))}
              </g>
            )
          })}
        </svg>
        {active !== null && here.length > 0 && (
          <div
            className="pointer-events-none absolute z-10 max-w-[16rem] rounded border px-3 py-2 text-xs shadow-lg"
            style={{
              top: PAD.t,
              left: flip ? undefined : px(active) + 12,
              right: flip ? W - px(active) + 12 : undefined,
              background: T.raised,
              borderColor: T.strong,
              color: T.text,
            }}
          >
            <p
              className="mb-1 text-[10px] uppercase tracking-[0.08em]"
              style={{ color: T.text3, fontFamily: T.mono }}
            >
              {x[active]}
            </p>
            {here.slice(0, 10).map(({ s, v }) => (
              <p key={s.name} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: color(s.name) }}
                />
                <span className="truncate">{s.name}</span>
                <strong className="ml-auto tabular-nums" style={{ fontFamily: T.mono }}>
                  {fmt(v)}
                </strong>
              </p>
            ))}
            {here.length > 10 && <p style={{ color: T.text3 }}>and {here.length - 10} more</p>}
            {here.length === 1 && here[0].s.notes?.[active] && (
              <p className="mt-1" style={{ color: T.text2 }}>
                {here[0].s.notes[active]}
              </p>
            )}
          </div>
        )}
      </div>
      <p className="mt-2 text-[12px]" style={{ color: T.text3 }}>
        Click a team chip to hide or show it. Hover, tap, or use the arrow keys on the chart to
        compare teams at one point.
      </p>
    </div>
  )
}
