'use client'
import { useEffect } from 'react'
import type { RosterSlot } from './PitchCollector'

export function PitchSubModal({
  incomingPlayer,
  teamName,
  starters,
  clockLabel,
  onConfirmSwap,
  onArmOnly,
  onClose,
}: {
  incomingPlayer: RosterSlot
  teamName: string
  starters: RosterSlot[]
  clockLabel: string
  onConfirmSwap: (outgoing: RosterSlot) => void
  onArmOnly: () => void
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`Substitute in ${incomingPlayer.name}`}
    >
      <div className="pitch-modal-card max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-sm border border-white/20 bg-[#0a0f0c] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e]">
              Substitution &middot; {teamName} &middot; {clockLabel}
            </p>
            <h3 className="headline mt-0.5 text-2xl">
              IN: #{incomingPlayer.shirtNumber ?? '-'} {incomingPlayer.name}
            </h3>
            <p className="mt-1 text-xs text-white/65">
              Tap the on-pitch starter coming off. Both the substitution event and lineup update immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="shrink-0 whitespace-nowrap rounded-sm border border-white/20 px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
          >
            Close
          </button>
        </div>

        <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-white/60">
          Pick Starter Coming Off
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {starters.map((s) => (
            <button
              key={s.slotId}
              type="button"
              onClick={() => onConfirmSwap(s)}
              className="flex min-h-[52px] flex-col items-start justify-center gap-0.5 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-2 text-left text-white transition-colors hover:border-[#83c68e]"
            >
              <span className="font-mono text-xs font-bold tabular-nums text-[#83c68e]">
                #{s.shirtNumber ?? '-'} &middot; {s.position || 'PL'}
              </span>
              <span className="w-full truncate text-xs font-semibold">{s.name}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={onArmOnly}
            className="whitespace-nowrap rounded-sm border border-white/20 px-3 py-2 font-mono text-xs uppercase tracking-widest"
          >
            Just Arm Without Sub
          </button>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-sm border border-white/20 px-3 py-2 font-mono text-xs uppercase tracking-widest"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
