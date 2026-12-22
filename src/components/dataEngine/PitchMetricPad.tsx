'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { EngineSportKind, EventDef } from '@/lib/dataEngine/dictionary'
import { TIMING } from '@/lib/dataEngine/pitchGeometry'

type PadFilter = 'top' | 'attack' | 'pass' | 'defense' | 'setpiece' | 'all'

export function PitchMetricPad({
  eventsList,
  sportKind = 'football',
  targetLabel,
  isUnassigned = false,
  onToggleUnassigned,
  showShortcuts = false,
  compact = false,
  registeredActionKey,
  onLogMetric,
  onUndoLast,
  lastEventLabel,
  onHoldOpen,
  nextActionSlot,
  dataTourId,
}: {
  eventsList: EventDef[]
  sportKind?: EngineSportKind
  targetLabel: string
  isUnassigned?: boolean
  onToggleUnassigned?: () => void
  showShortcuts?: boolean
  compact?: boolean
  registeredActionKey: string | null
  onLogMetric: (def: EventDef, overrideOutcome?: string, overrideSubType?: string) => void
  onUndoLast?: () => void
  lastEventLabel?: string | null
  onHoldOpen?: () => void
  nextActionSlot?: React.ReactNode
  dataTourId?: string
}) {
  const [padFilter, setPadFilter] = useState<PadFilter>('top')
  const [subDef, setSubDef] = useState<EventDef | null>(null)
  const [chosenSubType, setChosenSubType] = useState('')
  const [chosenOutcome, setChosenOutcome] = useState('')
  const holdRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdFiredRef = useRef(false)
  const pointerHandledRef = useRef(false)

  useEffect(() => {
    return () => {
      if (holdRef.current) clearTimeout(holdRef.current)
    }
  }, [])

  const shown = useMemo(() => {
    if (padFilter === 'top') return eventsList.slice(0, 18)
    if (padFilter === 'all') return eventsList
    if (sportKind === 'rugby') {
      const catMap: Record<Exclude<PadFilter, 'top' | 'all'>, string[]> = {
        attack: ['rugby-score', 'rugby-attack'],
        pass: ['rugby-attack', 'rugby-play'],
        defense: ['rugby-defense', 'rugby-play'],
        setpiece: ['rugby-setpiece', 'discipline', 'sub'],
      }
      return eventsList.filter((d) => catMap[padFilter].includes(d.category))
    }
    const catMap: Record<Exclude<PadFilter, 'top' | 'all'>, string[]> = {
      attack: ['goal', 'shot'],
      pass: ['distribution', 'cross'],
      defense: ['defense', 'gk'],
      setpiece: ['other', 'discipline', 'sub'],
    }
    return eventsList.filter((d) => catMap[padFilter].includes(d.category))
  }, [eventsList, padFilter, sportKind])

  function openSubPanel(def: EventDef) {
    onHoldOpen?.()
    setSubDef(def)
    setChosenSubType(def.subTypes?.[0] || '')
    setChosenOutcome(def.outcomes?.[0] || '')
  }

  function handleDown(def: EventDef) {
    holdFiredRef.current = false
    pointerHandledRef.current = false
    if (holdRef.current) clearTimeout(holdRef.current)
    holdRef.current = setTimeout(() => {
      holdFiredRef.current = true
      openSubPanel(def)
    }, TIMING.HOLD_MS)
  }

  function handleUp(def: EventDef) {
    if (holdRef.current) {
      clearTimeout(holdRef.current)
      holdRef.current = null
    }
    pointerHandledRef.current = true
    if (holdFiredRef.current) return
    onLogMetric(def)
  }

  function handleClick(def: EventDef) {
    if (pointerHandledRef.current) {
      pointerHandledRef.current = false
      return
    }
    onLogMetric(def)
  }

  return (
    <div data-tour-id={dataTourId} className={`space-y-2.5 rounded-sm border border-white/15 bg-[#0a0f0c] text-white ${compact ? 'p-2.5' : 'p-3'}`}>
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e]">
            Metric Pad
          </p>
          <p className="mt-0.5 truncate text-xs text-white/85">
            Target: <strong className="text-white">{targetLabel}</strong>
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-white/50">
            {showShortcuts
              ? '1-Tap or Keys 1–9 = Log · Hold / Right-Click = Options'
              : '1-Tap = Log · Hold / Right-Click = Options'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleUnassigned && (
            <button
              type="button"
              aria-pressed={isUnassigned}
              onClick={onToggleUnassigned}
              title="Tag Now, Name Later: record events for team without naming a player (key: T)"
              className={`whitespace-nowrap rounded-sm px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-wider ${
                isUnassigned
                  ? 'bg-[#83c68e] font-bold text-[#101a14]'
                  : 'border border-white/25 bg-[#101a14] text-white/85'
              }`}
            >
              {isUnassigned ? 'Team ✓' : 'Unassigned'}
            </button>
          )}
          {onUndoLast && (
            <button
              type="button"
              disabled={!lastEventLabel}
              onClick={onUndoLast}
              title={lastEventLabel ? `Undo last event: ${lastEventLabel} (key: Z)` : 'No event to undo'}
              className="whitespace-nowrap rounded-sm border border-red-400/40 px-2.5 py-1.5 font-mono text-xs uppercase tracking-widest disabled:opacity-40"
            >
              Undo Last
            </button>
          )}
        </div>
      </div>

      {nextActionSlot}

      {/* Single-Row Category Filter Strip */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5" role="group" aria-label="Metric categories">
        {(
          [
            { id: 'top', label: 'Frequent' },
            { id: 'pass', label: sportKind === 'rugby' ? 'Play/Carry' : 'Pass/Carry' },
            { id: 'attack', label: 'Attack' },
            { id: 'defense', label: sportKind === 'rugby' ? 'Def/Ruck' : 'Def/GK' },
            { id: 'setpiece', label: 'Set/Cards' },
            { id: 'all', label: `All (${eventsList.length})` },
          ] as { id: PadFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={padFilter === tab.id}
            onClick={() => setPadFilter(tab.id)}
            className={`min-h-[30px] whitespace-nowrap shrink-0 rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-wider ${
              tab.id === 'all' ? 'ml-auto' : ''
            } ${
              padFilter === tab.id
                ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                : 'border border-white/20 bg-[#101a14] text-white/80'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className={`grid grid-cols-2 gap-2 ${compact ? 'sm:grid-cols-3' : 'sm:grid-cols-3'}`}>
        {shown.map((def) => {
          const shortcutIdx = eventsList.findIndex((e) => e.eventType === def.eventType)
          const keyHint = showShortcuts && shortcutIdx >= 0 && shortcutIdx < 9 ? String(shortcutIdx + 1) : null
          return (
            <button
              key={def.eventType}
              type="button"
              data-registered={registeredActionKey === def.eventType ? 'true' : undefined}
              onPointerDown={() => handleDown(def)}
              onPointerUp={() => handleUp(def)}
              onClick={() => handleClick(def)}
              onPointerLeave={() => {
                if (holdRef.current) {
                  clearTimeout(holdRef.current)
                  holdRef.current = null
                }
              }}
              onPointerCancel={() => {
                if (holdRef.current) {
                  clearTimeout(holdRef.current)
                  holdRef.current = null
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault()
                openSubPanel(def)
              }}
              className="relative flex min-h-[54px] flex-col items-start justify-center gap-0.5 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2.5 py-2 text-left font-mono text-xs uppercase tracking-wider text-white"
            >
              <div className={`w-full font-semibold leading-tight ${keyHint ? 'pr-5' : ''}`}>
                {def.label}
              </div>
              {(def.subTypes?.length || (def.outcomes?.length ?? 0) > 1) && (
                <div className="text-[11px] leading-tight text-[#83c68e]">Hold: options</div>
              )}
              {keyHint && (
                <kbd
                  aria-hidden="true"
                  className="pointer-events-none absolute right-1.5 top-1.5 rounded-sm border border-white/25 bg-black/40 px-1 font-mono text-[11px] font-bold leading-none text-[#83c68e]"
                >
                  {keyHint}
                </kbd>
              )}
            </button>
          )
        })}
      </div>

      {subDef && (
        <div className="space-y-2 rounded-sm border border-[#83c68e]/40 bg-[#101a14] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
              {subDef.label} · Options
            </span>
            <button
              type="button"
              onClick={() => {
                setSubDef(null)
                setChosenSubType('')
                setChosenOutcome('')
              }}
              className="btn-pip font-mono text-xs text-white/75 hover:text-white"
            >
              Close
            </button>
          </div>
          {subDef.subTypes && (
            <div className="flex flex-wrap gap-1.5">
              {subDef.subTypes.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    onLogMetric(subDef, chosenOutcome || subDef.outcomes?.[0], st)
                    setSubDef(null)
                  }}
                  className="whitespace-nowrap rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
                >
                  {st}
                </button>
              ))}
            </div>
          )}
          {subDef.outcomes && (
            <div className="flex flex-wrap gap-1.5">
              {subDef.outcomes.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => {
                    onLogMetric(subDef, o, chosenSubType || subDef.subTypes?.[0])
                    setSubDef(null)
                  }}
                  className="whitespace-nowrap rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
                >
                  {o}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
