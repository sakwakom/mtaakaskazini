'use client'

import { useMemo, useState } from 'react'
import { INSTRUMENTS, usd, type CapitalInstrument, type RaiseRow } from '@/lib/raises'
import { ChartPopup } from '@/components/ChartPopup'

type InstrumentSummary = {
  value: CapitalInstrument
  label: string
  color: string
  deals: number
  undisclosedDeals: number
  total: number
}

export function InstrumentChart({ rows }: { rows: RaiseRow[] }) {
  const [selected, setSelected] = useState<InstrumentSummary | null>(null)

  const summary = useMemo<InstrumentSummary[]>(() => {
    return INSTRUMENTS.map((inst) => {
      const matching = rows.filter((r) => r.instrument === inst.value)
      const undisclosedDeals = matching.filter((r) => r.hideAmount).length
      const total = matching.reduce((sum, r) => sum + (r.hideAmount ? 0 : Number(r.amount) || 0), 0)
      return {
        value: inst.value,
        label: inst.label,
        color: inst.color,
        deals: matching.length,
        undisclosedDeals,
        total,
      }
    })
  }, [rows])

  const maxTotal = Math.max(1, ...summary.map((s) => s.total))

  return (
    <div className="rounded-[12px] border border-white/15 bg-white/[0.03] p-4 shadow-card">
      <div className="grid gap-3 sm:grid-cols-3">
        {summary.map((item) => {
          const pct = Math.round((item.total / maxTotal) * 100)
          const active = selected?.value === item.value
          const onlyUndisclosed = item.deals > 0 && item.total === 0 && item.undisclosedDeals > 0
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setSelected(item)}
              className={`flex min-h-11 flex-col justify-between rounded-[8px] border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#83c68e] ${
                active
                  ? 'border-[#83c68e] bg-white/10'
                  : 'border-white/15 bg-white/[0.02] hover:border-white/30'
              }`}
            >
              <span className="flex items-center justify-between gap-2 font-mono text-xs uppercase tracking-wider text-white">
                <span className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3 w-3 rounded-[4px]"
                    style={{ background: item.color }}
                  />
                  {item.label}
                </span>
                <span>{item.deals} deals</span>
              </span>

              <span className="mt-2 flex flex-wrap items-center gap-2">
                <span className="font-mono text-xl font-bold tabular-nums text-white">
                  {usd(item.total)}
                </span>
                {(onlyUndisclosed || item.undisclosedDeals > 0) && (
                  <span className="rounded-[4px] border border-amber-400/70 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                    {item.undisclosedDeals} Undisclosed
                  </span>
                )}
              </span>

              <span className="mt-2 block h-2 w-full rounded-[4px] bg-white/10">
                <span
                  className="block h-2 rounded-[4px]"
                  style={{ width: `${pct}%`, background: item.color }}
                />
              </span>
            </button>
          )
        })}
      </div>

      {selected && (
        <ChartPopup
          title={`${selected.label} instrument breakdown`}
          onCloseAction={() => setSelected(null)}
        >
          <p className="font-mono text-lg font-bold text-white">{usd(selected.total)}</p>
          <p className="mt-1 text-xs text-white/75">
            {selected.deals} total raise{selected.deals === 1 ? '' : 's'}
            {selected.undisclosedDeals > 0
              ? ` · ${selected.undisclosedDeals} Amount undisclosed ($0 in totals)`
              : ''}
          </p>
        </ChartPopup>
      )}
    </div>
  )
}
