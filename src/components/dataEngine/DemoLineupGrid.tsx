'use client'

import type { EngineSportKind } from '@/lib/dataEngine/dictionary'
import type { DemoRosterPlayer } from './demoScenarios'

interface DemoLineupGridProps {
  sport: EngineSportKind
  roster: DemoRosterPlayer[]
  activeSide: 'home' | 'away'
  armedSlotId: string
  registeredSlotId?: string | null
  compact?: boolean
  onSelectPlayer: (player: DemoRosterPlayer) => void
  onSubIn?: (player: DemoRosterPlayer) => void
}

function groupStarters(sport: EngineSportKind, starters: DemoRosterPlayer[]) {
  if (sport === 'rugby') {
    return [
      { label: 'Forwards (1-8)', list: starters.filter((p) => p.shirtNumber <= 8 || p.position === 'FWD') },
      { label: 'Halfbacks (9-10)', list: starters.filter((p) => p.shirtNumber === 9 || p.shirtNumber === 10 || p.position === 'SH' || p.position === 'FH') },
      { label: 'Backs (11-15)', list: starters.filter((p) => p.shirtNumber >= 11 && p.position !== 'FWD' && p.position !== 'SH' && p.position !== 'FH') },
    ].filter((g) => g.list.length > 0)
  }

  return [
    { label: 'Goalkeeper', list: starters.filter((p) => p.position === 'GK') },
    { label: 'Defenders', list: starters.filter((p) => ['RB', 'CB', 'LB', 'DEF', 'RWB', 'LWB'].includes(p.position.toUpperCase())) },
    { label: 'Midfielders', list: starters.filter((p) => ['MID', 'DM', 'CM', 'CAM', 'LM', 'RM'].includes(p.position.toUpperCase())) },
    { label: 'Forwards', list: starters.filter((p) => !['GK', 'RB', 'CB', 'LB', 'DEF', 'RWB', 'LWB', 'MID', 'DM', 'CM', 'CAM', 'LM', 'RM'].includes(p.position.toUpperCase())) },
  ].filter((g) => g.list.length > 0)
}

