'use client'
import { useState } from 'react'
import type { PassVector } from '@/lib/dataEngine/compiler'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'
import { scalePitchY } from '@/lib/dataEngine/pitchGeometry'
import { TacticalPitchSvg } from './TacticalPitchSvg'

export function PitchVectorMap({
  sportKind,
  vectors,
  homeName,
  awayName,
  takeaway,
  onSelectEvent,
}: {
  sportKind: EngineSportKind
  vectors: PassVector[]
  homeName: string
  awayName: string
  takeaway?: string
  onSelectEvent?: (eventUuid: string) => void
}) {
  const [sideFilter, setSideFilter] = useState<'all' | 'home' | 'away'>('all')
  const shown = vectors.filter((v) => sideFilter === 'all' || v.teamSide === sideFilter)

  const third1 = 100 / 3
  const third2 = 200 / 3
  const leftCount = shown.filter((v) => v.y < third1).length
  const midCount = shown.filter((v) => v.y >= third1 && v.y <= third2).length
  const rightCount = shown.filter((v) => v.y > third2).length
  const chTotal = Math.max(1, leftCount + midCount + rightCount)

  return (
    <div className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            {sportKind === 'rugby' ? 'Pass & Kick Vector Map' : 'Pass & Progression Map'}
          </p>
          <p className="font-mono text-[11px] text-white/60">
            {shown.length} vectors · Solid = complete, Dashed = incomplete
          </p>
        </div>
        <div className="flex gap-1">
          {([
            { k: 'all', label: 'All' },
            { k: 'home', label: homeName },
            { k: 'away', label: awayName },
          ] as const).map((b) => (
            <button
              key={b.k}
              type="button"
              onClick={() => setSideFilter(b.k)}
              className={`rounded-sm px-2 py-1 font-mono text-[10px] uppercase tracking-widest ${
                sideFilter === b.k
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 text-white/75'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <TacticalPitchSvg sportKind={sportKind}>
        {shown.map((v) => {
          const isHome = v.teamSide === 'home'
          const stroke = isHome ? '#34d399' : '#fbbf24'
          return (
            <g
              key={v.eventUuid}
              onClick={() => onSelectEvent?.(v.eventUuid)}
              className={onSelectEvent ? 'cursor-pointer' : undefined}
            >
              <line
                x1={v.x}
                y1={scalePitchY(v.y)}
                x2={v.endX}
                y2={scalePitchY(v.endY)}
                stroke={stroke}
                strokeWidth="0.8"
                strokeOpacity={v.complete ? 0.92 : 0.48}
                strokeDasharray={v.complete ? undefined : '1.5 1'}
                markerEnd={isHome ? 'url(#ki-arrow-mint)' : 'url(#ki-arrow-amber)'}
              >
                <title>{`${v.minute}' ${v.playerName} (${v.eventType}) - ${v.complete ? 'Complete' : 'Incomplete'}`}</title>
              </line>
            </g>
          )
        })}
      </TacticalPitchSvg>

      {/* Channel Split Bar */}
      <div className="space-y-1">
        <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-white/70">
          <span>Left: {Math.round((leftCount / chTotal) * 100)}%</span>
          <span>Center: {Math.round((midCount / chTotal) * 100)}%</span>
          <span>Right: {Math.round((rightCount / chTotal) * 100)}%</span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-sm bg-white/10">
          <div className="bg-[#83c68e]" style={{ width: `${(leftCount / chTotal) * 100}%` }} />
          <div className="bg-white/40" style={{ width: `${(midCount / chTotal) * 100}%` }} />
          <div className="bg-amber-400" style={{ width: `${(rightCount / chTotal) * 100}%` }} />
        </div>
      </div>

      {takeaway && (
        <p className="border-t border-white/10 pt-2 text-xs text-white/75">{takeaway}</p>
      )}
    </div>
  )
}
