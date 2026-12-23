export type TourId = 'pitchTagger' | 'videoTagger'
export type MicroTipId = 'pitchMapTap' | 'lineupFullModal' | 'holdOptions'
export type PitchViewMode = 'grid' | 'pitch'
export type BubblePlacement = 'top' | 'bottom' | 'bottom-start' | 'left' | 'right'

export interface OnboardingState {
  /** Master toggle: true by default on new accounts; controllable via top-bar switch */
  hintsEnabled: boolean
  /** Tracks completed flows so auto-launch doesn't repeat after completion/dismissal */
  completedTours: {
    videoTagger: boolean
    pitchTagger: boolean
  }
  /** Tracks contextual micro-tips shown once when switching modes */
  seenMicroTips: {
    pitchMapTap: boolean
    lineupFullModal: boolean
    holdOptions: boolean
  }
}

export interface TourStepDef {
  id: string
  /** Primary DOM anchor matched via data-tour-id */
  targetId: string
  /** Optional alternate DOM anchor when Pitch Tagger is in Pitch Map vs Lineup mode */
  altTargetIdByView?: Partial<Record<PitchViewMode, string>>
  placement: BubblePlacement
  title: string
  body: string
  bullets?: string[]
  /** Dynamic copy overrides for mode-reactive steps (e.g. Step 3A vs 3B) */
  byView?: Partial<
    Record<
      PitchViewMode,
      {
        title: string
        body: string
        bullets?: string[]
        placement?: BubblePlacement
      }
    >
  >
}

export interface MicroTipDef {
  id: MicroTipId
  targetId: string
  placement: BubblePlacement
  title: string
  body: string
}

export const ONBOARDING_STORAGE_KEY = 'ki-onboarding-v1'

export function onboardingStorageKey(userId?: string | number | null): string {
  const raw = userId != null ? String(userId).trim() : ''
  if (!raw) return `${ONBOARDING_STORAGE_KEY}:anon`
  const safe = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
  return `${ONBOARDING_STORAGE_KEY}:${safe || 'anon'}`
}

export const DEFAULT_ONBOARDING_STATE: OnboardingState = {
  hintsEnabled: true,
  completedTours: {
    videoTagger: false,
    pitchTagger: false,
  },
  seenMicroTips: {
    pitchMapTap: false,
    lineupFullModal: false,
    holdOptions: false,
  },
}

export function parseOnboardingState(raw: string | null | undefined): OnboardingState {
  if (!raw) {
    return {
      hintsEnabled: DEFAULT_ONBOARDING_STATE.hintsEnabled,
      completedTours: { ...DEFAULT_ONBOARDING_STATE.completedTours },
      seenMicroTips: { ...DEFAULT_ONBOARDING_STATE.seenMicroTips },
    }
  }
  try {
    const parsed = JSON.parse(raw) as Partial<OnboardingState> | null
    if (!parsed || typeof parsed !== 'object') throw new Error('Invalid onboarding JSON')
    return {
      hintsEnabled:
        typeof parsed.hintsEnabled === 'boolean'
          ? parsed.hintsEnabled
          : DEFAULT_ONBOARDING_STATE.hintsEnabled,
      completedTours: {
        videoTagger: Boolean(parsed.completedTours?.videoTagger),
        pitchTagger: Boolean(parsed.completedTours?.pitchTagger),
      },
      seenMicroTips: {
        pitchMapTap: Boolean(parsed.seenMicroTips?.pitchMapTap),
        lineupFullModal: Boolean(parsed.seenMicroTips?.lineupFullModal),
        holdOptions: Boolean(parsed.seenMicroTips?.holdOptions),
      },
    }
  } catch {
    return {
      hintsEnabled: DEFAULT_ONBOARDING_STATE.hintsEnabled,
      completedTours: { ...DEFAULT_ONBOARDING_STATE.completedTours },
      seenMicroTips: { ...DEFAULT_ONBOARDING_STATE.seenMicroTips },
    }
  }
}

export function shouldAutoStartTour(state: OnboardingState, tourId: TourId): boolean {
  return state.hintsEnabled && !state.completedTours[tourId]
}

export function completeTour(state: OnboardingState, tourId: TourId): OnboardingState {
  return {
    ...state,
    completedTours: {
      ...state.completedTours,
      [tourId]: true,
    },
  }
}

export function disableHintsGlobally(state: OnboardingState): OnboardingState {
  return {
    ...state,
    hintsEnabled: false,
  }
}

export function enableHintsAndResetTour(state: OnboardingState, tourId: TourId): OnboardingState {
  return {
    ...state,
    hintsEnabled: true,
    completedTours: {
      ...state.completedTours,
      [tourId]: false,
    },
  }
}

export function shouldShowMicroTip(state: OnboardingState, tipId: MicroTipId): boolean {
  return state.hintsEnabled && !state.seenMicroTips[tipId]
}

