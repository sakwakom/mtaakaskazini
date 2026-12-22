'use client'
import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  MICRO_TIPS,
  computePopoverPosition,
  type MicroTipId,
  type RectBox,
} from '@/lib/dataEngine/onboarding'

function readTargetRect(targetId: string): RectBox | null {
  if (typeof document === 'undefined') return null
  const el = document.querySelector(`[data-tour-id="${targetId}"]`) as HTMLElement | null
  if (!el) return null
  const r = el.getBoundingClientRect()
  if (r.width === 0 && r.height === 0) return null
  return {
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
    right: r.right,
    bottom: r.bottom,
  }
}

export function CoachmarkMicroTip({
  tipId,
  onDismiss,
  onTurnOffHints,
}: {
  tipId: MicroTipId | null
  onDismiss: () => void
  onTurnOffHints: () => void
}) {
  const tipRef = useRef<HTMLDivElement | null>(null)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const [targetRect, setTargetRect] = useState<RectBox | null>(null)
  const [tipSize, setTipSize] = useState({ width: 300, height: 120 })

  const tip = tipId ? MICRO_TIPS[tipId] : null

  const measure = useCallback(() => {
    if (!tip) return
    setTargetRect(readTargetRect(tip.targetId))
    if (tipRef.current) {
      const b = tipRef.current.getBoundingClientRect()
      if (b.width > 0 && b.height > 0) {
        setTipSize({ width: Math.round(b.width), height: Math.round(b.height) })
      }
    }
  }, [tip])

  useLayoutEffect(() => {
    if (!tip) return
    const raf = window.requestAnimationFrame(measure)
    const onChange = () => measure()
    window.addEventListener('resize', onChange)
    window.addEventListener('scroll', onChange, true)
    const timer = window.setTimeout(measure, 120)
    return () => {
      window.cancelAnimationFrame(raf)
      window.removeEventListener('resize', onChange)
      window.removeEventListener('scroll', onChange, true)
      window.clearTimeout(timer)
    }
  }, [measure, tip])

  if (!mounted || !tip) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const pos = computePopoverPosition(targetRect, { width: vw, height: vh }, tipSize, tip.placement)

  return createPortal(
    <div
      ref={tipRef}
      role="status"
      aria-live="polite"
      data-testid={`microtip-${tip.id}`}
      style={{
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        zIndex: 910,
        backgroundColor: '#0E1812',
        border: '1.5px solid #7AC78F',
      }}
      className="fixed z-[910] w-[min(300px,calc(100vw-24px))] rounded-sm p-3 text-[#E2ECE5] shadow-[0_20px_40px_rgba(0,0,0,0.75)]"
    >
      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#7AC78F]">
        {tip.title}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-[#E2ECE5]/85">{tip.body}</p>
      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#7AC78F]/20 pt-2">
        <button
          type="button"
          onClick={onTurnOffHints}
          className="cursor-pointer font-mono text-[11px] text-[#768C7D] transition-colors hover:text-[#E2ECE5]"
        >
          Turn off hints
        </button>
        <button
          type="button"
          onClick={onDismiss}
          style={{ backgroundColor: '#7AC78F', color: '#07100A' }}
          className="cursor-pointer rounded-sm px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider hover:opacity-90"
        >
          Got it
        </button>
      </div>
    </div>,
    document.body,
  )
}
