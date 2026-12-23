'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  FOOTBALL_EVENTS,
  RUGBY_EVENTS,
  type EngineSportKind,
} from '@/lib/dataEngine/dictionary'
import {
  buildFormationTokens,
  scalePitchY,
  sortEventsByFrequency,
} from '@/lib/dataEngine/pitchGeometry'
import { DemoLineupGrid } from './DemoLineupGrid'
import { TacticalPitchSvg } from './TacticalPitchSvg'
import {
  findDemoRosterPlayer,
  getGoalPromptAction,
  getScenariosForSport,
  getSportConfig,
  getStepForTime,
  getTryPromptAction,
  isInsideOpponentPenaltyBox,
  promotePreviousPassToKeyPass,
  type DemoLedgerItem,
  type DemoPadTab,
  type DemoRosterPlayer,
  type DemoScenario,
  type DemoScenarioId,
  type DemoStep,
  type DemoSubAction,
  type DemoTrailNode,
  type DemoViewMode,
} from './demoScenarios'

const DESKTOP_W = 1440
const DESKTOP_H = 900
const MOBILE_W = 390
const MOBILE_H = 844

const FOOTBALL_PAD_TABS: { id: DemoPadTab; label: string }[] = [
  { id: 'top', label: 'Frequent' },
  { id: 'pass', label: 'Pass/Carry' },
  { id: 'attack', label: 'Attack' },
  { id: 'defense', label: 'Def/GK' },
  { id: 'setpiece', label: 'Set/Cards' },
  { id: 'all', label: 'All' },
]

const RUGBY_PAD_TABS: { id: DemoPadTab; label: string }[] = [
  { id: 'top', label: 'Frequent' },
  { id: 'attack', label: 'Attack' },
  { id: 'defense', label: 'Defense' },
  { id: 'play', label: 'Ruck/Maul' },
  { id: 'setpiece', label: 'Set-Piece' },
  { id: 'score', label: 'Score/Disc' },
  { id: 'all', label: 'All' },
]

export interface PitchCollectorDemoProps {
  sport?: EngineSportKind
  viewMode?: DemoViewMode
  initialScenarioId?: DemoScenarioId
}

