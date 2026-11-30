'use client'
import type { LedgerRow } from '@/lib/dataEngine/compiler'
import type { EngineSportKind } from '@/lib/dataEngine/dictionary'
import { effectiveStartMs, maxMatchMinutes } from '@/lib/dataEngine/pitchGeometry'

function pipColor(ev: LedgerRow): string {
  if (ev.eventType === 'goal' || ev.eventType === 'try') return '#34d399'
  if (ev.category === 'shot' || ev.eventType === 'line-break') return '#fbbf24'
  if (ev.category === 'discipline' || ev.eventType === 'foul' || ev.eventType === 'penalty-conceded') {
    return '#f87171'
  }
  return '#38bdf8'
}

export function FilmTimelineBar({
  sportKind,
  events,
  currentTimeSec = 0,
  durationSec = 0,
  homeName,
  awayName,
  onSelectEvent,
}: {
  sportKind: EngineSportKind
  events: LedgerRow[]
  currentTimeSec?: number
  durationSec?: number
  homeName?: string
  awayName?: string
  onSelectEvent?: (ev: LedgerRow) => void
}) {
  const maxMin = maxMatchMinutes(sportKind)
  const maxMs = Math.max(maxMin * 60_000, durationSec * 1000)
  const progressPct = Math.max(
    0,
    Math.min(100, maxMs > 0 ? ((currentTimeSec * 1000) / maxMs) * 100 : 0),
  )
  const ticks = sportKind === 'rugby' ? [0, 20, 40, 60, 80] : [0, 23, 45, 68, 90]

  return (
    <div className="space-y-1.5 rounded-sm border border-[#1f3b2c] bg-[#0b1115] px-3 py-2.5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-widest text-white/60">
        <span>{events.length} plays · Click any marker to jump</span>
        {homeName && awayName && (
          <span>
            {homeName} vs {awayName}
          </span>
        )}
      </div>

      {/* Triangular marker pips row */}
      <div className="relative h-3.5 w-full">
        {events.map((ev, idx) => {
          const ms = effectiveStartMs(ev)
          const leftPct = Math.max(0.5, Math.min(99, (ms / maxMs) * 100))
          return (
            <button
              key={ev.eventUuid || `${ev.minute}-${ev.eventType}-${idx}`}
              type="button"
              onClick={() => onSelectEvent?.(ev)}
              title={`${ev.minute}' ${ev.playerName || ev.teamSide} - ${ev.eventType}`}
              style={{ left: `${leftPct}%`, color: pipColor(ev), minHeight: '16px', padding: 0 }}
              className="btn-pip absolute top-0 -translate-x-1/2 !bg-transparent !border-0 text-[10px] leading-none hover:scale-125"
            >
              ▼
            </button>
          )
        })}
      </div>

      {/* Track + filled emerald progress + glowing thumb */}
      <div className="relative h-1.5 w-full rounded-full bg-[#1e293b]">
        <div
          className="h-full rounded-full bg-[#10b981]"
          style={{ width: `${progressPct}%` }}
        />
        <div
          style={{ left: `${progressPct}%` }}
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#10b981] shadow"
        />
      </div>

      {/* Minute ticks */}
      <div className="flex justify-between font-mono text-[10px] text-white/50">
        {ticks.map((t) => (
          <span key={t}>{t}&apos;</span>
        ))}
      </div>
    </div>
  )
}
