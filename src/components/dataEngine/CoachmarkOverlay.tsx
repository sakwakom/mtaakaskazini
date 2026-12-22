'use client'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import {
  computePopoverPosition,
  isTourBlockedHotkey,
  resolveTourStep,
  type PitchViewMode,
  type RectBox,
  type TourStepDef,
} from '@/lib/dataEngine/onboarding'

const SPOTLIGHT_PAD = 8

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

export function CoachmarkOverlay({
  active,
  steps,
  stepIdx,
  viewMode = 'grid',
  onNext,
  onPrev,
  onSkip,
  onTurnOffHints,
}: {
  active: boolean
  steps: TourStepDef[]
  stepIdx: number
  viewMode?: PitchViewMode
  onNext: () => void
  onPrev: () => void
  onSkip: () => void
  onTurnOffHints: () => void
}) {
  const maskId = useId()
  const bubbleRef = useRef<HTMLDivElement | null>(null)
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
  const [targetRect, setTargetRect] = useState<RectBox | null>(null)
  const [bubbleSize, setBubbleSize] = useState({ width: 340, height: 196 })

  const stepDef = steps[stepIdx] ?? steps[0]
  const resolved = resolveTourStep(stepDef, viewMode)
  const isFirst = stepIdx === 0
  const isLast = stepIdx >= steps.length - 1

  const measure = useCallback(() => {
    if (!active) return
    const nextRect = readTargetRect(resolved.targetId)
    setTargetRect(nextRect)
    if (bubbleRef.current) {
      const b = bubbleRef.current.getBoundingClientRect()
      if (b.width > 0 && b.height > 0) {
        setBubbleSize({ width: Math.round(b.width), height: Math.round(b.height) })
      }
    }
  }, [active, resolved.targetId])

  // Keep target spotlight anchored across resizes, scroll, layout & mode switches
  useLayoutEffect(() => {
    if (!active) return
    const el = document.querySelector(`[data-tour-id="${resolved.targetId}"]`) as HTMLElement | null
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.top < 16 || r.bottom > window.innerHeight - 16) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }
    }
    const raf = window.requestAnimationFrame(measure)

    let ro: ResizeObserver | null = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure())
      if (el) ro.observe(el)
      ro.observe(document.documentElement)
    }

    const onScrollOrResize = () => measure()
    window.addEventListener('resize', onScrollOrResize)
    window.addEventListener('scroll', onScrollOrResize, true)
    const settleTimer = window.setTimeout(measure, 180)

    return () => {
      window.cancelAnimationFrame(raf)
      if (ro) ro.disconnect()
      window.removeEventListener('resize', onScrollOrResize)
      window.removeEventListener('scroll', onScrollOrResize, true)
      window.clearTimeout(settleTimer)
    }
  }, [active, measure, resolved.targetId, stepIdx, viewMode])

  // Hotkey-safe keyboard navigation in capture phase so live tagging keys never fire
  useEffect(() => {
    if (!active) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        onNext()
        return
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        if (!isFirst) onPrev()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        onSkip()
        return
      }
      if (isTourBlockedHotkey(e.key, e.code)) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault()
          e.stopPropagation()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [active, isFirst, onNext, onPrev, onSkip])

  if (!mounted || !active || !stepDef) return null

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const paddedRect = targetRect
    ? {
        top: Math.max(4, targetRect.top - SPOTLIGHT_PAD),
        left: Math.max(4, targetRect.left - SPOTLIGHT_PAD),
        width: targetRect.width + SPOTLIGHT_PAD * 2,
        height: targetRect.height + SPOTLIGHT_PAD * 2,
        right: targetRect.right + SPOTLIGHT_PAD,
        bottom: targetRect.bottom + SPOTLIGHT_PAD,
      }
    : null

  const pos = computePopoverPosition(paddedRect, { width: vw, height: vh }, bubbleSize, resolved.placement)

  const overlay = (
    <div aria-live="polite" data-testid="coachmark-root">
      {/* SVG Spotlight Cutout Mask (z-index: 900) — target hole remains visible & interactive */}
      <svg
        aria-hidden="true"
        style={{ zIndex: 900 }}
        className="pointer-events-none fixed inset-0 z-[900] h-full w-full"
        width={vw}
        height={vh}
        viewBox={`0 0 ${vw} ${vh}`}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={vw} height={vh} fill="white" />
            {paddedRect && (
              <rect
                x={paddedRect.left}
                y={paddedRect.top}
                width={paddedRect.width}
                height={paddedRect.height}
                rx="4"
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={vw}
          height={vh}
          fill="rgba(5, 10, 7, 0.72)"
          mask={`url(#${maskId})`}
        />
        {paddedRect && (
          <rect
            x={paddedRect.left}
            y={paddedRect.top}
            width={paddedRect.width}
            height={paddedRect.height}
            rx="4"
            fill="none"
            stroke="#7AC78F"
            strokeWidth="1.5"
          />
        )}
      </svg>

      {/* Positioned Coachmark Bubble (z-index: 910) */}
      <div
        ref={bubbleRef}
        role="dialog"
        aria-modal="false"
        aria-label={resolved.title}
        data-testid="coachmark-bubble"
        style={{
          top: `${pos.top}px`,
          left: `${pos.left}px`,
          zIndex: 910,
          backgroundColor: '#0E1812',
          border: '1.5px solid #7AC78F',
        }}
        className="fixed z-[910] w-[min(340px,calc(100vw-24px))] rounded-sm p-4 text-[#E2ECE5] shadow-[0_24px_48px_rgba(0,0,0,0.8)]"
      >
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#7AC78F]">
            Step {stepIdx + 1} of {steps.length}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#768C7D]">
            &larr;/&rarr; &middot; Esc
          </span>
        </div>

        <h3 className="font-mono text-sm font-bold leading-snug text-[#E2ECE5]">
          {resolved.title}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[#E2ECE5]/85">
          {resolved.body}
        </p>

        {resolved.bullets && resolved.bullets.length > 0 && (
          <ul className="mt-2 space-y-1 border-t border-[#7AC78F]/20 pt-2 text-[11px] leading-snug text-[#E2ECE5]/85">
            {resolved.bullets.map((b) => (
              <li key={b} className="flex gap-1.5">
                <span aria-hidden="true" className="text-[#7AC78F]">&bull;</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#7AC78F]/25 pt-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onTurnOffHints}
              className="cursor-pointer font-mono text-[11px] text-[#768C7D] underline-offset-2 transition-colors hover:text-[#E2ECE5] hover:underline"
            >
              Turn off hints
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="cursor-pointer font-mono text-[11px] text-[#768C7D] transition-colors hover:text-[#E2ECE5]"
            >
              Skip
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={onPrev}
                className="cursor-pointer rounded-sm border border-[#7AC78F]/40 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#E2ECE5] transition-colors hover:border-[#7AC78F]"
              >
                Back
              </button>
            )}
            <button
              type="button"
              onClick={onNext}
              style={{ backgroundColor: '#7AC78F', color: '#07100A' }}
              className="cursor-pointer rounded-sm px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider transition-opacity hover:opacity-90"
            >
              {isLast ? 'Got it' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(overlay, document.body)
}
