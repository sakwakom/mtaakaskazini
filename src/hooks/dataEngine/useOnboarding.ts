'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_ONBOARDING_STATE,
  onboardingStorageKey,
  completeTour,
  disableHintsGlobally,
  enableHintsAndResetTour,
  getTourSteps,
  markMicroTipSeen,
  parseOnboardingState,
  shouldAutoStartTour,
  shouldShowMicroTip,
  type MicroTipId,
  type OnboardingState,
  type TourId,
} from '@/lib/dataEngine/onboarding'

function readStoredState(storageKey: string): OnboardingState {
  if (typeof window === 'undefined') return DEFAULT_ONBOARDING_STATE
  try {
    return parseOnboardingState(window.localStorage.getItem(storageKey))
  } catch {
    return DEFAULT_ONBOARDING_STATE
  }
}

function writeStoredState(storageKey: string, next: OnboardingState) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(next))
  } catch {
    // Ignore storage quota/privacy failures cleanly
  }
}

export function useOnboarding(tourId: TourId, userId?: string | number | null) {
  const storageKey = onboardingStorageKey(userId)
  const [state, setState] = useState<OnboardingState>(DEFAULT_ONBOARDING_STATE)
  const [hydrated, setHydrated] = useState(false)
  const [activeTour, setActiveTour] = useState(false)
  const [stepIdx, setStepIdx] = useState(0)
  const [activeMicroTip, setActiveMicroTip] = useState<MicroTipId | null>(null)
  const quickTapCountRef = useRef(0)
  const autoLaunchedRef = useRef(false)
  const steps = getTourSteps(tourId)

  useEffect(() => {
    autoLaunchedRef.current = false
    const raf = window.requestAnimationFrame(() => {
      const loaded = readStoredState(storageKey)
      setState(loaded)
      setHydrated(true)
      if (!autoLaunchedRef.current && shouldAutoStartTour(loaded, tourId)) {
        autoLaunchedRef.current = true
        setStepIdx(0)
        setActiveTour(true)
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [storageKey, tourId])

  const commitState = useCallback(
    (updater: (prev: OnboardingState) => OnboardingState) => {
      setState((prev) => {
        const next = updater(prev)
        writeStoredState(storageKey, next)
        return next
      })
    },
    [storageKey],
  )

  const startTour = useCallback(() => {
    setActiveMicroTip(null)
    setStepIdx(0)
    setActiveTour(true)
  }, [])

  const finishTour = useCallback(() => {
    setActiveTour(false)
    commitState((prev) => completeTour(prev, tourId))
  }, [commitState, tourId])

  const nextStep = useCallback(() => {
    setStepIdx((cur) => {
      if (cur + 1 >= steps.length) {
        setActiveTour(false)
        commitState((prev) => completeTour(prev, tourId))
        return cur
      }
      return cur + 1
    })
  }, [commitState, steps.length, tourId])

  const prevStep = useCallback(() => {
    setStepIdx((cur) => Math.max(0, cur - 1))
  }, [])

  const skipTour = useCallback(() => {
    finishTour()
  }, [finishTour])

  const turnOffHints = useCallback(() => {
    setActiveTour(false)
    setActiveMicroTip(null)
    commitState((prev) => disableHintsGlobally(prev))
  }, [commitState])

  const toggleHints = useCallback(() => {
    if (state.hintsEnabled) {
      turnOffHints()
    } else {
      commitState((prev) => enableHintsAndResetTour(prev, tourId))
      setActiveMicroTip(null)
      setStepIdx(0)
      setActiveTour(true)
    }
  }, [commitState, state.hintsEnabled, tourId, turnOffHints])

  const triggerMicroTip = useCallback(
    (tipId: MicroTipId) => {
      if (activeTour) return
      if (!shouldShowMicroTip(state, tipId)) return
      setActiveMicroTip(tipId)
    },
    [activeTour, state],
  )

  const dismissMicroTip = useCallback(() => {
    if (!activeMicroTip) return
    const id = activeMicroTip
    setActiveMicroTip(null)
    commitState((prev) => markMicroTipSeen(prev, id))
  }, [activeMicroTip, commitState])

  const recordQuickTap = useCallback(() => {
    quickTapCountRef.current += 1
    if (quickTapCountRef.current >= 3 && !activeTour && shouldShowMicroTip(state, 'holdOptions')) {
      quickTapCountRef.current = 0
      setActiveMicroTip('holdOptions')
    }
  }, [activeTour, state])

  const resetQuickTapStreak = useCallback(() => {
    quickTapCountRef.current = 0
  }, [])

  return {
    state,
    hydrated,
    hintsEnabled: state.hintsEnabled,
    activeTour,
    steps,
    stepIdx,
    activeMicroTip,
    isBlockingHotkeys: activeTour,
    startTour,
    nextStep,
    prevStep,
    skipTour,
    turnOffHints,
    toggleHints,
    triggerMicroTip,
    dismissMicroTip,
    recordQuickTap,
    resetQuickTapStreak,
  }
}
