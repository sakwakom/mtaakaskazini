'use client'
/**
 * Heatmap.tsx
 * A full-width grid heatmap for appointments or density.
 */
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
    if (t > 0.75) return 'bg-[#002d04] text-white dark:bg-emerald-600'
    if (t > 0.5) return 'bg-[#1a7f2e] text-white dark:bg-emerald-500'
    if (t > 0.25) return 'bg-[#9fd0a3] text-[#002d04] dark:bg-emerald-800 dark:text-emerald-100'
    return 'bg-[#eef2ee] text-[#5b6b5d] dark:bg-emerald-950/50 dark:text-emerald-300'
  }

  return (
    <div className="w-full overflow-x-auto pb-4">
      <table className="w-full min-w-[34rem] border-collapse text-sm" aria-label={name}>
        <thead>
          <tr>
            <th className="p-2"></th>
            {cols.map((c) => (
              <th
                key={c}
                className="p-2 text-center text-[10px] font-bold uppercase tracking-widest text-neutral-500"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r}>
              <th className="whitespace-nowrap p-2 text-left text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                {r}
              </th>
              {cols.map((c, ci) => {
                const v = values[ri]?.[ci] ?? 0
                return (
                  <td key={c} className="group relative p-0.5 text-center cursor-default">
                    <span
                      className={`block rounded-sm px-2 py-2 font-semibold tabular-nums transition-transform group-hover:scale-110 ${getColor(v)}`}
                    >
                      {v > 0 ? v : ''}
                    </span>
                    {v > 0 && (
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900 px-2 py-1 text-xs font-medium text-white shadow-lg group-hover:block dark:bg-white dark:text-black">
                        {r}, {c}: {v} {unit}
                      </div>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
