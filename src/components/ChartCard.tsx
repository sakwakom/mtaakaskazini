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
    <div id={id} className="relative border-t border-dotted border-white/15 pt-8 mt-12 mb-16">
      {/* Header */}
      <div className="mb-6">
        {kicker && (
          <div className="type-mono text-[#83c68e] flex items-center gap-2 mb-3">
            <span className="block w-4 h-[2px] bg-[#83c68e]" />
            {kicker}
          </div>
        )}

        <h3 className="type-title text-white mb-2">{title}</h3>

        <p className="type-mono text-white/50 normal-case tracking-normal">
          <span className="text-white/80 normal-case">What this shows:</span> {what}{' '}
          <span className="text-white/80 normal-case">How to read it:</span> {how}
        </p>
      </div>

      {/* Quick read */}
      {quick && (
        <div className="border-l-2 border-[#83c68e] pl-4 mb-8">
          <p className="type-body text-white/90 leading-snug">{quick}</p>
        </div>
      )}

      {/* Chart area */}
      <div className="w-full">
        {rows && rows.length > 0 ? (
          asLine ? (
            <LineChart
              x={rows.map((r) => r.label)}
              series={[{ name: title, values: rows.map((r) => r.value) }]}
              notes={rows.map((r) => r.note)}
              unit={unit}
              name={title}
            />
          ) : (
            <BarChart rows={rows} unit={unit} max={max} name={title} />
          )
        ) : children ? (
          children
        ) : (
          <p className="type-mono text-white/40">{empty}</p>
        )}
      </div>
    </div>
  )
}