export function DemoLineupGrid({
  sport,
  roster,
  activeSide,
  armedSlotId,
  registeredSlotId,
  compact = false,
  onSelectPlayer,
  onSubIn,
}: DemoLineupGridProps) {
  const starters = roster.filter((p) => !p.isBench)
  const bench = roster.filter((p) => p.isBench)
  const groups = groupStarters(sport, starters)

  const defaultCols = compact
    ? 'grid-cols-3 gap-1'
    : sport === 'rugby'
      ? 'grid-cols-4 gap-1.5'
      : 'grid-cols-3 gap-2'

  return (
    <div data-demo-lineup-grid="true" className={compact ? 'space-y-1' : 'space-y-3'}>
      {groups.map((group) => {
        const groupCols = compact
          ? group.list.length === 4
            ? 'grid-cols-2 gap-1'
            : 'grid-cols-3 gap-1'
          : sport === 'rugby' && group.label.startsWith('Backs')
            ? 'grid-cols-5 gap-2'
            : defaultCols
        return (
          <div key={group.label} className={compact ? 'space-y-0.5' : 'space-y-1.5'}>
            <p className={`font-mono font-semibold uppercase tracking-widest text-white/70 ${compact ? 'text-[8.5px]' : 'text-xs'}`}>
              {group.label}
            </p>
            <div className={`grid min-w-0 ${groupCols}`}>
              {group.list.map((p) => {
                const isArmed = p.slotId === armedSlotId
                const isFlashed = p.slotId === registeredSlotId
                const isFiveColBack = !compact && sport === 'rugby' && group.label.startsWith('Backs')
                return (
                  <button
                    key={p.slotId}
                    type="button"
                    data-demo-lineup-slot={`${activeSide}-${p.shirtNumber}`}
                    data-armed={isArmed ? 'true' : undefined}
                    aria-label={`#${p.shirtNumber} ${p.name}`}
                    aria-pressed={isArmed}
                    onClick={() => onSelectPlayer(p)}
                    className={`relative flex w-full min-w-0 rounded-sm border text-left transition-colors ${
                      isFiveColBack
                        ? 'min-h-[46px] flex-col items-start justify-center gap-0.5 px-2 py-1'
                        : `items-center justify-between gap-1 ${
                            compact
                              ? 'min-h-[30px] px-1.5 py-0.5'
                              : sport === 'rugby'
                                ? 'min-h-[42px] px-2 py-1'
                                : 'min-h-[50px] px-3 py-1.5'
                          }`
                    } ${
                      isArmed
                        ? 'border-[#83c68e] bg-[#1f3a2a] text-white ring-2 ring-[#83c68e]'
                        : isFlashed
                          ? 'border-[#83c68e] bg-[#183123] text-white'
                          : 'border-[#2a4a3a] bg-[#16261d] text-white hover:border-[#83c68e]/70'
                    }`}
                  >
                    {isFiveColBack ? (
                      <>
                        <span className="font-mono text-xs font-bold leading-none tabular-nums text-[#83c68e]">
                          #{p.shirtNumber}
                        </span>
                        <span className="w-full truncate text-[12px] font-semibold leading-tight">
                          {p.name}
                        </span>
                      </>
                    ) : (
                      <>
                        <span
                          className={`truncate font-semibold leading-tight ${
                            compact ? 'text-[9px]' : sport === 'rugby' ? 'text-[12px]' : 'text-sm'
                          }`}
                        >
                          {compact ? p.name.split(' ').slice(-1)[0] : p.name}
                        </span>
                        <span
                          className={`shrink-0 font-mono font-bold tabular-nums text-[#83c68e] ${
                            compact ? 'text-[10px]' : sport === 'rugby' ? 'text-sm' : 'text-base'
                          }`}
                        >
                          #{p.shirtNumber}
                        </span>
                      </>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}

      {bench.length > 0 && (
        <div className={`border-t border-white/15 ${compact ? 'pt-1.5' : 'pt-2.5'}`}>
          <p className={`mb-1.5 font-mono font-semibold uppercase tracking-widest text-white/70 ${compact ? 'text-[9px]' : 'text-xs'}`}>
            Bench (Sub In)
          </p>
          <div className="flex flex-wrap gap-2">
            {bench.map((p) => {
              const isArmed = p.slotId === armedSlotId
              return (
                <div key={p.slotId} className="flex items-stretch gap-1">
                  <button
                    type="button"
                    data-demo-lineup-slot={`${activeSide}-${p.shirtNumber}`}
                    data-armed={isArmed ? 'true' : undefined}
                    aria-label={`#${p.shirtNumber} ${p.name}`}
                    onClick={() => onSelectPlayer(p)}
                    className={`rounded-sm border font-semibold text-white transition-colors ${
                      compact ? 'px-1.5 py-1 text-[9px]' : 'px-2.5 py-1.5 text-[13px]'
                    } ${
                      isArmed
                        ? 'border-[#83c68e] bg-[#1f3a2a] ring-2 ring-[#83c68e]'
                        : 'border-white/25 bg-[#101a14] hover:border-[#83c68e]/60'
                    }`}
                  >
                    <span className="mr-1.5 font-mono font-bold tabular-nums text-[#83c68e]">#{p.shirtNumber}</span>
                    {compact ? p.name.split(' ').slice(-1)[0] : p.name}
                  </button>
                  {!compact && onSubIn && (
                    <button
                      type="button"
                      onClick={() => onSubIn(p)}
                      className="whitespace-nowrap rounded-sm border border-[#83c68e]/50 bg-[#16261d] px-2 py-1 font-mono text-[11px] font-bold uppercase text-[#83c68e]"
                    >
                      Sub
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
