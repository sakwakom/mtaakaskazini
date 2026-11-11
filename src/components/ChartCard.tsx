/**
 * ChartCard.tsx
 * The one panel every analysis chart uses, in the Kaskazini Intel dashboard style: a small mono
 * kicker (Ranking, Trend or Table), the title in the display font, "What this shows", "How to read
 * it", a highlighted "Quick read" sentence, then the chart and any table passed as children.
 */
import type { ReactNode } from 'react'
import { BarChart, type Bar } from '@/components/BarChart'
import { LineChart } from '@/components/LineChart'

export type { Bar }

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
      className="mb-6 scroll-mt-4 rounded-sm border border-rule bg-paper p-4 shadow-sm md:p-6"
    >
      <p className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-neutral-500">
        {kicker ?? (asLine ? 'Trend' : rows ? 'Ranking' : 'Table')}
      </p>

      <h2 className="headline mb-3 text-2xl leading-tight text-text md:text-3xl">{title}</h2>

      <div className="mb-4 space-y-1.5 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-300">
        <p>
          <strong className="font-bold text-text">What this shows:</strong> {what}
        </p>
        <p>
          <strong className="font-bold text-text">How to read it:</strong> {how}
        </p>
      </div>

      {quick && (
        <p className="mb-5 rounded-sm border-l-4 border-accent bg-blue-50 px-4 py-2 text-[13px] font-bold text-blue-900 dark:bg-blue-900/20 dark:text-blue-100">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-widest text-accent">
            Quick read
          </span>
          {quick}
        </p>
      )}

      {rows &&
        (rows.length === 0 ? (
          <p className="py-4 text-sm text-neutral-500">{empty}</p>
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
