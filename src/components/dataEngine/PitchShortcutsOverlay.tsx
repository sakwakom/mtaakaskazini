'use client'
import { useEffect } from 'react'
import type { EventDef } from '@/lib/dataEngine/dictionary'

export function PitchShortcutsOverlay({
  numericShortcuts,
  homeName,
  awayName,
  onClose,
}: {
  numericShortcuts: Array<{ key: string; def: EventDef }>
  homeName: string
  awayName: string
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === '?') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const controlKeys = [
    { key: 'A', desc: `Switch to ${homeName}` },
    { key: 'S', desc: `Switch to ${awayName}` },
    { key: 'T', desc: 'Toggle Team-Only (Unassigned Pass-2)' },
    { key: 'Space', desc: 'Start / Pause match clock' },
    { key: 'Z', desc: 'Undo last event' },
    { key: 'P', desc: 'Toggle Lineup / Pitch Map' },
    { key: 'D', desc: 'Toggle Daylight / Outdoor mode' },
    { key: 'F', desc: 'Toggle TV / PC Focus layout' },
    { key: '?', desc: 'Toggle this shortcut guide' },
    { key: 'Esc', desc: 'Close modal or clear target' },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3"
      role="dialog"
      aria-modal="true"
      aria-label="PC and TV tagging keyboard shortcuts"
    >
      <div className="pitch-modal-card max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-sm border border-white/20 bg-[#0a0f0c] p-5 text-white shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e]">
              PC / TV Second-Screen Mode
            </p>
            <h3 className="headline mt-0.5 text-2xl">Keyboard Shortcuts</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-sm border border-white/20 px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
          >
            Close
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-white/60">
              Controls
            </p>
            <ul className="space-y-1.5 text-xs">
              {controlKeys.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-2">
                  <span className="text-white/85">{item.desc}</span>
                  <kbd className="shrink-0 rounded-sm border border-white/25 bg-[#16261d] px-2 py-0.5 font-mono text-[11px] font-bold text-[#83c68e]">
                    {item.key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-widest text-white/60">
              Quick Metric Keys (1–9)
            </p>
            <ul className="space-y-1.5 text-xs">
              {numericShortcuts.map(({ key, def }) => (
                <li key={key} className="flex items-center justify-between gap-2">
                  <span className="truncate text-white/85">{def.label}</span>
                  <kbd className="shrink-0 rounded-sm border border-white/25 bg-[#16261d] px-2 py-0.5 font-mono text-[11px] font-bold text-[#83c68e]">
                    {key}
                  </kbd>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