export function PitchCollectorDemo({
  sport: initialSport = 'football',
  viewMode: initialViewMode = 'pitch',
  initialScenarioId,
}: PitchCollectorDemoProps) {
  const [sport, setSport] = useState<EngineSportKind>(initialSport)
  const [viewMode, setViewMode] = useState<DemoViewMode>(initialViewMode)

  const sportConfig = useMemo(() => getSportConfig(sport), [sport])
  const scenarios = useMemo(() => getScenariosForSport(sport), [sport])
  const padTabs = sport === 'rugby' ? RUGBY_PAD_TABS : FOOTBALL_PAD_TABS

  const defaultScenarioId = useMemo(() => {
    const initialList = getScenariosForSport(initialSport)
    if (initialScenarioId && initialList.some((s) => s.id === initialScenarioId)) {
      return initialScenarioId
    }
    return initialList[0].id
  }, [initialScenarioId, initialSport])

  const [scenarioId, setScenarioId] = useState<DemoScenarioId>(defaultScenarioId)
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [daylight, setDaylight] = useState(true)
  const [playing, setPlaying] = useState(true)
  const [loop, setLoop] = useState(true)
  const [speed, setSpeed] = useState<number>(1)
  const [showBubbles, setShowBubbles] = useState(true)
  const [cleanMode, setCleanMode] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const shouldClean = params.get('record') === '1' || params.get('clean') === '1'
    const rafId = shouldClean ? window.requestAnimationFrame(() => setCleanMode(true)) : null
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape') setCleanMode(false)
      else if (e.key === 'f' || e.key === 'F') setCleanMode((v) => !v)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const scenario = useMemo(
    () => scenarios.find((s) => s.id === scenarioId) ?? scenarios[0],
    [scenarioId, scenarios],
  )

  const [activeSide, setActiveSide] = useState<'home' | 'away'>(scenario.initialSide)
  const [armedPlayer, setArmedPlayer] = useState<DemoRosterPlayer>(() =>
    findDemoRosterPlayer(sport, scenario.initialSide, scenario.initialShirt),
  )
  const [capturedCoord, setCapturedCoord] = useState<{ x: number; y: number } | null>(null)
  const [zoneLabel, setZoneLabel] = useState<string | null>(null)
  const [pendingCursorCoord, setPendingCursorCoord] = useState<{ x: number; y: number } | null>(
    null,
  )
  const [trail, setTrail] = useState<DemoTrailNode[]>([])
  const [padTab, setPadTab] = useState<DemoPadTab>('top')
  const [registeredKey, setRegisteredKey] = useState<string | null>(null)
  const [registeredSlotId, setRegisteredSlotId] = useState<string | null>(null)
  const [homeScore, setHomeScore] = useState(scenario.initialHomeScore)
  const [awayScore, setAwayScore] = useState(scenario.initialAwayScore)
  const [ledger, setLedger] = useState<DemoLedgerItem[]>(scenario.baseLedger)
  const [showNextPrompt, setShowNextPrompt] = useState(false)
  const [nextPromptLabels, setNextPromptLabels] = useState<[string, string]>(
    sport === 'rugby' ? ['Offload', 'Try Scored'] : ['Shot (In Box)', 'Key Pass'],
  )
  const [showGoalPrompt, setShowGoalPrompt] = useState(false)
  const [showTryPrompt, setShowTryPrompt] = useState(false)
  const [toastText, setToastText] = useState<string | null>(null)

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 320, y: 260 })
  const [rippleKey, setRippleKey] = useState(0)
  const [stageSize, setStageSize] = useState({ width: 1280, height: 690 })

  const stageRef = useRef<HTMLDivElement | null>(null)
  const frameRef = useRef<HTMLDivElement | null>(null)
  const firedActionKeysRef = useRef<Set<string>>(new Set())
  const seqRef = useRef(0)
  const activeSideRef = useRef<'home' | 'away'>(scenario.initialSide)
  const armedPlayerRef = useRef<DemoRosterPlayer>(
    findDemoRosterPlayer(sport, scenario.initialSide, scenario.initialShirt),
  )

  const eventsList = useMemo(
    () =>
      sortEventsByFrequency(
        sport === 'rugby' ? RUGBY_EVENTS : FOOTBALL_EVENTS,
        sport,
      ),
    [sport],
  )
  const tokens = useMemo(
    () =>
      buildFormationTokens(
        sport,
        sportConfig.homeRoster.filter((p) => !p.isBench),
        sportConfig.awayRoster.filter((p) => !p.isBench),
      ),
    [sport, sportConfig.awayRoster, sportConfig.homeRoster],
  )

  const currentStep = getStepForTime(scenario, elapsedMs)

  const shownEvents = useMemo(() => {
    let base = eventsList
    if (padTab === 'top') base = eventsList.slice(0, 18)
    else if (padTab !== 'all') {
      const footballMap: Partial<Record<DemoPadTab, string[]>> = {
        attack: ['goal', 'shot'],
        pass: ['distribution', 'cross'],
        defense: ['defense', 'gk'],
        setpiece: ['other', 'discipline', 'sub'],
      }
      const rugbyMap: Partial<Record<DemoPadTab, string[]>> = {
        attack: ['rugby-attack'],
        defense: ['rugby-defense'],
        play: ['rugby-play'],
        setpiece: ['rugby-setpiece'],
        score: ['rugby-score', 'discipline', 'sub'],
      }
      const cats = (sport === 'rugby' ? rugbyMap : footballMap)[padTab] ?? []
      base = eventsList.filter((d) => cats.includes(d.category))
    }
    if (device !== 'mobile') return base
    const topSix = base.slice(0, 6)
    const stepMetrics = currentStep.actions
      .filter((a): a is Extract<DemoSubAction, { kind: 'metric' }> => a.kind === 'metric')
      .map((a) => a.eventType)
    for (const evt of stepMetrics) {
      if (!topSix.some((d) => d.eventType === evt)) {
        const match = eventsList.find((d) => d.eventType === evt)
        if (match && topSix.length > 0) {
          topSix[topSix.length - 1] = match
        }
      }
    }
    return topSix
  }, [currentStep.actions, device, eventsList, padTab, sport])

  const logicalW = device === 'desktop' ? DESKTOP_W : MOBILE_W
  const logicalH = device === 'desktop' ? DESKTOP_H : MOBILE_H

  const scale = useMemo(() => {
    if (device === 'desktop') return 1
    const availW = Math.max(280, stageSize.width - 32)
    const availH = Math.max(360, stageSize.height - 20)
    return Math.min(1, availW / (MOBILE_W + 32), availH / (MOBILE_H + 54))
  }, [device, stageSize.height, stageSize.width])

  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setStageSize({
        width: el.clientWidth || window.innerWidth,
        height: Math.max(440, window.innerHeight - Math.max(120, rect.top) - 12),
      })
    }
    update()
    const obs = new ResizeObserver(update)
    obs.observe(el)
    window.addEventListener('resize', update)
    return () => {
      obs.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  const resetForScenario = useCallback(
    (nextScenario: DemoScenario, targetSport: EngineSportKind = sport) => {
      firedActionKeysRef.current.clear()
      const initialPlayer = findDemoRosterPlayer(
        targetSport,
        nextScenario.initialSide,
        nextScenario.initialShirt,
      )
      activeSideRef.current = nextScenario.initialSide
      armedPlayerRef.current = initialPlayer
      setActiveSide(nextScenario.initialSide)
      setArmedPlayer(initialPlayer)
      setCapturedCoord(null)
      setZoneLabel(null)
      setPendingCursorCoord(null)
      setTrail([])
      setPadTab('top')
      setRegisteredKey(null)
      setRegisteredSlotId(null)
      setHomeScore(nextScenario.initialHomeScore)
      setAwayScore(nextScenario.initialAwayScore)
      setLedger(nextScenario.baseLedger)
      setShowNextPrompt(false)
      setNextPromptLabels(
        targetSport === 'rugby' ? ['Offload', 'Try Scored'] : ['Shot (In Box)', 'Key Pass'],
      )
      setShowGoalPrompt(false)
      setShowTryPrompt(false)
      setToastText(null)
    },
    [sport],
  )

  const moveCursorToSelector = useCallback(
    (selector: string | null, fallbackXY?: { x: number; y: number }) => {
      const frameEl = frameRef.current
      if (!frameEl) return
      const targetEl = selector ? frameEl.querySelector(selector) : null
      if (!targetEl) {
        if (fallbackXY) setCursorPos(fallbackXY)
        return
      }
      const frameRect = frameEl.getBoundingClientRect()
      const elRect = targetEl.getBoundingClientRect()
      const maxX = (device === 'desktop' ? frameRect.width : logicalW) - 16
      const maxY = (device === 'desktop' ? frameRect.height : logicalH) - 16
      const x = (elRect.left - frameRect.left + elRect.width / 2) / scale
      const y = (elRect.top - frameRect.top + elRect.height / 2) / scale
      setCursorPos({
        x: Math.max(16, Math.min(maxX, x)),
        y: Math.max(16, Math.min(maxY, y)),
      })
    },
    [device, logicalH, logicalW, scale],
  )

  const focusCursorForAction = useCallback(
    (action: DemoSubAction) => {
      if (action.kind === 'arm') {
        const p = findDemoRosterPlayer(sport, action.side, action.shirtNumber)
        if (viewMode === 'lineup') {
          moveCursorToSelector(`[data-demo-lineup-slot="${action.side}-${p.shirtNumber}"]`)
        } else {
          moveCursorToSelector(`[aria-label="#${p.shirtNumber} ${p.name}"]`)
        }
      } else if (action.kind === 'xy' && viewMode === 'pitch') {
        moveCursorToSelector('[data-demo-active-xy="true"]')
      } else if (action.kind === 'metric') {
        moveCursorToSelector(`[data-demo-metric="${action.eventType}"]`)
      } else if (action.kind === 'resolve-goal') {
        moveCursorToSelector('[data-demo-target="resolve-goal"]')
      } else if (action.kind === 'resolve-try') {
        moveCursorToSelector('[data-demo-target="resolve-try"]')
      } else if (action.kind === 'undo') {
        moveCursorToSelector('[data-demo-target="undo-last"]')
      }
    },
    [moveCursorToSelector, sport, viewMode],
  )

  const executeSubAction = useCallback(
    (action: DemoSubAction, silent = false) => {
      if (action.kind === 'tab') {
        setPadTab(action.tab)
        if (!silent) {
          const tabKey = `__tab__:${action.tab}`
          setRegisteredKey(tabKey)
          window.setTimeout(
            () => setRegisteredKey((cur) => (cur === tabKey ? null : cur)),
            650,
          )
        }
        return
      }

      if (action.kind === 'arm') {
        const p = findDemoRosterPlayer(sport, action.side, action.shirtNumber)
        activeSideRef.current = action.side
        armedPlayerRef.current = p
        setActiveSide(action.side)
        setArmedPlayer(p)
        setRegisteredSlotId(p.slotId)
        window.setTimeout(
          () => setRegisteredSlotId((cur) => (cur === p.slotId ? null : cur)),
          700,
        )
        if (!silent) {
          setRippleKey((k) => k + 1)
          const sel =
            viewMode === 'lineup'
              ? `[data-demo-lineup-slot="${action.side}-${p.shirtNumber}"]`
              : `[aria-label="#${p.shirtNumber} ${p.name}"]`
          window.setTimeout(() => moveCursorToSelector(sel), 20)
        }
        if (action.toast && !silent) setToastText(action.toast)
        return
      }

      if (action.kind === 'xy') {
        setCapturedCoord({ x: action.x, y: action.y })
        if (action.zoneLabel) setZoneLabel(action.zoneLabel)
        if (viewMode === 'pitch') {
          setPendingCursorCoord({ x: action.x, y: action.y })
          setTrail((prev) => [
            ...prev,
            {
              x: action.x,
              y: action.y,
              kind: action.trailKind ?? 'pass',
              connectFromPrev: action.connectFromPrev,
            },
          ])
          if (
            sport === 'football' &&
            isInsideOpponentPenaltyBox({ x: action.x, y: action.y }, activeSideRef.current)
          ) {
            const boxId = `ev-box-${++seqRef.current}`
            const receiverSide = activeSideRef.current
            const receiverName = armedPlayerRef.current.name
            setLedger((prev) => {
              const alreadyLogged =
                prev[0]?.eventType === 'box-touch' &&
                prev[0]?.playerName === receiverName &&
                prev[0]?.coord?.x === action.x &&
                prev[0]?.coord?.y === action.y
              if (alreadyLogged) return prev
              return [
                {
                  id: boxId,
                  minute: scenario.clockMinute,
                  teamSide: receiverSide,
                  playerName: receiverName,
                  eventType: 'box-touch',
                  label: 'Box Touch',
                  outcome: 'auto',
                  coord: { x: action.x, y: action.y },
                  autoChained: true,
                  badgeText: 'Auto Box Touch',
                },
                ...prev,
              ]
            })
          }
          if (!silent) {
            setRippleKey((k) => k + 1)
            window.setTimeout(() => moveCursorToSelector('[data-demo-active-xy="true"]'), 20)
          }
          if (action.toast && !silent) setToastText(action.toast)
        }
        return
      }

      if (action.kind === 'metric') {
        const id = `ev-${++seqRef.current}`
        const eventSide = action.side ?? activeSideRef.current
        const playerName = action.playerName ?? armedPlayerRef.current.name
        const delta = action.scoreDelta ?? 0
        if (delta > 0) {
          if (eventSide === 'home') setHomeScore((s) => s + delta)
          else setAwayScore((s) => s + delta)
        }
        setLedger((prev) => {
          // Avoid duplicate manual box-touch on Pitch Map if XY already auto-logged it
          if (
            viewMode === 'pitch' &&
            sport === 'football' &&
            action.eventType === 'box-touch' &&
            prev[0]?.eventType === 'box-touch' &&
            prev[0]?.playerName === playerName
          ) {
            return prev
          }
          let workingLedger = prev
          if (
            sport === 'football' &&
            (action.eventType === 'shot-in-box' || action.eventType === 'shot-out-box')
          ) {
            workingLedger = promotePreviousPassToKeyPass(prev, eventSide).ledger
          }
          const rows: DemoLedgerItem[] = [
            {
              id,
              minute: scenario.clockMinute,
              teamSide: eventSide,
              playerName,
              eventType: action.eventType,
              label: action.label,
              outcome: action.outcome,
              coord: viewMode === 'pitch' ? action.coord : undefined,
              scoreDelta: delta || undefined,
              chainGroup: action.chainGroup,
            },
          ]
          if (action.prerequisiteOpponentEvent) {
            rows.push({
              id: `${id}-pre`,
              minute: scenario.clockMinute,
              teamSide: action.prerequisiteOpponentEvent.side,
              playerName: action.prerequisiteOpponentEvent.playerName,
              eventType: action.prerequisiteOpponentEvent.eventType,
              label: action.prerequisiteOpponentEvent.label,
              outcome: action.prerequisiteOpponentEvent.outcome,
              autoChained: true,
            })
          }
          if (action.autoChainedEvent) {
            rows.unshift({
              id: `${id}-chain`,
              minute: scenario.clockMinute,
              teamSide: action.autoChainedEvent.side,
              playerName: action.autoChainedEvent.playerName,
              eventType: action.autoChainedEvent.eventType,
              label: action.autoChainedEvent.label,
              outcome: action.autoChainedEvent.outcome,
              autoChained: true,
            })
          }
          return [...rows, ...workingLedger]
        })
        setShowNextPrompt(Boolean(action.showNextPrompt))
        if (action.nextPromptLabels) setNextPromptLabels(action.nextPromptLabels)
        setShowGoalPrompt(Boolean(action.showGoalPrompt))
        setShowTryPrompt(Boolean(action.showTryPrompt))
        const shortcutIdx = eventsList.findIndex((e) => e.eventType === action.eventType)
        const keyTag =
          shortcutIdx >= 0 && shortcutIdx < 9 ? `[${shortcutIdx + 1}] ` : ''
        if (!silent) {
          setRegisteredKey(action.eventType)
          setRippleKey((k) => k + 1)
          moveCursorToSelector(`[data-demo-metric="${action.eventType}"]`)
          window.setTimeout(
            () => setRegisteredKey((cur) => (cur === action.eventType ? null : cur)),
            1050,
          )
        }
        if (action.toast && !silent) {
          setToastText(keyTag ? `Pressed ${keyTag}· ${action.toast}` : `Pressed · ${action.toast}`)
        }
        return
      }

      if (action.kind === 'resolve-goal') {
        const group = `goal-${++seqRef.current}`
        setShowGoalPrompt(false)
        setShowNextPrompt(false)
        if (action.scorerSide === 'home') setHomeScore((s) => s + 1)
        else setAwayScore((s) => s + 1)
        setLedger((prev) => [
          {
            id: `${group}-goal`,
            minute: scenario.clockMinute,
            teamSide: action.scorerSide,
            playerName: action.scorerName,
            eventType: 'goal',
            label: 'Goal',
            outcome: 'scored',
            coord: viewMode === 'pitch' ? action.coord : undefined,
            chainGroup: group,
            scoreDelta: 1,
          },
          {
            id: `${group}-assist`,
            minute: scenario.clockMinute,
            teamSide: action.scorerSide,
            playerName: action.assistName,
            eventType: 'assist',
            label: 'Assist',
            outcome: 'auto',
            autoChained: true,
            chainGroup: group,
          },
          {
            id: `${group}-gk`,
            minute: scenario.clockMinute,
            teamSide: action.gkSide,
            playerName: action.gkName,
            eventType: 'gk-save',
            label: 'GK Save',
            outcome: 'conceded',
            autoChained: true,
            chainGroup: group,
          },
          ...prev,
        ])
        if (!silent) {
          setRegisteredKey('__resolve_goal__')
          setRippleKey((k) => k + 1)
          moveCursorToSelector('[data-demo-target="resolve-goal"]')
          window.setTimeout(
            () => setRegisteredKey((cur) => (cur === '__resolve_goal__' ? null : cur)),
            1000,
          )
        }
        if (action.toast && !silent) setToastText(action.toast)
        return
      }

      if (action.kind === 'resolve-try') {
        const group = `try-${++seqRef.current}`
        const convPoints = action.addConversion ? 2 : 0
        const total = 5 + convPoints
        setShowTryPrompt(false)
        setShowNextPrompt(false)
        if (action.scorerSide === 'home') setHomeScore((s) => s + total)
        else setAwayScore((s) => s + total)
        setLedger((prev) => {
          const rows: DemoLedgerItem[] = []
          if (action.addConversion) {
            rows.push({
              id: `${group}-conv`,
              minute: scenario.clockMinute,
              teamSide: action.scorerSide,
              playerName: action.kickerName ?? 'Ntabeni Dukisa',
              eventType: 'conversion',
              label: 'Conversion',
              outcome: 'made',
              autoChained: true,
              chainGroup: group,
              scoreDelta: 2,
            })
          }
          rows.push({
            id: `${group}-try`,
            minute: scenario.clockMinute,
            teamSide: action.scorerSide,
            playerName: action.scorerName,
            eventType: 'try',
            label: 'Try',
            outcome: 'scored',
            coord: viewMode === 'pitch' ? action.coord : undefined,
            chainGroup: group,
            scoreDelta: 5,
          })
          if (action.assistName) {
            rows.push({
              id: `${group}-assist`,
              minute: scenario.clockMinute,
              teamSide: action.scorerSide,
              playerName: action.assistName,
              eventType: 'rugby-assist',
              label: 'Try / Break Assist',
              outcome: 'auto',
              autoChained: true,
              chainGroup: group,
            })
          }
          return [...rows, ...prev]
        })
        if (!silent) {
          setRegisteredKey('__resolve_try__')
          setRippleKey((k) => k + 1)
          moveCursorToSelector('[data-demo-target="resolve-try"]')
          window.setTimeout(
            () => setRegisteredKey((cur) => (cur === '__resolve_try__' ? null : cur)),
            1000,
          )
        }
        if (action.toast && !silent) setToastText(action.toast)
        return
      }

      if (action.kind === 'undo') {
        setLedger((prev) => {
          if (!prev.length) return prev
          const head = prev[0]
          if (head.chainGroup) {
            const removed = prev.filter((ev) => ev.chainGroup === head.chainGroup)
            let hDelta = 0
            let aDelta = 0
            for (const ev of removed) {
              if (!ev.scoreDelta) continue
              if (ev.teamSide === 'home') hDelta += ev.scoreDelta
              else aDelta += ev.scoreDelta
            }
            if (hDelta > 0) setHomeScore((s) => Math.max(0, s - hDelta))
            if (aDelta > 0) setAwayScore((s) => Math.max(0, s - aDelta))
            return prev.filter((ev) => ev.chainGroup !== head.chainGroup)
          }
          if (head.scoreDelta) {
            if (head.teamSide === 'home') setHomeScore((s) => Math.max(0, s - head.scoreDelta!))
            else setAwayScore((s) => Math.max(0, s - head.scoreDelta!))
          }
          return prev.slice(1)
        })
        setShowGoalPrompt(false)
        setShowTryPrompt(false)
        if (!silent) {
          setRegisteredKey('__undo__')
          setRippleKey((k) => k + 1)
          moveCursorToSelector('[data-demo-target="undo-last"]')
          window.setTimeout(
            () => setRegisteredKey((cur) => (cur === '__undo__' ? null : cur)),
            950,
          )
        }
        if (action.toast && !silent) setToastText(`Pressed Undo · ${action.toast}`)
      }
    },
    [eventsList, moveCursorToSelector, scenario.clockMinute, sport, viewMode],
  )

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const delta = (now - last) * speed
      last = now
      setElapsedMs((prev) => {
        const next = prev + delta
        if (next >= scenario.durationMs) {
          if (loop) {
            resetForScenario(scenario)
            return 0
          }
          setPlaying(false)
          return scenario.durationMs - 1
        }
        return next
      })
    }, 60)
    return () => window.clearInterval(id)
  }, [loop, playing, resetForScenario, scenario, speed])

  useEffect(() => {
    for (const step of scenario.steps) {
      for (let idx = 0; idx < step.actions.length; idx++) {
        const act = step.actions[idx]
        const key = `${scenario.id}:${step.id}:${idx}`
        const glideKey = `glide:${key}`
        if (
          act.kind !== 'tab' &&
          !(act.kind === 'xy' && viewMode === 'lineup') &&
          elapsedMs >= Math.max(0, act.atMs - 500) &&
          !firedActionKeysRef.current.has(glideKey)
        ) {
          firedActionKeysRef.current.add(glideKey)
          if (act.kind === 'xy' && viewMode === 'pitch') {
            window.setTimeout(() => {
              const frameEl = frameRef.current
              const svgEl = frameEl?.querySelector('svg[viewBox="0 0 100 64"]')
              if (!frameEl || !svgEl) return
              const frameRect = frameEl.getBoundingClientRect()
              const svgRect = svgEl.getBoundingClientRect()
              const x = (svgRect.left - frameRect.left + (act.x / 100) * svgRect.width) / scale
              const y =
                (svgRect.top - frameRect.top + (scalePitchY(act.y) / 64) * svgRect.height) / scale
              const maxX = (device === 'desktop' ? frameRect.width : logicalW) - 16
              const maxY = (device === 'desktop' ? frameRect.height : logicalH) - 16
              setCursorPos({
                x: Math.max(16, Math.min(maxX, x)),
                y: Math.max(16, Math.min(maxY, y)),
              })
            }, 0)
          } else {
            focusCursorForAction(act)
          }
        }
        if (elapsedMs >= act.atMs && !firedActionKeysRef.current.has(key)) {
          firedActionKeysRef.current.add(key)
          executeSubAction(act, false)
        }
      }
    }
  }, [device, elapsedMs, executeSubAction, focusCursorForAction, logicalH, logicalW, scale, scenario, viewMode])

  const handleSelectScenario = (nextId: DemoScenarioId) => {
    const nextScenario = scenarios.find((s) => s.id === nextId) ?? scenarios[0]
    setScenarioId(nextId)
    resetForScenario(nextScenario, sport)
    setElapsedMs(0)
    setPlaying(true)
  }

  const handleSwitchSport = (nextSport: EngineSportKind) => {
    if (nextSport === sport) return
    const nextList = getScenariosForSport(nextSport)
    const nextScenario = nextList[0]
    setSport(nextSport)
    setScenarioId(nextScenario.id)
    resetForScenario(nextScenario, nextSport)
    setElapsedMs(0)
    setPlaying(true)
  }

  const handleSwitchView = (nextView: DemoViewMode) => {
    if (nextView === viewMode) return
    setViewMode(nextView)
    resetForScenario(scenario, sport)
    setElapsedMs(0)
    setPlaying(true)
  }

  const handleRestart = () => {
    resetForScenario(scenario, sport)
    setElapsedMs(0)
    setPlaying(true)
  }

  const jumpToStep = (step: DemoStep) => {
    resetForScenario(scenario)
    for (const s of scenario.steps) {
      if (s.id < step.id) {
        s.actions.forEach((act, idx) => {
          firedActionKeysRef.current.add(`${scenario.id}:${s.id}:${idx}`)
          firedActionKeysRef.current.add(`glide:${scenario.id}:${s.id}:${idx}`)
          executeSubAction(act, true)
        })
      }
    }
    setElapsedMs(step.startMs + 20)
  }

  const handleManualPlayerSelect = (side: 'home' | 'away', player: DemoRosterPlayer) => {
    activeSideRef.current = side
    armedPlayerRef.current = player
    setActiveSide(side)
    setArmedPlayer(player)
  }

  const handleManualMetricClick = (eventType: string, label: string) => {
    setRegisteredKey(eventType)
    setLedger((prev) => [
      {
        id: `manual-${++seqRef.current}`,
        minute: scenario.clockMinute,
        teamSide: activeSide,
        playerName: armedPlayer.name,
        eventType,
        label,
        coord: viewMode === 'pitch' ? (capturedCoord ?? undefined) : undefined,
      },
      ...prev,
    ])
    setToastText(`Logged ${label} for #${armedPlayer.shirtNumber} ${armedPlayer.name} (in-memory)`)
    window.setTimeout(() => setRegisteredKey((cur) => (cur === eventType ? null : cur)), 600)
  }

  const activeTeamName = activeSide === 'home' ? sportConfig.homeName : sportConfig.awayName
  const activeRoster = activeSide === 'home' ? sportConfig.homeRoster : sportConfig.awayRoster
  const attackBanner =
    activeSide === 'home'
      ? `${sportConfig.homeName.toUpperCase()} ATTACKS RIGHT →`
      : `← ${sportConfig.awayName.toUpperCase()} ATTACKS LEFT`
  const progressPct = Math.min(100, (elapsedMs / scenario.durationMs) * 100)
  const displaySec = Math.floor(elapsedMs / 1000)
  const totalSec = Math.round(scenario.durationMs / 1000)

  const trailSegments = useMemo(() => {
    const segs: { x1: number; y1: number; x2: number; y2: number; kind: DemoTrailNode['kind'] }[] =
      []
    for (let i = 1; i < trail.length; i++) {
      if (trail[i].connectFromPrev) {
        segs.push({
          x1: trail[i - 1].x,
          y1: scalePitchY(trail[i - 1].y),
          x2: trail[i].x,
          y2: scalePitchY(trail[i].y),
          kind: trail[i].kind,
        })
      }
    }
    return segs
  }, [trail])

  const cursorTargetXY = pendingCursorCoord ?? capturedCoord
  const demoTitle =
    sport === 'rugby'
      ? viewMode === 'lineup'
        ? 'Rugby 15s Lineup Demo'
        : 'Rugby 15s Pitch Demo'
      : viewMode === 'lineup'
        ? 'Football Lineup Demo'
        : 'Football Pitch Demo'

  const activeCaption =
    viewMode === 'lineup' && currentStep.lineupCaption
      ? currentStep.lineupCaption
      : currentStep.caption

  const stepBanner = (
    <div
      className={
        device === 'mobile'
          ? 'shrink-0 border-t border-[#83c68e]/60 bg-[#07100a] px-2.5 py-1.5 text-white'
          : 'shrink-0 border-t-2 border-[#83c68e]/80 bg-[#07100a] px-3 py-1 text-white'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`shrink-0 rounded-sm bg-[#83c68e] font-mono font-bold uppercase tracking-widest text-[#07100a] ${
              device === 'mobile' ? 'px-1.5 py-0.5 text-[9.5px]' : 'px-2 py-0.5 text-[10.5px]'
            }`}
          >
            Step {currentStep.id} of {scenario.steps.length}
          </span>
          <span
            className={`headline truncate tracking-wide text-white ${device === 'mobile' ? 'text-sm' : 'text-lg leading-none xl:text-xl'}`}
          >
            {currentStep.title}
          </span>
          {device === 'desktop' && (
            <span className="hidden truncate font-mono text-[11px] text-white/90 lg:inline">
              &mdash; {activeCaption}
            </span>
          )}
        </div>
        <span
          className={`shrink-0 font-mono uppercase tracking-wider text-[#83c68e] ${
            device === 'mobile' ? 'text-[9.5px]' : 'text-[10.5px] font-semibold'
          }`}
        >
          {viewMode === 'lineup' ? 'Lineup' : 'Pitch'} &middot; {scenario.shortLabel} &middot;{' '}
          {Math.round(currentStep.startMs / 1000)}&ndash;{Math.round(currentStep.endMs / 1000)}s
        </span>
      </div>
      {device === 'mobile' && (
        <p className="mt-0.5 font-mono text-[10px] leading-snug text-white/95">
          {activeCaption}
        </p>
      )}
    </div>
  )

  return (
    <div
      className={
        cleanMode
          ? 'fixed inset-0 z-[100] flex min-h-dvh flex-col overflow-x-clip overflow-y-auto bg-[#07100a] text-white antialiased'
          : 'flex min-h-dvh flex-col bg-[#07100a] text-white antialiased'
      }
    >
      <style>{`
        @keyframes demoCursorPulse {
          0% {
            transform: translate(-50%, -50%) scale(0.45);
            opacity: 0.95;
          }
          100% {
            transform: translate(-50%, -50%) scale(2.4);
            opacity: 0;
          }
        }
        .collect-page.demo-surface[data-density="desktop"] button:not(.btn-pip) {
          min-height: 28px;
        }
        .collect-page.demo-surface[data-density="desktop"] [data-demo-metric] {
          min-height: 32px;
        }
        .collect-page.demo-surface[data-density="mobile"] button:not(.btn-pip) {
          min-height: 28px;
        }
        @media (min-height: 820px) {
          .collect-page.demo-surface[data-density="desktop"] [data-demo-metric] {
            min-height: 46px;
          }
        }
        .collect-page.demo-surface[data-theme="daylight"] .demo-ledger-active {
          background-color: #dff3e4 !important;
          border-color: #0f6e3a !important;
          color: #0b1610 !important;
        }
        .collect-page.demo-surface[data-theme="daylight"] .demo-chain-badge {
          background-color: rgba(15, 110, 58, 0.14) !important;
          color: #0b5d2f !important;
        }
      `}</style>

      {/* STUDIO TOP TOOLBAR */}
      <header className="sticky top-0 z-30 shrink-0 border-b border-white/15 bg-[#0a0f0c]/95 px-3 py-1 backdrop-blur">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <h1 className="headline whitespace-nowrap text-sm tracking-wide text-white sm:text-base">
              {demoTitle}
            </h1>

            {/* Sport Switcher Tabs */}
            <div
              className="flex rounded-sm border border-white/20 bg-[#101a14] p-0.5"
              role="tablist"
              aria-label="Sport"
            >
              {(['football', 'rugby'] as const).map((sp) => {
                const isActive = sport === sp
                return (
                  <button
                    key={sp}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSwitchSport(sp)}
                    className={`whitespace-nowrap rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'bg-[#83c68e] font-bold text-[#101a14]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {sp === 'football' ? 'Football' : 'Rugby 15s'}
                  </button>
                )
              })}
            </div>

            {/* View Mode Tabs (Pitch Map vs Lineup) */}
            <div
              className="flex rounded-sm border border-white/20 bg-[#101a14] p-0.5"
              role="tablist"
              aria-label="Input view"
            >
              {(['pitch', 'lineup'] as const).map((vw) => {
                const isActive = viewMode === vw
                return (
                  <button
                    key={vw}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSwitchView(vw)}
                    className={`whitespace-nowrap rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                      isActive
                        ? 'bg-[#83c68e] font-bold text-[#101a14]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {vw === 'pitch' ? 'Pitch Map' : 'Lineup'}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Device Switcher */}
            <div
              className="flex rounded-sm border border-white/20 bg-[#101a14] p-0.5"
              role="group"
              aria-label="Preview device viewport"
            >
              <button
                type="button"
                aria-pressed={device === 'desktop'}
                onClick={() => setDevice('desktop')}
                className={`rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  device === 'desktop'
                    ? 'bg-[#83c68e] font-bold text-[#101a14]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                aria-pressed={device === 'mobile'}
                onClick={() => setDevice('mobile')}
                className={`rounded-sm px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                  device === 'mobile'
                    ? 'bg-[#83c68e] font-bold text-[#101a14]'
                    : 'text-white/75 hover:text-white'
                }`}
              >
                Mobile
              </button>
            </div>

            {/* Playback Controls */}
            <div className="flex items-center gap-1" role="group" aria-label="Playback controls">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#101a14] hover:opacity-90"
              >
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="rounded-sm border border-white/25 bg-[#101a14] px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white hover:border-[#83c68e]"
              >
                Restart
              </button>
              <button
                type="button"
                aria-pressed={loop}
                onClick={() => setLoop((v) => !v)}
                className={`rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                  loop
                    ? 'border-[#83c68e] bg-[#16261d] text-[#83c68e]'
                    : 'border-white/20 bg-[#101a14] text-white/65'
                }`}
              >
                Loop: {loop ? 'On' : 'Off'}
              </button>
            </div>

            {/* Playback Speed Selector */}
            <div
              className="flex rounded-sm border border-white/20 bg-[#101a14] p-0.5"
              role="group"
              aria-label="Playback speed"
            >
              {[0.75, 1, 1.5, 2].map((sp) => (
                <button
                  key={sp}
                  type="button"
                  aria-pressed={speed === sp}
                  onClick={() => setSpeed(sp)}
                  className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors ${
                    speed === sp
                      ? 'bg-[#83c68e] font-bold text-[#101a14]'
                      : 'text-white/75 hover:text-white'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>

            {/* Bubbles Toggle */}
            <button
              type="button"
              aria-pressed={showBubbles}
              onClick={() => setShowBubbles((v) => !v)}
              title="Toggle translucent step explanation bubbles"
              className={`whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                showBubbles
                  ? 'border-[#83c68e] bg-[#16261d] text-[#83c68e]'
                  : 'border-white/20 bg-[#101a14] text-white/65 hover:text-white'
              }`}
            >
              Bubbles: {showBubbles ? 'On' : 'Off'}
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              aria-pressed={daylight}
              onClick={() => setDaylight((v) => !v)}
              className="rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white hover:border-[#83c68e]"
            >
              {daylight ? 'Daylight ✓' : 'Dark Mode'}
            </button>

            {/* Clean Full-Viewport HD Recording Toggle */}
            <button
              type="button"
              aria-pressed={cleanMode}
              onClick={() => setCleanMode((v) => !v)}
              title="Toggle clean full-screen HD recording view (shortcut: F / Esc)"
              className={`whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors ${
                cleanMode
                  ? 'border-[#83c68e] bg-[#83c68e] text-[#07100a]'
                  : 'border-[#83c68e]/60 bg-[#101a14] text-[#83c68e] hover:bg-[#16261d]'
              }`}
            >
              {cleanMode ? 'Exit HD' : 'Record HD'}
            </button>
          </div>
        </div>

        {/* Scenario Switcher + Step Scrubber Bar */}
        <div className="mx-auto mt-0.5 max-w-[1480px]">
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[#83c68e] transition-[width] duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 font-mono text-[9.5px] uppercase tracking-wider text-white/60">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <div
                className="flex flex-wrap rounded-sm border border-[#83c68e]/40 bg-[#101a14] p-0.5"
                role="tablist"
                aria-label="Walkthrough scenario"
              >
                {scenarios.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    role="tab"
                    aria-selected={scenarioId === sc.id}
                    title={sc.label}
                    onClick={() => handleSelectScenario(sc.id)}
                    className={`whitespace-nowrap rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-wide transition-colors ${
                      scenarioId === sc.id
                        ? 'bg-[#83c68e] font-bold text-[#101a14]'
                        : 'text-white/75 hover:text-white'
                    }`}
                  >
                    {sc.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex min-w-0 gap-1 overflow-x-auto">
                {scenario.steps.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => jumpToStep(s)}
                    className={`whitespace-nowrap rounded-sm px-1.5 py-0.5 text-[9.5px] tracking-tight transition-colors ${
                      currentStep.id === s.id
                        ? 'bg-[#83c68e] font-bold text-[#101a14]'
                        : 'border border-white/15 text-white/70 hover:border-[#83c68e]'
                    }`}
                  >
                    {s.shortLabel}
                  </button>
                ))}
              </div>
            </div>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-[#83c68e]">
              {String(displaySec).padStart(2, '0')}s / {totalSec}s
            </span>
          </div>
        </div>
      </header>

      {/* DEMO STAGE */}
      <div
        ref={stageRef}
        className={`flex w-full flex-[1_0_auto] items-start justify-center overflow-x-clip ${
          cleanMode && device === 'desktop' ? 'px-0 py-0' : 'px-2 py-2 sm:px-3'
        }`}
      >
        <div
          className={
            device === 'mobile'
              ? 'my-auto rounded-[36px] border-[8px] border-[#1f2c24] bg-[#0d1410] p-2 shadow-[0_24px_80px_rgba(0,0,0,0.65)]'
              : cleanMode
                ? 'flex w-full flex-col'
                : 'flex w-full max-w-[1600px] flex-col rounded-md border border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.6)]'
          }
        >
          {device === 'mobile' && (
            <div className="mx-auto mb-1.5 flex h-4 w-28 items-center justify-center rounded-full bg-black/80">
              <span className="h-1.5 w-12 rounded-full bg-white/20" />
            </div>
          )}

          <div
            className={`relative ${
              device === 'mobile'
                ? 'overflow-hidden rounded-[24px]'
                : 'flex w-full flex-col rounded-sm'
            }`}
            style={
              device === 'mobile'
                ? {
                    width: Math.round(logicalW * scale),
                    height: Math.round(logicalH * scale),
                  }
                : undefined
            }
          >
            <div
              ref={frameRef}
              className={`relative flex flex-col ${
                device === 'mobile' ? 'origin-top-left overflow-hidden' : 'w-full flex-1'
              }`}
              style={
                device === 'mobile'
                  ? {
                      width: logicalW,
                      height: logicalH,
                      transform: `scale(${scale})`,
                    }
                  : undefined
              }
            >
              {/* REAL COLLECTOR SURFACE */}
              <div
                data-theme={daylight ? 'daylight' : 'dark'}
                data-density={device}
                className={`collect-page demo-surface flex w-full flex-1 flex-col ${
                  device === 'mobile' ? 'gap-1.5 overflow-hidden p-2' : 'gap-1 p-1.5'
                } ${daylight ? 'bg-[#f3f6f1] text-[#0b1610]' : 'bg-[#07100a] text-white'}`}
              >
                {/* Scoreboard Strip */}
                <div className="flex shrink-0 items-center justify-between gap-3 rounded-sm border border-white/15 bg-[#0a0f0c] px-2.5 py-0.5 text-white">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className={`shrink-0 rounded-sm bg-[#83c68e] font-mono font-bold uppercase tracking-widest text-[#101a14] ${
                        device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10.5px]'
                      }`}
                    >
                      {scenario.shortLabel}
                    </span>
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span
                        className={`headline truncate ${device === 'mobile' ? 'text-sm' : 'text-xl xl:text-2xl'}`}
                      >
                        {device === 'mobile' ? sportConfig.homeShort : sportConfig.homeName}
                      </span>
                      <span
                        className={`shrink-0 px-1 font-mono font-bold tabular-nums text-accent ${
                          device === 'mobile' ? 'text-base' : 'text-xl xl:text-2xl'
                        }`}
                      >
                        {homeScore}&nbsp;-&nbsp;{awayScore}
                      </span>
                      <span
                        className={`headline truncate ${device === 'mobile' ? 'text-sm' : 'text-xl xl:text-2xl'}`}
                      >
                        {device === 'mobile' ? sportConfig.awayShort : sportConfig.awayName}
                      </span>
                    </div>
                    {device === 'desktop' && (
                      <span className="ml-2 hidden truncate font-mono text-[11px] uppercase tracking-wider text-white/65 xl:inline">
                        {scenario.subtitle}
                      </span>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-sm border border-white/20 bg-[#101a14] font-mono font-bold tabular-nums text-[#83c68e] ${
                        device === 'mobile' ? 'px-2 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'
                      }`}
                    >
                      {scenario.clockMinute}:{String(displaySec % 60).padStart(2, '0')}
                    </span>
                    {device === 'desktop' && (
                      <span
                        className={`whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider ${
                          daylight
                            ? 'border-[#0f6e3a]/50 bg-[#e9efe6] text-[#0f6e3a]'
                            : 'border-[#83c68e]/40 bg-[#16261d] text-[#83c68e]'
                        }`}
                      >
                        In-Memory
                      </span>
                    )}
                  </div>
                </div>

                {/* Team Switcher & Armed Badge */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1 rounded-sm border border-white/15 bg-[#0a0f0c] p-0.5">
                    <button
                      type="button"
                      aria-pressed={activeSide === 'home'}
                      onClick={() =>
                        handleManualPlayerSelect('home', sportConfig.homeRoster[0])
                      }
                      className={`whitespace-nowrap rounded-sm font-mono uppercase tracking-wider ${
                        device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      } ${
                        activeSide === 'home'
                          ? 'bg-[#83c68e] font-bold text-[#101a14]'
                          : 'text-white/75'
                      }`}
                    >
                      {device === 'mobile' ? sportConfig.homeShort : sportConfig.homeName}
                    </button>
                    <button
                      type="button"
                      aria-pressed={activeSide === 'away'}
                      onClick={() =>
                        handleManualPlayerSelect('away', sportConfig.awayRoster[0])
                      }
                      className={`whitespace-nowrap rounded-sm font-mono uppercase tracking-wider ${
                        device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
                      } ${
                        activeSide === 'away'
                          ? 'bg-[#83c68e] font-bold text-[#101a14]'
                          : 'text-white/75'
                      }`}
                    >
                      {device === 'mobile' ? sportConfig.awayShort : sportConfig.awayName}
                    </button>
                  </div>

                  <div className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`truncate rounded-sm border border-white/20 bg-[#0a0f0c] font-mono text-white ${
                        device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11.5px]'
                      }`}
                    >
                      Armed:{' '}
                      <strong className="text-[#83c68e]">
                        #{armedPlayer.shirtNumber} {armedPlayer.name}
                      </strong>
                    </span>
                    {viewMode === 'pitch' && capturedCoord && (
                      <span
                        className={`shrink-0 rounded-sm bg-[#83c68e] font-mono font-bold uppercase text-[#101a14] ${
                          device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
                        }`}
                      >
                        LOC {capturedCoord.x},{capturedCoord.y}
                      </span>
                    )}
                    {viewMode === 'lineup' && zoneLabel && device === 'desktop' && (
                      <span className="shrink-0 whitespace-nowrap rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#101a14]">
                        Zone: {zoneLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Main Grid */}
                <div
                  className={
                    device === 'mobile'
                      ? 'flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden'
                      : 'grid grid-cols-1 items-stretch gap-2 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,1fr)]'
                  }
                >
                  {/* Left: Pitch Map OR Position-Grouped Lineup Grid */}
                  <div
                    className={`min-w-0 rounded-sm border border-white/15 bg-[#0a0f0c] text-white ${
                      device === 'mobile'
                        ? 'shrink-0 space-y-1.5 p-2'
                        : 'flex flex-col gap-1 p-2'
                    }`}
                  >
                    <div className="flex shrink-0 items-center justify-between gap-2">
                      <p
                        className={`truncate font-mono font-bold uppercase tracking-widest text-[#83c68e] ${
                          device === 'mobile' ? 'text-[10px]' : 'text-[11px]'
                        }`}
                      >
                        {viewMode === 'lineup' ? 'Lineup' : 'Pitch Map'} &middot;{' '}
                        {device === 'mobile'
                          ? activeSide === 'home'
                            ? sportConfig.homeShort
                            : sportConfig.awayShort
                          : activeTeamName}
                      </p>
                      <span
                        className={`shrink-0 whitespace-nowrap font-mono uppercase tracking-wider text-white/70 ${
                          device === 'mobile' ? 'text-[10px]' : 'text-[11px]'
                        }`}
                      >
                        {viewMode === 'lineup'
                          ? device === 'mobile'
                            ? `${sport === 'rugby' ? '15' : '11'} + Bench`
                            : `${sport === 'rugby' ? '15 Starters' : '11 Starters'} · Bench`
                          : trail.length > 0
                            ? `${trail.length} XY Point${trail.length > 1 ? 's' : ''}`
                            : sport === 'rugby'
                              ? '15v15 · 2H Flip On'
                              : '2H Auto-Flip On'}
                      </span>
                    </div>

                    {viewMode === 'lineup' ? (
                      <div className={device === 'mobile' ? '' : 'min-h-0 flex-1 overflow-y-auto pr-0.5'}>
                        <DemoLineupGrid
                          sport={sport}
                          roster={activeRoster}
                          activeSide={activeSide}
                          armedSlotId={armedPlayer.slotId}
                          registeredSlotId={registeredSlotId}
                          compact={device === 'mobile'}
                          onSelectPlayer={(p) => handleManualPlayerSelect(activeSide, p)}
                          onSubIn={(p) => {
                            handleManualPlayerSelect(activeSide, p)
                            handleManualMetricClick('sub', 'Substitution')
                          }}
                        />
                      </div>
                    ) : (
                      <div
                        className={
                          device === 'mobile'
                            ? ''
                            : 'flex flex-1 items-center justify-center'
                        }
                      >
                        <TacticalPitchSvg
                          sportKind={sport}
                          players={tokens}
                          armedSlotId={armedPlayer.slotId}
                          attackDirectionLabel={attackBanner}
                          ballPos={capturedCoord ?? { x: 50, y: 50 }}
                          className={
                            device === 'mobile'
                              ? 'w-full h-auto block'
                              : 'block h-auto w-full max-w-full'
                          }
                          onSelectPlayer={(tok) => {
                            const list =
                              tok.teamSide === 'home'
                                ? sportConfig.homeRoster
                                : sportConfig.awayRoster
                            const found = list.find((p) => p.slotId === tok.slotId)
                            if (!found) return
                            handleManualPlayerSelect(tok.teamSide, found)
                          }}
                        >
                        {trailSegments.map((seg, i) => (
                          <line
                            key={i}
                            x1={seg.x1}
                            y1={seg.y1}
                            x2={seg.x2}
                            y2={seg.y2}
                            stroke={
                              seg.kind === 'shot'
                                ? '#f59e0b'
                                : seg.kind === 'outlet'
                                  ? '#38bdf8'
                                  : seg.kind === 'defense'
                                    ? '#fbbf24'
                                    : '#34d399'
                            }
                            strokeWidth="0.7"
                            strokeDasharray="1.6 1.1"
                            markerEnd={
                              seg.kind === 'shot' || seg.kind === 'defense'
                                ? 'url(#ki-arrow-amber)'
                                : 'url(#ki-arrow-mint)'
                            }
                          />
                        ))}

                        {trail.map((node, i) => (
                          <circle
                            key={`${node.x}-${node.y}-${i}`}
                            cx={node.x}
                            cy={scalePitchY(node.y)}
                            r={i === trail.length - 1 ? 1.9 : 1.25}
                            fill={
                              node.kind === 'defense'
                                ? 'rgba(251, 191, 36, 0.35)'
                                : node.kind === 'shot'
                                  ? 'rgba(239, 68, 68, 0.45)'
                                  : node.kind === 'outlet'
                                    ? 'rgba(56, 189, 248, 0.4)'
                                    : 'rgba(52, 211, 153, 0.4)'
                            }
                            stroke={
                              node.kind === 'defense'
                                ? '#fbbf24'
                                : node.kind === 'shot'
                                  ? '#ef4444'
                                  : node.kind === 'outlet'
                                    ? '#38bdf8'
                                    : '#34d399'
                            }
                            strokeWidth="0.45"
                          />
                        ))}

                        {cursorTargetXY && (
                          <circle
                            data-demo-active-xy="true"
                            cx={cursorTargetXY.x}
                            cy={scalePitchY(cursorTargetXY.y)}
                            r="2.8"
                            fill="transparent"
                            stroke="rgba(255,255,255,0.4)"
                            strokeDasharray="0.8 0.8"
                            strokeWidth="0.35"
                          />
                        )}
                      </TacticalPitchSvg>
                      </div>
                    )}

                    {/* Desktop In-Memory Event Ledger */}
                    {device === 'desktop' && (
                      <div className="shrink-0 border-t border-white/15 pt-1">
                        <p className="mb-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-white/70">
                          Live In-Memory Event Ledger ({ledger.length})
                        </p>
                        <ul className="space-y-0.5">
                          {ledger.slice(0, 3).map((ev, i) => (
                            <li
                              key={ev.id}
                              className={`items-center justify-between gap-2 rounded-sm border px-2 py-0.5 font-mono text-[10.5px] leading-tight xl:text-[11.5px] ${
                                i === 2 ? 'hidden [@media(min-height:740px)]:flex' : 'flex'
                              } ${
                                i === 0
                                  ? 'demo-ledger-active border-[#83c68e]/50 bg-[#14261c] text-white'
                                  : 'border-white/10 bg-[#101a14] text-white'
                              }`}
                            >
                              <span className="truncate">
                                <strong className="text-[#83c68e]">{ev.minute}&apos;</strong>{' '}
                                <span className="uppercase opacity-75">{ev.teamSide}</span>{' '}
                                &middot; <strong>{ev.playerName}</strong> &middot; {ev.eventType}
                                {ev.outcome ? ` (${ev.outcome})` : ''}
                                {ev.coord ? ` [${ev.coord.x},${ev.coord.y}]` : ''}
                              </span>
                              {ev.autoChained && (
                                <span className="demo-chain-badge shrink-0 rounded-sm bg-[#83c68e]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#83c68e]">
                                  {ev.badgeText ?? 'Auto-Chained'}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Right (or Below on Mobile): Controlled Metric Pad */}
                  <div
                    className={`min-w-0 rounded-sm border border-white/15 bg-[#0a0f0c] text-white ${
                      device === 'mobile'
                        ? 'shrink-0 space-y-1.5 p-2'
                        : 'flex flex-col gap-1 p-2'
                    }`}
                  >
                    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 pb-1">
                      <div className="min-w-0">
                        <p
                          className={`truncate font-mono font-bold uppercase tracking-widest text-[#83c68e] ${
                            device === 'mobile' ? 'text-[10px]' : 'text-[11.5px]'
                          }`}
                        >
                          Metric Pad &middot; #{armedPlayer.shirtNumber} {armedPlayer.name}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-demo-target="undo-last"
                        data-registered={registeredKey === '__undo__' ? 'true' : undefined}
                        disabled={!ledger.length}
                        onClick={() => executeSubAction({ kind: 'undo', atMs: 0 })}
                        className={`shrink-0 whitespace-nowrap rounded-sm border border-red-400/50 font-mono font-semibold uppercase tracking-wider disabled:opacity-40 ${
                          device === 'mobile' ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10.5px]'
                        }`}
                      >
                        Undo Last
                      </button>
                    </div>

                    {showNextPrompt && (
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 rounded-sm border border-[#83c68e]/60 bg-[#83c68e]/15 px-2 py-0.5">
                        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-[#83c68e]">
                          Next Logical Action
                        </span>
                        <div className="flex gap-1">
                          <span className="whitespace-nowrap rounded-sm bg-[#83c68e] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#101a14]">
                            {nextPromptLabels[0]}
                          </span>
                          <span className="whitespace-nowrap rounded-sm border border-[#83c68e]/60 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-white">
                            {nextPromptLabels[1]}
                          </span>
                        </div>
                      </div>
                    )}

                    {showGoalPrompt && (
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 rounded-sm border border-amber-400/70 bg-amber-500/20 px-2 py-0.5">
                        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-amber-300">
                          Shot On Target &middot; Resolve
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            data-demo-target="resolve-goal"
                            data-registered={registeredKey === '__resolve_goal__' ? 'true' : undefined}
                            onClick={() => executeSubAction(getGoalPromptAction(scenario))}
                            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#101a14] ring-2 ring-amber-400"
                          >
                            On Target &rarr; Goal
                          </button>
                          <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm border border-white/25 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-white/80">
                            GK Saved
                          </span>
                        </div>
                      </div>
                    )}

                    {showTryPrompt && (
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-1 rounded-sm border border-amber-400/70 bg-amber-500/20 px-2 py-0.5">
                        <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-amber-300">
                          In-Goal Threat &middot; Resolve
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            data-demo-target="resolve-try"
                            data-registered={registeredKey === '__resolve_try__' ? 'true' : undefined}
                            onClick={() => executeSubAction(getTryPromptAction(scenario))}
                            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase text-[#101a14] ring-2 ring-amber-400"
                          >
                            Try Scored (+5)
                          </button>
                          <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-sm border border-white/25 px-1.5 py-0.5 font-mono text-[9.5px] uppercase text-white/80">
                            Held Up
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Category Tabs */}
                    <div
                      className="flex shrink-0 flex-wrap items-center gap-1"
                      role="group"
                      aria-label="Metric categories"
                    >
                      {padTabs.map((t) => {
                        const tabFlashed = registeredKey === `__tab__:${t.id}`
                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={padTab === t.id}
                            data-registered={tabFlashed ? 'true' : undefined}
                            onClick={() => setPadTab(t.id)}
                            className={`shrink-0 whitespace-nowrap rounded-sm font-mono uppercase tracking-wider ${
                              device === 'mobile'
                                ? 'px-1.5 py-0.5 text-[8.5px]'
                                : 'px-2 py-0.5 text-[10px]'
                            } ${
                              padTab === t.id
                                ? 'bg-[#83c68e] font-bold text-[#101a14]'
                                : 'border border-white/25 bg-[#101a14] text-white/85 hover:border-[#83c68e]'
                            }`}
                          >
                            {t.id === 'all' ? `All (${eventsList.length})` : t.label}
                          </button>
                        )
                      })}
                    </div>

                    {/* Event Tiles */}
                    <div
                      className={`grid grid-cols-2 gap-1 sm:grid-cols-3 xl:gap-1.5 ${
                        device === 'mobile' ? '' : 'min-h-0 flex-1 content-start overflow-y-auto'
                      }`}
                    >
                      {shownEvents.map((def) => {
                        const shortcutIdx = eventsList.findIndex(
                          (e) => e.eventType === def.eventType,
                        )
                        const keyHint =
                          device === 'desktop' && shortcutIdx >= 0 && shortcutIdx < 9
                            ? String(shortcutIdx + 1)
                            : null
                        const isFlashed = registeredKey === def.eventType
                        return (
                          <button
                            key={def.eventType}
                            type="button"
                            data-demo-metric={def.eventType}
                            data-registered={isFlashed ? 'true' : undefined}
                            onClick={() => handleManualMetricClick(def.eventType, def.label)}
                            className={`relative flex min-w-0 flex-col items-start justify-center rounded-sm border text-left font-mono uppercase tracking-wide transition-all ${
                              device === 'mobile'
                                ? 'min-h-[38px] px-2 py-1 text-[10px]'
                                : 'min-h-[29px] px-2 py-0.5 text-[10.5px] xl:min-h-[36px] xl:px-2.5 xl:py-1 xl:text-[11.5px] [@media(min-height:820px)]:min-h-[42px]'
                            } ${
                              isFlashed
                                ? 'border-blue-500 bg-blue-600 text-white ring-2 ring-blue-400'
                                : 'border-[#2a4a3a] bg-[#16261d] text-white hover:border-[#83c68e]/70'
                            }`}
                          >
                            <span className={`font-semibold leading-tight ${keyHint ? 'pr-5' : ''}`}>
                              {def.label}
                            </span>
                            {keyHint && (
                              <kbd
                                aria-hidden="true"
                                className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 rounded-sm border border-white/25 bg-black/40 px-1 py-0.5 font-mono text-[9.5px] font-bold leading-none text-[#83c68e]"
                              >
                                {keyHint}
                              </kbd>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {toastText && device === 'desktop' && (
                      <div className="shrink-0 truncate rounded-sm border border-[#83c68e]/55 bg-[#101a14] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#83c68e]">
                        {toastText}
                      </div>
                    )}
                  </div>

                  {/* Mobile Compact Event Ledger */}
                  {device === 'mobile' && !(viewMode === 'lineup' && sport === 'rugby') && (
                    <div className="min-h-0 flex-1 overflow-hidden rounded-sm border border-white/15 bg-[#0a0f0c] p-2 text-white">
                      <p className="mb-1 font-mono text-[9px] uppercase tracking-widest text-white/60">
                        Recent Events ({ledger.length})
                      </p>
                      <ul className="space-y-1">
                        {ledger.slice(0, 3).map((ev) => (
                          <li
                            key={ev.id}
                            className="flex items-center justify-between gap-1.5 rounded-sm border border-white/10 bg-[#101a14] px-2 py-1 font-mono text-[9px] text-white"
                          >
                            <span className="truncate">
                              <strong className="text-[#83c68e]">{ev.minute}&apos;</strong>{' '}
                              <strong>{ev.playerName}</strong> &middot; {ev.eventType}
                              {ev.outcome ? ` (${ev.outcome})` : ''}
                            </span>
                            {ev.autoChained && (
                              <span className="shrink-0 rounded-sm bg-[#83c68e]/20 px-1 py-0.5 text-[8px] font-bold uppercase text-[#83c68e]">
                                Auto
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {stepBanner}

              {/* TRANSLUCENT FLOATING STEP BUBBLE (dismissible with X or Bubbles: On/Off) */}
              {showBubbles && (() => {
                const bubbleSurface = daylight
                  ? 'border-[#0f6e3a]/45 bg-[rgba(255,255,255,0.36)] text-[#0b1610] shadow-[0_8px_24px_rgba(11,22,16,0.12)] backdrop-blur-sm'
                  : 'border-[#83c68e]/45 bg-[rgba(7,16,10,0.3)] text-white shadow-[0_10px_28px_rgba(0,0,0,0.28)] backdrop-blur-sm'
                const badgeClass = daylight
                  ? 'bg-[#0f6e3a]/90 text-white'
                  : 'bg-[#83c68e]/90 text-[#07100a]'
                const metaClass = daylight
                  ? 'text-[#0b5d2f] font-semibold'
                  : 'text-[#83c68e] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                const titleClass = daylight
                  ? '!text-[#0b1610]'
                  : '!text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                const captionClass = daylight
                  ? 'text-[#0b1610]/95 font-medium'
                  : 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                const closeButton = (
                  <button
                    type="button"
                    data-demo-bubble-close="true"
                    aria-label="Close explanation bubble"
                    title="Close explanation bubble"
                    onClick={() => setShowBubbles(false)}
                    className={`pointer-events-auto relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border transition focus-visible:outline focus-visible:outline-2 ${
                      daylight
                        ? 'border-[#0b1610]/35 bg-[rgba(255,255,255,0.72)] text-[#0b1610] hover:border-[#0f6e3a] hover:bg-[#0f6e3a] hover:text-white focus-visible:outline-[#0f6e3a]'
                        : 'border-white/35 bg-[rgba(0,0,0,0.28)] text-white hover:border-[#83c68e] hover:bg-[rgba(0,0,0,0.55)] hover:text-[#83c68e] focus-visible:outline-[#83c68e]'
                    }`}
                  >
                    <svg
                      viewBox="0 0 16 16"
                      className="h-3.5 w-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </button>
                )
                if (device === 'mobile') {
                  return (
                    <div
                      aria-live="polite"
                      data-demo-bubble="true"
                      className={`pointer-events-none absolute bottom-16 left-2 right-2 z-30 rounded-md border px-2.5 py-1.5 transition-all duration-500 ${bubbleSurface}`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase tracking-wider ${badgeClass}`}
                          >
                            {currentStep.id}/{scenario.steps.length}
                          </span>
                          <span className={`headline truncate text-xs ${titleClass}`}>
                            {currentStep.title}
                          </span>
                        </div>
                        {closeButton}
                      </div>
                      <p className={`mt-0.5 font-mono text-[9.5px] leading-snug ${captionClass}`}>
                        {activeCaption}
                      </p>
                    </div>
                  )
                }
                return (
                  <div
                    aria-live="polite"
                    data-demo-bubble="true"
                    className={`pointer-events-none absolute bottom-[78px] right-5 z-30 w-[380px] max-w-[90vw] rounded-lg border px-3.5 py-2.5 transition-all duration-300 ease-out sm:max-w-[38vw] ${bubbleSurface}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`shrink-0 rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-widest ${badgeClass}`}
                        >
                          Step {currentStep.id} of {scenario.steps.length}
                        </span>
                        <span
                          className={`truncate font-mono text-[9.5px] uppercase tracking-wider ${metaClass}`}
                        >
                          {scenario.shortLabel}
                        </span>
                      </div>
                      {closeButton}
                    </div>
                    <p className={`headline mt-1.5 text-[15px] leading-tight ${titleClass}`}>
                      {currentStep.title}
                    </p>
                    <p className={`mt-1 font-mono text-[11px] leading-snug ${captionClass}`}>
                      {activeCaption}
                    </p>
                  </div>
                )
              })()}

              {/* VIRTUAL ANIMATED CURSOR */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 z-40"
                style={{
                  transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0)`,
                  transition: 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                <span
                  key={rippleKey}
                  className="absolute left-0 top-0 h-10 w-10 rounded-full border-2 border-red-500 bg-red-500/20"
                  style={{ animation: 'demoCursorPulse 0.65s ease-out forwards' }}
                />
                <span className="absolute left-0 top-0 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] border-red-500 bg-red-500/15 shadow-[0_0_16px_rgba(239,68,68,0.65)]">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                </span>
              </div>
            </div>
          </div>

          {device === 'mobile' && (
            <div className="mx-auto mt-2 h-1.5 w-24 rounded-full bg-white/25" />
          )}
        </div>
      </div>
    </div>
  )
}
