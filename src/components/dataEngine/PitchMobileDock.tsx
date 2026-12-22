'use client'
import { useMemo } from 'react'
import type { EngineSportKind, EventDef } from '@/lib/dataEngine/dictionary'
import { PitchMetricPad } from './PitchMetricPad'

export function PitchMobileDock({
  eventsList,
  sportKind,
  homeLabel,
  awayLabel,
  activeSide,
  onSwitchTeam,
  clockLabel,
  stoppage,
  clockRunning,
  onToggleClock,
  online,
  queuedCount,
  targetLabel,
  isUnassigned,
  onToggleUnassigned,
  registeredActionKey,
  onLogMetric,
  onUndoLast,
  lastEventLabel,
  drawerOpen,
  onSetDrawerOpen,
}: {
  eventsList: EventDef[]
  sportKind: EngineSportKind
  homeLabel: string
  awayLabel: string
  activeSide: 'home' | 'away'
  onSwitchTeam: (side: 'home' | 'away') => void
  clockLabel: string
  stoppage: boolean
  clockRunning: boolean
  onToggleClock: () => void
  online: boolean
  queuedCount: number
  targetLabel: string
  isUnassigned: boolean
  onToggleUnassigned: () => void
  registeredActionKey: string | null
  onLogMetric: (def: EventDef, overrideOutcome?: string, overrideSubType?: string) => void
  onUndoLast: () => void
  lastEventLabel: string | null
  drawerOpen: boolean
  onSetDrawerOpen: (open: boolean) => void
}) {
  // Choose 4 high-impact touchline actions for immediate 1-thumb tagging
  const quickFour = useMemo(() => {
    const preferred =
      sportKind === 'rugby'
        ? ['ball-carry', 'rugby-pass', 'tackle', 'penalty-conceded']
        : ['pass', 'shot-in-box', 'tackle', 'foul']
    const picks: EventDef[] = []
    for (const key of preferred) {
      const found = eventsList.find((d) => d.eventType === key)
      if (found) picks.push(found)
    }
    for (const def of eventsList) {
      if (picks.length >= 4) break
      if (!picks.some((p) => p.eventType === def.eventType)) picks.push(def)
    }
    return picks
  }, [eventsList, sportKind])

  const shortHome = homeLabel.split(' ')[0].slice(0, 7)
  const shortAway = awayLabel.split(' ')[0].slice(0, 7)

  return (
    <>
      {/* Expandable Full Metric Pad Bottom Sheet for Phone / Portrait Tablet */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-[60] flex flex-col justify-end bg-black/75 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Full metric pad drawer"
        >
          <div
            aria-hidden="true"
            onClick={() => onSetDrawerOpen(false)}
            className="flex-1"
          />
          <div className="pitch-drawer-sheet max-h-[82vh] overflow-y-auto rounded-t-sm border-t border-white/20 bg-[#0a0f0c] p-3 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate font-mono text-xs font-bold uppercase tracking-widest text-[#83c68e]">
                  {targetLabel}
                </span>
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-white/70">
                  {clockLabel}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSetDrawerOpen(false)}
                className="shrink-0 whitespace-nowrap rounded-sm border border-white/25 px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
              >
                Done
              </button>
            </div>
            <PitchMetricPad
              eventsList={eventsList}
              sportKind={sportKind}
              targetLabel={targetLabel}
              isUnassigned={isUnassigned}
              onToggleUnassigned={onToggleUnassigned}
              registeredActionKey={registeredActionKey}
              onLogMetric={(def, out, sub) => {
                onLogMetric(def, out, sub)
                onSetDrawerOpen(false)
              }}
              onUndoLast={onUndoLast}
              lastEventLabel={lastEventLabel}
              compact
            />
          </div>
        </div>
      )}

      {/* Fixed Thumb-Zone Mobile Dock */}
      <div
        data-testid="mobile-thumb-dock"
        className="pitch-mobile-dock fixed inset-x-0 bottom-0 z-40 border-t border-white/20 bg-[#0a0f0c]/95 px-2 pt-2 pb-[calc(8px+env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
      >
        {/* Row 1: Team Switch · Clock · Queue · Undo */}
        <div className="mb-1.5 flex items-center gap-1.5">
          <div className="flex shrink-0 gap-1" role="group" aria-label="Mobile active team">
            <button
              type="button"
              aria-pressed={activeSide === 'home'}
              onClick={() => onSwitchTeam('home')}
              className={`min-h-[38px] whitespace-nowrap rounded-sm px-2.5 font-mono text-[11px] uppercase ${
                activeSide === 'home'
                  ? 'bg-[#83c68e] font-bold text-[#101a14]'
                  : 'border border-white/20 bg-[#16261d] text-white'
              }`}
            >
              {shortHome}
            </button>
            <button
              type="button"
              aria-pressed={activeSide === 'away'}
              onClick={() => onSwitchTeam('away')}
              className={`min-h-[38px] whitespace-nowrap rounded-sm px-2.5 font-mono text-[11px] uppercase ${
                activeSide === 'away'
                  ? 'bg-[#83c68e] font-bold text-[#101a14]'
                  : 'border border-white/20 bg-[#16261d] text-white'
              }`}
            >
              {shortAway}
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleClock}
            aria-label={clockRunning ? `Pause clock at ${clockLabel}` : `Start clock at ${clockLabel}`}
            className={`min-h-[38px] min-w-0 flex-1 whitespace-nowrap rounded-sm border px-2 font-mono text-xs font-bold tabular-nums ${
              stoppage
                ? 'border-amber-400/60 bg-amber-500/20 text-amber-200'
                : clockRunning
                  ? 'border-[#83c68e]/60 bg-[#16261d] text-[#83c68e]'
                  : 'border-white/20 bg-[#101a14] text-white/80'
            }`}
          >
            {clockRunning ? '● ' : '▶ '}
            {clockLabel}
          </button>

          {(!online || queuedCount > 0) && (
            <span
              className="shrink-0 whitespace-nowrap rounded-sm border border-amber-400/50 bg-amber-500/20 px-1.5 py-1 font-mono text-[11px] font-bold tabular-nums text-amber-200"
              aria-label={`${queuedCount} pending offline events`}
            >
              {online ? `Q:${queuedCount}` : `OFF·${queuedCount}`}
            </span>
          )}

          <button
            type="button"
            disabled={!lastEventLabel}
            onClick={onUndoLast}
            aria-label="Undo last event"
            className="min-h-[38px] shrink-0 whitespace-nowrap rounded-sm border border-red-400/40 px-2.5 font-mono text-[11px] uppercase tracking-wider disabled:opacity-40"
          >
            Undo
          </button>
        </div>

        {/* Row 2: 4 Instant Touchline Metrics + More Drawer */}
        <div className="grid grid-cols-5 gap-1">
          {quickFour.map((def) => {
            const shortLabel =
              def.eventType === 'shot-in-box'
                ? 'Shot'
                : def.eventType === 'penalty-conceded'
                  ? 'Pen'
                  : def.eventType === 'ball-carry'
                    ? 'Carry'
                    : def.eventType === 'rugby-pass'
                      ? 'Pass'
                      : def.label.split(' ')[0]
            return (
              <button
                key={def.eventType}
                type="button"
                data-registered={registeredActionKey === def.eventType ? 'true' : undefined}
                onClick={() => onLogMetric(def)}
                className="flex min-h-[46px] items-center justify-center rounded-sm border border-[#2a4a3a] bg-[#16261d] px-1 text-center font-mono text-[11px] font-bold uppercase leading-tight text-white"
              >
                {shortLabel}
              </button>
            )
          })}
          <button
            type="button"
            onClick={() => onSetDrawerOpen(true)}
            aria-expanded={drawerOpen}
            className="flex min-h-[46px] items-center justify-center rounded-sm bg-[#83c68e] px-1 text-center font-mono text-[11px] font-bold uppercase leading-tight text-[#101a14]"
          >
            More+
          </button>
        </div>
      </div>
    </>
  )
}
