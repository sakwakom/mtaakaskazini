'use client'

import { useEffect, type ReactNode } from 'react'

export function ChartPopup({
  title,
  onCloseAction,
  children,
}: {
  title: string
  onCloseAction: () => void
  children: ReactNode
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseAction()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCloseAction])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCloseAction()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[85vh] w-[min(56rem,calc(100vw-2rem))] overflow-y-auto rounded-[12px] border border-[#83c68e]/45 bg-[#101a14] p-5 text-[#eef4ef] shadow-float"
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/15 pb-3">
          <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#83c68e]">
            {title}
          </h4>
          <button
            type="button"
            onClick={onCloseAction}
            className="inline-flex min-h-11 items-center justify-center rounded-[4px] border border-white/25 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#eef4ef] transition-colors hover:border-[#83c68e] hover:text-[#83c68e] focus-visible:outline-2 focus-visible:outline-[#83c68e]"
          >
            Close popup
          </button>
        </div>
        <div className="text-sm">{children}</div>
      </div>
    </div>
  )
}
