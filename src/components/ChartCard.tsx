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
      {/* 1. Header Area */}
      <div className="mb-6">
        {kicker && (
          <div className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-[#83c68e] flex items-center gap-2 mb-3">
            <span className="block w-4 h-[2px] bg-[#83c68e]" />
            {kicker}
          </div>
        )}

        <h3 className="font-sans text-[18px] font-semibold text-white mb-2">{title}</h3>

        <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">
          <span className="text-white/80">What this shows:</span> {what}{' '}
          <span className="text-white/80">How to read it:</span> {how}
        </p>
      </div>

      {/* 2. Quick Read */}
      {quick && (
        <div className="border-l-2 border-[#83c68e] pl-4 mb-8">
          <p className="font-sans text-[14px] text-white/90 leading-snug">{quick}</p>
        </div>
      )}

      {/* 3. The Chart Area (No boxes, just raw data on the canvas) */}
      <div className="w-full">
        {rows && rows.length > 0 ? (
          asLine ? (
            <LineChart
              name={title}
              x={rows.map((r) => r.label)}
              series={[{ name: title, values: rows.map((r) => r.value) }]}
              unit={unit}
            />
          ) : (
            <BarChart rows={rows} unit={unit} max={max} name={title} />
          )
        ) : children ? (
          children
        ) : (
          <p className="font-mono text-[12px] text-white/40 uppercase">{empty}</p>
        )}
      </div>
    </div>
  )
}