export function markMicroTipSeen(state: OnboardingState, tipId: MicroTipId): OnboardingState {
  return {
    ...state,
    seenMicroTips: {
      ...state.seenMicroTips,
      [tipId]: true,
    },
  }
}

export const PITCH_TAGGER_TOUR_STEPS: TourStepDef[] = [
  {
    id: 'pitch-team-possession',
    targetId: 'team-switcher',
    placement: 'bottom-start',
    title: '1. Set Active Team & Possession',
    body: 'Pick the team in possession (hotkeys A / S) and toggle Auto-Flip, Team Only (T), or live Possession before logging.',
  },
  {
    id: 'pitch-interaction-mode',
    targetId: 'interaction-mode-bar',
    placement: 'bottom',
    title: '2. Choose Your Tagging Speed',
    body: 'Switch tap behavior anytime without losing the match clock.',
    bullets: [
      'Select Player: arms a player for the Metric Pad.',
      '1-Tap Pass: tapping any player immediately logs a pass.',
      'Full Modal: opens detailed pitch-zone & outcome inputs.',
    ],
  },
  {
    id: 'pitch-active-canvas',
    targetId: 'lineup-grid',
    altTargetIdByView: {
      grid: 'lineup-grid',
      pitch: 'pitch-map-canvas',
    },
    placement: 'right',
    title: '3. Select Players Fast',
    body: 'Tap any starter to arm them with the bright mint border. Right-click, hold, or click the ⋮ button for every metric.',
    byView: {
      pitch: {
        title: '3. Tag Directly on the Pitch',
        body: 'Tap anywhere on the turf to record XY coordinates, drag for pass arrows, or tap a numbered circle to arm that player.',
        placement: 'right',
      },
      grid: {
        title: '3. Select Players from the Lineup',
        body: 'Tap any starter card to arm them for the Metric Pad. Use Sub In on bench players for instant 1-tap swaps.',
        placement: 'right',
      },
    },
  },
  {
    id: 'pitch-metric-pad',
    targetId: 'metric-pad',
    placement: 'left',
    title: '4. One-Tap Action Pad',
    body: 'Tap any action (or press keys 1–9) to log instantly for the armed player. Hold or right-click a tile for sub-types and outcomes.',
  },
]

export const VIDEO_TAGGER_TOUR_STEPS: TourStepDef[] = [
  {
    id: 'film-source-bar',
    targetId: 'source-bar',
    placement: 'bottom-start',
    title: '1. Load Match Footage or Practice Clock',
    body: 'Pick a local MP4 (stays 100% on your device) or paste a YouTube / stream URL. No video yet? Start the Practice Clock right inside the canvas.',
  },
  {
    id: 'film-kickoff-controls',
    targetId: 'kickoff-controls',
    placement: 'bottom',
    title: '2. Sync Clock & Transport',
    body: 'Use Space (Play/Pause), J/L (±5s), or ←/→ (±2s) to scrub. Click Set Kickoff at the whistle so every event locks to exact match time.',
  },
  {
    id: 'film-player-roster',
    targetId: 'player-roster-pad',
    placement: 'right',
    title: '3. Arm a Player (or Tag Unassigned)',
    body: 'Pick a team (A / S) and click any starter—or stay on Unassigned to tag fast now and assign player names during Pass-2 review.',
  },
  {
    id: 'film-metric-pad',
    targetId: 'metric-pad',
    placement: 'left',
    title: '4. Log Actions Directly Beside Film',
    body: 'Keep your eyes on the play. Press keys 1–6 or click any tile to log instantly; hold or right-click tiles for sub-types & outcomes.',
  },
  {
    id: 'film-timeline-scrubber',
    targetId: 'timeline-scrubber',
    placement: 'top',
    title: '5. Jump & Review on the Timeline',
    body: 'Every tagged action appears as a marker on the scrubber. Click any dot to jump back 2 seconds before the play.',
  },
]

export const MICRO_TIPS: Record<MicroTipId, MicroTipDef> = {
  pitchMapTap: {
    id: 'pitchMapTap',
    targetId: 'pitch-map-canvas',
    placement: 'bottom',
    title: 'Pitch Map Tip',
    body: 'Tap the turf to capture XY coordinates before logging, drag to draw a pass vector, or click a pulsing player token to arm them.',
  },
  lineupFullModal: {
    id: 'lineupFullModal',
    targetId: 'interaction-mode-bar',
    placement: 'bottom',
    title: 'Full Modal Mode Active',
    body: 'Every player tap now opens the detailed pitch-zone, sub-type, and assist picker. Switch back to Select Player for fastest live logging.',
  },
  holdOptions: {
    id: 'holdOptions',
    targetId: 'metric-pad',
    placement: 'bottom',
    title: 'Pro Tip: Hold or Right-Click',
    body: 'Need outcomes like Off-Target, Blocked, or Header? Press & hold (or right-click) any action tile without switching modes.',
  },
}

export function getTourSteps(tourId: TourId): TourStepDef[] {
  return tourId === 'videoTagger' ? VIDEO_TAGGER_TOUR_STEPS : PITCH_TAGGER_TOUR_STEPS
}

