'use client'
import { useEffect, useRef, useState } from 'react'
import type { EventDef } from '@/lib/dataEngine/dictionary'
import { TIMING } from '@/lib/dataEngine/pitchGeometry'

export function PitchMetricPad({
  eventsList,
  targetLabel,
  registeredActionKey,
  onLogMetric,
}: {
  eventsList: EventDef[]
  targetLabel: string
  registeredActionKey: string | null
  onLogMetric: (def: EventDef, overrideOutcome?: string, overrideSubType?: string) => void
}) {
  const [showAll, setShowAll] = useState(false)
  const [subDef, setSubDef] = useState<EventDef | null>(null)
  const [chosenSubType, setChosenSubType] = useState('')
  const [chosenOutcome, setChosenOutcome] = useState('')
  const holdRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdFiredRef = useRef(false)

  useEffect(() => {
    return () => {
      if (holdRef.current) clearTimeout(holdRef.current)
    }
  }, [])

  const shown = showAll ? eventsList : eventsList.slice(0, 24)

  function openSubPanel(def: EventDef) {
    setSubDef(def)
    setChosenSubType(def.subTypes?.[0] || '')
    setChosenOutcome(def.outcomes?.[0] || '')
  }

  function handleDown(def: EventDef) {
    holdFiredRef.current = false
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
    if (holdFiredRef.current) return
    onLogMetric(def)
  }

  return (
    <div className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            Metric Pad (Top-Left = Most Frequent)
          </p>
          <p className="mt-0.5 text-xs text-white/80">
            Target: <strong className="text-white">{targetLabel}</strong>
            <span className="ml-2 text-white/50">· 1-Tap = Complete · Hold / Right-Click = Sub-Events</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest"
        >
          {showAll ? 'Top 24' : `All (${eventsList.length})`}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((def) => (
          <button
            key={def.eventType}
            type="button"
            data-registered={registeredActionKey === def.eventType ? 'true' : undefined}
            onPointerDown={() => handleDown(def)}
            onPointerUp={() => handleUp(def)}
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
            className="min-h-[48px] rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-2.5 py-2 text-left font-mono text-xs uppercase tracking-wider text-white"
          >
            <div className="truncate font-semibold">{def.label}</div>
            {(def.subTypes?.length || (def.outcomes?.length ?? 0) > 1) && (
              <div className="text-[10px] text-[#83c68e]">Hold: sub-events</div>
            )}
          </button>
        ))}
      </div>

      {subDef && (
        <div className="space-y-2 rounded-sm border border-[#83c68e]/40 bg-[#101a14] p-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
              {subDef.label} · Sub-Events
            </span>
            <button
              type="button"
              onClick={() => {
                setSubDef(null)
                setChosenSubType('')
                setChosenOutcome('')
              }}
              className="btn-pip font-mono text-xs text-white/60"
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
                  className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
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
                  className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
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
