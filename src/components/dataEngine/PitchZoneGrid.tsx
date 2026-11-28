'use client'
import type { ZoneCounts } from '@/lib/dataEngine/compiler'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'

export function PitchZoneGrid({
  sportKind,
  title,
  zones,
  heatGrid,
  takeaway,
}: {
  sportKind: EngineSportKind
  title: string
  zones: ZoneCounts
  heatGrid?: number[][]
  takeaway?: string
}) {
  const rows =
    heatGrid && heatGrid.length > 0
      ? heatGrid
      : (() => {
          const xVals = [zones.thirds.own, zones.thirds.middle, zones.thirds.final]
          const yVals = [zones.flanks.left, zones.flanks.center, zones.flanks.right]
          const yTot = Math.max(1, yVals.reduce((s, v) => s + v, 0))
          return yVals.map((yv) => xVals.map((xv) => Math.round((xv * yv) / yTot)))
        })()

  const maxCell = Math.max(1, ...rows.flat())
  const cols = rows[0]?.length || 3

  return (
    <div className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">{title}</p>
        <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">
          {cols}×{rows.length} Grid · Deeper = More Ball
        </span>
      </div>
      <div
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        className="grid gap-1 rounded-sm border border-[#1f3b2c] bg-[#0b1115] p-2"
      >
        {rows.map((row, rIdx) =>
          row.map((val, cIdx) => {
            const alpha = val === 0 ? 0.08 : Math.min(0.9, 0.18 + (val / maxCell) * 0.72)
            return (
              <div
                key={`${rIdx}-${cIdx}`}
                style={{ backgroundColor: `rgba(131, 198, 142, ${alpha.toFixed(2)})` }}
                className="flex h-10 items-center justify-center rounded-sm border border-white/10 font-mono text-xs font-bold tabular-nums text-white"
              >
                {val}
              </div>
            )
          }),
        )}
      </div>
      {takeaway && <p className="text-xs text-white/75">{takeaway}</p>}
    </div>
  )
}