export function resolveTourStep(
  step: TourStepDef,
  viewMode: PitchViewMode = 'grid',
): {
  targetId: string
  placement: BubblePlacement
  title: string
  body: string
  bullets?: string[]
} {
  const targetId = step.altTargetIdByView?.[viewMode] ?? step.targetId
  const override = step.byView?.[viewMode]
  return {
    targetId,
    placement: override?.placement ?? step.placement,
    title: override?.title ?? step.title,
    body: override?.body ?? step.body,
    bullets: override?.bullets ?? step.bullets,
  }
}

export interface RectBox {
  top: number
  left: number
  width: number
  height: number
  right: number
  bottom: number
}

export interface ViewportSize {
  width: number
  height: number
}

export interface PopoverSize {
  width: number
  height: number
}

export interface ComputedPopoverPos {
  top: number
  left: number
  resolvedPlacement: 'top' | 'bottom' | 'left' | 'right' | 'center'
}

export function computePopoverPosition(
  targetRect: RectBox | null,
  viewport: ViewportSize,
  popover: PopoverSize,
  preferred: BubblePlacement = 'bottom',
  margin = 14,
  gap = 14,
): ComputedPopoverPos {
  if (!targetRect || (targetRect.width === 0 && targetRect.height === 0)) {
    return {
      top: Math.max(margin, Math.round((viewport.height - popover.height) / 2)),
      left: Math.max(margin, Math.round((viewport.width - popover.width) / 2)),
      resolvedPlacement: 'center',
    }
  }

  const maxLeft = Math.max(margin, viewport.width - popover.width - margin)
  const maxTop = Math.max(margin, viewport.height - popover.height - margin)

  const clampX = (x: number) => Math.max(margin, Math.min(maxLeft, Math.round(x)))
  const clampY = (y: number) => Math.max(margin, Math.min(maxTop, Math.round(y)))

  const spaceBottom = viewport.height - targetRect.bottom - gap - margin
  const spaceTop = targetRect.top - gap - margin
  const spaceRight = viewport.width - targetRect.right - gap - margin
  const spaceLeft = targetRect.left - gap - margin

  const tryPlace = (
    p: 'top' | 'bottom' | 'bottom-start' | 'left' | 'right',
  ): ComputedPopoverPos => {
    if (p === 'bottom-start') {
      return {
        top: clampY(targetRect.bottom + gap),
        left: clampX(targetRect.left),
        resolvedPlacement: 'bottom',
      }
    }
    if (p === 'bottom') {
      return {
        top: clampY(targetRect.bottom + gap),
        left: clampX(targetRect.left + targetRect.width / 2 - popover.width / 2),
        resolvedPlacement: 'bottom',
      }
    }
    if (p === 'top') {
      return {
        top: clampY(targetRect.top - popover.height - gap),
        left: clampX(targetRect.left + targetRect.width / 2 - popover.width / 2),
        resolvedPlacement: 'top',
      }
    }
    if (p === 'right') {
      return {
        top: clampY(targetRect.top + Math.min(24, targetRect.height / 4)),
        left: clampX(targetRect.right + gap),
        resolvedPlacement: 'right',
      }
    }
    return {
      top: clampY(targetRect.top + Math.min(24, targetRect.height / 4)),
      left: clampX(targetRect.left - popover.width - gap),
      resolvedPlacement: 'left',
    }
  }

  // Pick preferred if it fits cleanly without covering target; otherwise fall back by available room
  if (preferred === 'bottom' || preferred === 'bottom-start') {
    if (spaceBottom >= popover.height) return tryPlace(preferred)
    if (spaceTop >= popover.height) return tryPlace('top')
  } else if (preferred === 'top') {
    if (spaceTop >= popover.height) return tryPlace('top')
    if (spaceBottom >= popover.height) return tryPlace('bottom')
  } else if (preferred === 'right') {
    if (spaceRight >= popover.width) return tryPlace('right')
    if (spaceLeft >= popover.width) return tryPlace('left')
    if (spaceBottom >= popover.height) return tryPlace('bottom')
    if (spaceTop >= popover.height) return tryPlace('top')
  } else if (preferred === 'left') {
    if (spaceLeft >= popover.width) return tryPlace('left')
    if (spaceRight >= popover.width) return tryPlace('right')
    if (spaceBottom >= popover.height) return tryPlace('bottom')
    if (spaceTop >= popover.height) return tryPlace('top')
  }

  // Mobile / constrained fallback: prefer bottom or top with max available room
  return spaceBottom >= spaceTop ? tryPlace('bottom') : tryPlace('top')
}

export function isTourBlockedHotkey(key: string, code?: string): boolean {
  if (code === 'Space' || key === ' ') return true
  const lower = key.toLowerCase()
  if (['a', 's', 't', 'p', 'd', 'f', 'z', 'j', 'k', 'l', '?'].includes(lower)) return true
  if (/^[1-9]$/.test(key)) return true
  return false
}
