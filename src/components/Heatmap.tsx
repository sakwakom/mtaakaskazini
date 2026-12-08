'use client'

import { useState } from 'react'

export function Heatmap({
  rows,
  cols,
  values,
  name,
  unit = '',
}: {
  rows: string[]
  cols: string[]
  values: number[][]
  name: string
  unit?: string
}) {
  const max = Math.max(0, ...values.flat())

  const getColor = (v: number) => {
    if (v === 0) return 'bg-transparent'
    const t = max > 0 ? v / max : 0
    if (t > 0.75) return 'bg-[#83c68e] text-[#101a14]'
    if (t > 0.5) return 'bg-[#83c68e]/70 text-[#101a14]'
    if (t > 0.25) return 'bg-[#83c68e]/30 text-white'
    return 'bg-[#83c68e]/10 text-white/50'
  }

  return (
    <div className="w-full overflow-x-auto pb-4 border border-dotted border-white/15 bg-white/5 p-4">
      <table className="w-full border-collapse text-[13px]" aria-label={name}>
        <thead>
          <tr>
            <th className="p-2 text-left"></th>
            {cols.map((c) => (
              <th
                key={c}
                className="p-2 text-center font-mono text-[10px] uppercase tracking-widest text-white/40 border-b border-dotted border-white/15"
              >
                {c}
              </th>
            ))}
            <th className="p-2 text-center font-mono text-[10px] uppercase tracking-widest text-[#83c68e] border-b border-dotted border-white/15">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => {
            const rowTotal = values[ri]?.reduce((a, b) => a + b, 0) ?? 0
            return (
              <tr key={r}>
                <th className="whitespace-nowrap p-2 text-left font-mono text-[10px] uppercase tracking-widest text-white/40">
                  {r}
                </th>
                {cols.map((c, ci) => {
                  const v = values[ri]?.[ci] ?? 0
                  return (
                    <td key={c} className="group relative p-0.5 text-center cursor-default">
                      <span
                        className={`block rounded-sm px-2 py-2 font-mono font-semibold tabular-nums transition-transform group-hover:scale-110 ${getColor(v)}`}
                      >
                        {v > 0 ? v : ''}
                      </span>
                      {v > 0 && (
                        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden -translate-x-1/2 whitespace-nowrap border border-dotted border-white/30 bg-[#101a14] px-3 py-1.5 text-[11px] font-mono text-white shadow-float group-hover:block">
                          {r}, {c}: {v} {unit}
                        </div>
                      )}
                    </td>
                  )
                })}
                <td className="p-2 text-center font-mono font-bold text-white bg-white/5">
                  {rowTotal}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
