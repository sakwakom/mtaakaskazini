/**
 * ChartCard.tsx
 * The one panel every analysis chart uses, in the Kaskazini Intel dashboard style: a small mono
 * kicker (Ranking, Trend or Table), the title in the display font, "What this shows", "How to read
 * it", a highlighted "Quick read" sentence, then the chart and any table passed as children. Give
 * it `rows` for an interactive ranking (BarChart), add `asLine` to draw the same rows as an
 * interactive line chart (rows must then be in time order), or leave `rows` out for a table-only
 * card. Percent charts (unit "%") scale to 100. Server component; the charts are client components.
 */
import type { ReactNode } from 'react'
import { BarChart, type Bar } from '@/components/BarChart'
import { LineChart } from '@/components/LineChart'
import { T } from '@/lib/chartTheme'

export type { Bar }

const label = 'text-[10px] font-semibold uppercase tracking-[0.08em]'

export function ChartCard({
  id,
  title,
  what,
  how,
  quick,
  rows,
  unit = '',
  max = 10,
  asLine = false,
  kicker,
  empty = 'Not enough data yet to draw this.',
  children,
}: {
  id?: string
  title: string
  what: string
  how: string
  quick?: string
  rows?: Bar[]
  unit?: string
  max?: number
  asLine?: boolean
  kicker?: string
  empty?: string
  children?: ReactNode
}) {
  return (
    <section
      id={id}
      className="mb-4 scroll-mt-4 rounded-md border p-3 md:p-4"
      style={{ background: T.field, borderColor: T.border, color: T.text }}
    >
      <p className={`mb-1 ${label}`} style={{ color: T.text3, fontFamily: T.mono }}>
        {kicker ?? (asLine ? 'Trend' : rows ? 'Ranking' : 'Table')}
      </p>
      <h2 className="headline mb-1 text-xl leading-tight">{title}</h2>
      <p className="mb-1 text-[12.5px] leading-snug" style={{ color: T.text2 }}>
        <strong style={{ color: T.text }}>What this shows:</strong> {what}
      </p>
      <p className="mb-2 text-[12px] leading-snug" style={{ color: T.text2 }}>
        <strong style={{ color: T.text }}>How to read it:</strong> {how}
      </p>
      {quick && (
        <p
          className="mb-3 rounded border-l-4 px-3 py-1.5 text-[13px] font-bold"
          style={{ borderColor: T.hot, background: T.raised }}
        >
          <span className={`mr-2 ${label}`} style={{ color: T.hot, fontFamily: T.mono }}>
            Quick read
          </span>
          {quick}
        </p>
      )}
      {rows &&
        (rows.length === 0 ? (
          <p className="text-sm" style={{ color: T.text3 }}>
            {empty}
          </p>
        ) : asLine ? (
          <LineChart
            name={title}
            x={rows.map((r) => r.label)}
            series={[{ name: title, values: rows.map((r) => r.value) }]}
            notes={rows.map((r) => r.note)}
            unit={unit}
          />
        ) : (
          <BarChart name={title} rows={rows} unit={unit} max={max} />
        ))}
      {children}
    </section>
  )
}
