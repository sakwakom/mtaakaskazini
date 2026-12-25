'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { TacticalPitchSvg, buildFormationTokens } from './TacticalPitchSvg'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import {
  FOOTBALL_EVENTS,
  RUGBY_EVENTS,
  newEventUuid,
  triggersPendingOutcome,
  type EngineSportKind,
  type EventDef,
  type NextLogicalAction,
} from '@/lib/dataEngine/dictionary'
import {
  deriveAutoChainedEvents,
  getNextLogicalActions,
  resolveTapAction,
} from '@/lib/dataEngine/flow'
import { apiFetch } from '@/lib/dataEngine/apiClient'
import { sortEventsByFrequency, TIMING } from '@/lib/dataEngine/pitchGeometry'
import { useOfflineMatchSync } from '@/hooks/dataEngine/useOfflineMatchSync'
import { useOnboarding } from '@/hooks/dataEngine/useOnboarding'
import { CoachmarkMicroTip } from './CoachmarkMicroTip'
import { CoachmarkOverlay } from './CoachmarkOverlay'
import { PitchMetricPad } from './PitchMetricPad'
import { PitchMobileDock } from './PitchMobileDock'
import { PitchSubModal } from './PitchSubModal'
import { PitchShortcutsOverlay } from './PitchShortcutsOverlay'
import {
  applySubstitutionSwap,
  flipPitchCoords,
  formatMatchClock,
  getNumericShortcutDefs,
  shouldAutoFlipPossession,
  triggerTapHaptic,
  type MatchPeriod,
} from '@/lib/dataEngine/pitchTagging'
import {
  enqueueOfflineEvent,
  type QueuedEventPayload,
} from '@/lib/dataEngine/offlineQueue'

export interface RosterSlot {
  slotId: string
  squadPlayerId?: number | string | null
  name: string
  shirtNumber?: number | null
  position?: string | null
  isStarter: boolean
}

export interface CollectorMatchProp {
  id: string
  label: string
  sportKind: EngineSportKind
  homeName: string
  awayName: string
  status: 'scheduled' | 'live' | 'halftime' | 'finished' | 'cancelled'
  currentMinute: number
  collectionMode: 'single-agent' | 'dual-agent'
  liveSyncApproved: boolean
  approvalStatus: string
  homeRoster: RosterSlot[]
  awayRoster: RosterSlot[]
}

const DEFAULT_FOOTBALL_POS = ['GK', 'RB', 'CB', 'CB', 'LB', 'MID', 'MID', 'MID', 'RW', 'S', 'LW']



function defaultRugbyPos(shirt: number): string {
  if (shirt <= 8) return 'FWD'
  if (shirt === 9) return 'SH'
  if (shirt === 10) return 'FH'
  return 'BACK'
}

function buildFallbackRoster(side: 'home' | 'away', sportKind: EngineSportKind): RosterSlot[] {
  const count = sportKind === 'rugby' ? 15 : 11
  return Array.from({ length: count }, (_, i) => ({
    slotId: `${side}-${i + 1}`,
    name: `${side === 'home' ? 'Home' : 'Away'} #${i + 1}`,
    shirtNumber: i + 1,
    position: sportKind === 'football' ? DEFAULT_FOOTBALL_POS[i] || 'MID' : defaultRugbyPos(i + 1),
    isStarter: true,
  }))
}

export function PitchCollector({
  initialMatch,
  initialLedger,
  canExportCsv,
  dualJoinPath = null,
  currentUserId = null,
}: {
  initialMatch: CollectorMatchProp
  initialLedger: LedgerRow[]
  canExportCsv: boolean
  dualJoinPath?: string | null
  currentUserId?: string | null
}) {
  const [match, setMatch] = useState<CollectorMatchProp>(initialMatch)
  const {
    serverLedger,
    queued,
    online,
    syncing,
    retrying,
    syncError,
    setSyncError,
    refreshQueue,
    syncNow,
  } = useOfflineMatchSync(match.id, initialLedger, { pollLive: match.status === 'live' })
  const onboarding = useOnboarding('pitchTagger', currentUserId)
  const [copiedJoin, setCopiedJoin] = useState(false)
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const regActionTokenRef = useRef(0)
  const regPlayerTokenRef = useRef(0)
  const clockAnchorRef = useRef<{ startedAtMs: number; baseSeconds: number } | null>(null)
  const matchSecondRef = useRef(0)
  const lastSyncedMinRef = useRef(initialMatch.currentMinute || 0)
  const [submittingModal, setSubmittingModal] = useState(false)

  const [activeSide, setActiveSide] = useState<'home' | 'away'>('home')
  const [period, setPeriod] = useState<MatchPeriod>('1H')
  const [clockRunning, setClockRunning] = useState(initialMatch.status === 'live')
  const [minute, setMinute] = useState<number>(initialMatch.currentMinute || 0)
  const [displaySecond, setDisplaySecond] = useState<number>(0)

  const [selectedSlot, setSelectedSlot] = useState<{ side: 'home' | 'away'; player: RosterSlot } | null>(null)
  const [selectedDef, setSelectedDef] = useState<EventDef | null>(null)
  const [modalCat, setModalCat] = useState<string>('all')
  const [chosenOutcome, setChosenOutcome] = useState<string>('')
  const [chosenSubType, setChosenSubType] = useState<string>('')
  const [secondarySlotId, setSecondarySlotId] = useState<string>('')
  const [pitchZone, setPitchZone] = useState<{ x: number; y: number; label: string } | null>(null)

  const [showPossBar, setShowPossBar] = useState(initialMatch.sportKind === 'rugby')
  const [possState, setPossState] = useState<string>('dead')

  const [pendingGkShot, setPendingGkShot] = useState<{
    shotUuid: string
    shotTeamSide: 'home' | 'away'
    minute: number
    shooterSlot?: string
    shooterSquadPlayerId?: number | string | null
    shooterName?: string
  } | null>(null)
  const [quickTapMode, setQuickTapMode] = useState(true)
  const [flowPrompt, setFlowPrompt] = useState<{
    sourceSide: 'home' | 'away'
    sourceLabel: string
    linkedEventUuid: string
    actions: NextLogicalAction[]
  } | null>(null)
  const tapTimerRef = useRef<{ key: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const [registeredActionKey, setRegisteredActionKey] = useState<string | null>(null)
  const [squadView, setSquadView] = useState<'grid' | 'pitch'>('grid')
  const [playerTapMode, setPlayerTapMode] = useState<'select' | 'pass' | 'modal'>('select')
  const [registeredPlayerSlot, setRegisteredPlayerSlot] = useState<string | null>(null)
  const [lastPassNote, setLastPassNote] = useState<string>('')
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdTriggeredRef = useRef(false)
  const playerPointerHandledRef = useRef(false)
  const playerTapRef = useRef<{ slotId: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const lastPasserRef = useRef<{ side: 'home' | 'away'; slotId: string; name: string } | null>(null)
  const [desktopTarget, setDesktopTarget] = useState<{ side: 'home' | 'away'; player: RosterSlot } | null>(null)

  // New touchline & PC/TV tagging UX state
  const [unassignedMode, setUnassignedMode] = useState(false)
  const [autoFlipPossession, setAutoFlipPossession] = useState(true)
  const [flipDirection2H, setFlipDirection2H] = useState(true)
  const [daylightMode, setDaylightMode] = useState(false)
  const [tvMode, setTvMode] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [subIncoming, setSubIncoming] = useState<RosterSlot | null>(null)
  const [capturedCoord, setCapturedCoord] = useState<{ x: number; y: number } | null>(null)
  const [capturedEndCoord, setCapturedEndCoord] = useState<{ x: number; y: number } | null>(null)
  const pitchSvgRef = useRef<SVGSVGElement | null>(null)
  const pitchDragStartRef = useRef<{ x: number; y: number } | null>(null)
  const [tapToast, setTapToast] = useState<{ id: number; text: string; eventUuid?: string } | null>(null)
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const toastSeqRef = useRef(0)

  const [showRosterEdit, setShowRosterEdit] = useState(false)
  const [newPlayerName, setNewPlayerName] = useState('')
  const [newPlayerShirt, setNewPlayerShirt] = useState('')
  const [newPlayerPos, setNewPlayerPos] = useState(initialMatch.sportKind === 'rugby' ? 'FWD' : 'MID')

  const homeRoster = useMemo(
    () =>
      match.homeRoster.length
        ? match.homeRoster
        : buildFallbackRoster('home', match.sportKind),
    [match.homeRoster, match.sportKind],
  )
  const awayRoster = useMemo(
    () =>
      match.awayRoster.length
        ? match.awayRoster
        : buildFallbackRoster('away', match.sportKind),
    [match.awayRoster, match.sportKind],
  )

  const [prevInitialMatch, setPrevInitialMatch] = useState(initialMatch)
  if (prevInitialMatch !== initialMatch) {
    setPrevInitialMatch(initialMatch)
    setMatch(initialMatch)
    setClockRunning(initialMatch.status === 'live')
    setMinute(initialMatch.currentMinute || 0)
  }

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) clearTimeout(tapTimerRef.current.timer)
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
      if (playerTapRef.current) clearTimeout(playerTapRef.current.timer)
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (!selectedSlot && !pendingGkShot) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSlot(null)
        setSelectedDef(null)
        setPendingGkShot(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedSlot, pendingGkShot])

  useEffect(() => {
    if (!clockRunning) {
      clockAnchorRef.current = null
      return
    }
    clockAnchorRef.current = {
      startedAtMs: Date.now(),
      baseSeconds: minute * 60 + matchSecondRef.current,
    }
    const syncFromAnchor = () => {
      const anchor = clockAnchorRef.current
      if (!anchor) return
      const totalSec =
        anchor.baseSeconds + Math.max(0, Math.floor((Date.now() - anchor.startedAtMs) / 1000))
      const nextMin = Math.min(150, Math.floor(totalSec / 60))
      const nextSec = totalSec % 60
      matchSecondRef.current = nextSec
      setMinute(nextMin)
      setDisplaySecond(nextSec)
      if (nextMin !== lastSyncedMinRef.current) {
        lastSyncedMinRef.current = nextMin
        updateMatchMeta({ currentMinute: nextMin })
      }
    }
    const t = setInterval(syncFromAnchor, 1000)
    const onVis = () => {
      if (document.visibilityState === 'visible') syncFromAnchor()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', onVis)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clockRunning, match.id])

  const mergedLedger = useMemo<LedgerRow[]>(() => {
    const byUuid = new Map<string, LedgerRow>()
    for (const r of serverLedger) byUuid.set(r.eventUuid, r)
    for (const q of queued) {
      if (byUuid.has(q.eventUuid)) continue
      const defList = match.sportKind === 'football' ? FOOTBALL_EVENTS : RUGBY_EVENTS
      const def = defList.find((d) => d.eventType === q.eventType)
      byUuid.set(q.eventUuid, {
        eventUuid: q.eventUuid,
        sportKind: match.sportKind,
        teamSide: q.teamSide,
        playerSlot: q.playerSlot,
        squadPlayerId: q.squadPlayerId,
        playerName: q.playerName,
        category: q.revokesEventUuid ? 'revoke' : def?.category || 'other',
        eventType: q.revokesEventUuid ? 'revoke' : q.eventType,
        outcome: q.outcome,
        subType: q.subType,
        secondaryPlayerSlot: q.secondaryPlayerSlot,
        secondaryPlayerName: q.secondaryPlayerName,
        minute: q.minute,
        second: q.second ?? 0,
        period: q.period ?? '1H',
        pitchX: q.pitchX,
        pitchY: q.pitchY,
        ledgerStatus: triggersPendingOutcome(match.sportKind, q.eventType, q.outcome)
          ? 'pending_outcome'
          : 'resolved',
        linkedEventUuid: q.linkedEventUuid,
        revokesEventUuid: q.revokesEventUuid,
        recordedAt: q.recordedAt,
      })
    }
    return Array.from(byUuid.values())
  }, [match.sportKind, queued, serverLedger])

  const compiled = useMemo(
    () =>
      compileMatchLedger(mergedLedger, match.sportKind, {
        rosters: { home: homeRoster, away: awayRoster },
      }),
    [awayRoster, homeRoster, match.sportKind, mergedLedger],
  )

  const pendingPrompts = useMemo(() => {
    const set = new Set(compiled.pendingOutcomes)
    return mergedLedger.filter((r) => set.has(r.eventUuid))
  }, [compiled.pendingOutcomes, mergedLedger])

  const activeFeed = useMemo(() => {
    const revoked = new Set<string>()
    for (const r of mergedLedger) {
      if (r.revokesEventUuid) revoked.add(r.revokesEventUuid)
      if (r.ledgerStatus === 'revoked') revoked.add(r.eventUuid)
    }
    return mergedLedger
      .filter(
        (r) =>
          !r.revokesEventUuid &&
          r.eventType !== 'revoke' &&
          r.eventType !== 'possession-state' &&
          !revoked.has(r.eventUuid),
      )
      .sort((a, b) => b.minute - a.minute || (b.second ?? 0) - (a.second ?? 0) || b.eventUuid.localeCompare(a.eventUuid))
  }, [mergedLedger])

  async function updateMatchMeta(patch: Record<string, unknown>) {
    setMatch((prev) => ({ ...prev, ...(patch as any) }))
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      const res = await apiFetch(`/api/data-engine/matches/${match.id}/state`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      })
      if (!res.ok) setSyncError(res.error || 'Could not update match metadata.')
    }
  }

  function nextEventSecond(): number {
    if (clockRunning) return matchSecondRef.current
    const s = matchSecondRef.current
    matchSecondRef.current = (s + 1) % 60
    return s
  }

  function showToast(text: string, eventUuid?: string) {
    const id = ++toastSeqRef.current
    setTapToast({ id, text, eventUuid })
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setTapToast((prev) => (prev?.id === id ? null : prev))
    }, 3200)
  }

  function nudgeClockSeconds(deltaSec: number) {
    const curTotal = minute * 60 + matchSecondRef.current
    const nextTotal = Math.max(0, Math.min(150 * 60, curTotal + deltaSec))
    const nextMin = Math.floor(nextTotal / 60)
    const nextSec = nextTotal % 60
    matchSecondRef.current = nextSec
    setMinute(nextMin)
    setDisplaySecond(nextSec)
    if (clockAnchorRef.current) {
      clockAnchorRef.current = { startedAtMs: Date.now(), baseSeconds: nextTotal }
    }
    if (nextMin !== lastSyncedMinRef.current) {
      lastSyncedMinRef.current = nextMin
      updateMatchMeta({ currentMinute: nextMin })
    }
  }

  function setClockMinute(nextMin: number) {
    const clamped = Math.max(0, Math.min(150, nextMin))
    setMinute(clamped)
    setDisplaySecond(0)
    lastSyncedMinRef.current = clamped
    matchSecondRef.current = 0
    if (clockAnchorRef.current) {
      clockAnchorRef.current = { startedAtMs: Date.now(), baseSeconds: clamped * 60 }
    }
    updateMatchMeta({ currentMinute: clamped })
  }

  function switchTeam(nextSide: 'home' | 'away') {
    setActiveSide(nextSide)
    const roster = nextSide === 'home' ? homeRoster : awayRoster
    if (desktopTarget && desktopTarget.side !== nextSide && roster[0]) {
      setDesktopTarget({ side: nextSide, player: roster[0] })
    }
  }

  async function recordEvent(payload: QueuedEventPayload): Promise<boolean> {
    try {
      const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
        match.sportKind,
        payload,
        activeFeed,
      )
      const tok = ++regActionTokenRef.current
      setRegisteredActionKey(enrichedPrimary.eventType)
      setTimeout(() => {
        if (regActionTokenRef.current === tok) setRegisteredActionKey(null)
      }, TIMING.REGISTER_FLASH_MS)

      triggerTapHaptic(20)
      await enqueueOfflineEvent(match.id, enrichedPrimary)
      for (const extra of extraEvents) {
        await enqueueOfflineEvent(match.id, extra)
      }
      await refreshQueue()

      // Auto-flip active team on clear turnovers / defensive wins (non-revoke events only)
      let flippedNote = ''
      if (
        autoFlipPossession &&
        enrichedPrimary.eventType !== 'revoke' &&
        enrichedPrimary.eventType !== 'possession-state' &&
        shouldAutoFlipPossession(match.sportKind, enrichedPrimary.eventType, enrichedPrimary.outcome) === 'flip-to-opponent'
      ) {
        const oppSide: 'home' | 'away' = enrichedPrimary.teamSide === 'home' ? 'away' : 'home'
        switchTeam(oppSide)
        flippedNote = ` → ${oppSide === 'home' ? match.homeName : match.awayName}`
      }

      if (enrichedPrimary.eventType !== 'revoke' && enrichedPrimary.eventType !== 'possession-state') {
        const clk = formatMatchClock(
          enrichedPrimary.minute,
          enrichedPrimary.second ?? displaySecond,
          (enrichedPrimary.period as MatchPeriod) || period,
          match.sportKind,
        )
        const who = enrichedPrimary.playerName || `${enrichedPrimary.teamSide.toUpperCase()} (Unassigned)`
        showToast(`${clk.label} · ${who} · ${enrichedPrimary.eventType}${flippedNote}`, enrichedPrimary.eventUuid)
      }

      const next = getNextLogicalActions(match.sportKind, enrichedPrimary.eventType)
      if (next.length > 0 && enrichedPrimary.eventType !== 'possession-state') {
        setFlowPrompt({
          sourceSide: enrichedPrimary.teamSide,
          sourceLabel: `${enrichedPrimary.playerName || enrichedPrimary.teamSide.toUpperCase()} · ${enrichedPrimary.eventType}`,
          linkedEventUuid: enrichedPrimary.eventUuid,
          actions: next,
        })
      }
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        syncNow().catch((err: any) => {
          setSyncError(err?.message || 'Background sync failed; event queued offline.')
        })
      }
      return true
    } catch (err: any) {
      setSyncError(err?.message || 'Could not record event. Please retry.')
      return false
    }
  }

  async function switchPossession(
    key: string,
    teamSide: 'home' | 'away',
    outcome: 'in-play' | 'dead',
    subType?: 'own-half' | 'opp-half',
  ) {
    setPossState(key)
    await recordEvent({
      eventUuid: newEventUuid(),
      teamSide,
      eventType: 'possession-state',
      outcome,
      subType,
      minute,
      second: nextEventSecond(),
      period,
      recordedAt: new Date().toISOString(),
    })
  }

  async function submitModalEvent() {
    if (!selectedSlot || !selectedDef || submittingModal) return
    setSubmittingModal(true)
    try {
      const uuid = newEventUuid()
      const roster = selectedSlot.side === 'home' ? homeRoster : awayRoster
      const livePlayer = roster.find((r) => r.slotId === selectedSlot.player.slotId) ?? selectedSlot.player
      const secPlayer = secondarySlotId ? roster.find((r) => r.slotId === secondarySlotId) : null

      const outcomeVal = chosenOutcome || selectedDef.outcomes?.[0] || undefined
      const subTypeVal = chosenSubType || selectedDef.subTypes?.[0] || undefined

      const ok = await recordEvent({
        eventUuid: uuid,
        teamSide: selectedSlot.side,
        playerSlot: livePlayer.slotId,
        squadPlayerId: livePlayer.squadPlayerId ?? undefined,
        playerName: livePlayer.name,
        eventType: selectedDef.eventType,
        outcome: outcomeVal,
        subType: subTypeVal,
        secondaryPlayerSlot: secPlayer?.slotId,
        secondaryPlayerName: secPlayer?.name,
        pitchX: pitchZone?.x,
        pitchY: pitchZone?.y,
        minute,
        second: nextEventSecond(),
        period,
        recordedAt: new Date().toISOString(),
      })
      if (!ok) return

      const needsSingleGkPrompt =
        match.collectionMode === 'single-agent' &&
        triggersPendingOutcome(match.sportKind, selectedDef.eventType, outcomeVal)

      const shotSide = selectedSlot.side
      setSelectedSlot(null)
      setSelectedDef(null)
      setChosenOutcome('')
      setChosenSubType('')
      setSecondarySlotId('')
      setPitchZone(null)
      setModalCat('all')

      if (needsSingleGkPrompt) {
        setPendingGkShot({
          shotUuid: uuid,
          shotTeamSide: shotSide,
          minute,
          shooterSlot: livePlayer.slotId,
          shooterSquadPlayerId: livePlayer.squadPlayerId ?? null,
          shooterName: livePlayer.name,
        })
      }
    } finally {
      setSubmittingModal(false)
    }
  }

  async function quickRecordTap(def: EventDef, tapCount: 1 | 2) {
    if (!selectedSlot) return
    const roster = selectedSlot.side === 'home' ? homeRoster : awayRoster
    const livePlayer = roster.find((r) => r.slotId === selectedSlot.player.slotId) ?? selectedSlot.player
    const resolved = resolveTapAction(def, tapCount)
    const uuid = newEventUuid()
    const ok = await recordEvent({
      eventUuid: uuid,
      teamSide: selectedSlot.side,
      playerSlot: livePlayer.slotId,
      squadPlayerId: livePlayer.squadPlayerId ?? undefined,
      playerName: livePlayer.name,
      eventType: resolved.eventType,
      outcome: resolved.outcome,
      subType: def.subTypes?.[0],
      minute,
      second: nextEventSecond(),
      period,
      recordedAt: new Date().toISOString(),
    })
    if (!ok) return
    const needsSingleGkPrompt =
      match.collectionMode === 'single-agent' &&
      triggersPendingOutcome(match.sportKind, resolved.eventType, resolved.outcome)
    const shotSide = selectedSlot.side
    setSelectedSlot(null)
    setSelectedDef(null)
    setModalCat('all')
    if (needsSingleGkPrompt) {
      setPendingGkShot({
        shotUuid: uuid,
        shotTeamSide: shotSide,
        minute,
        shooterSlot: livePlayer.slotId,
        shooterSquadPlayerId: livePlayer.squadPlayerId ?? null,
        shooterName: livePlayer.name,
      })
    }
  }

  function handleActionTileClick(def: EventDef) {
    const supportsDualTap =
      quickTapMode && Boolean(def.singleTapOutcome || def.oppositeEventType)
    if (!supportsDualTap) {
      setSelectedDef(def)
      setChosenOutcome(def.outcomes?.[0] || '')
      setChosenSubType(def.subTypes?.[0] || '')
      setSecondarySlotId('')
      return
    }
    const key = `${selectedSlot?.player.slotId}:${def.eventType}`
    if (tapTimerRef.current && tapTimerRef.current.key === key) {
      clearTimeout(tapTimerRef.current.timer)
      tapTimerRef.current = null
      quickRecordTap(def, 2)
      return
    }
    if (tapTimerRef.current) clearTimeout(tapTimerRef.current.timer)
    const timer = setTimeout(() => {
      tapTimerRef.current = null
      quickRecordTap(def, 1)
    }, TIMING.DOUBLE_TAP_MS)
    tapTimerRef.current = { key, timer }
  }

  async function logPlayerTouchlinePass(side: 'home' | 'away', player: RosterSlot, complete: boolean) {
    const isRugby = match.sportKind === 'rugby'
    const prev = lastPasserRef.current
    const isTeammateLink =
      prev && prev.side === side && prev.slotId !== player.slotId

    const uuid = newEventUuid()
    const pTok = ++regPlayerTokenRef.current
    setRegisteredPlayerSlot(player.slotId)
    setTimeout(() => {
      if (regPlayerTokenRef.current === pTok) setRegisteredPlayerSlot(null)
    }, TIMING.REGISTER_FLASH_MS)

    const ok = await recordEvent({
      eventUuid: uuid,
      teamSide: side,
      playerSlot: player.slotId,
      squadPlayerId: player.squadPlayerId ?? undefined,
      playerName: player.name,
      eventType: isRugby ? 'rugby-pass' : 'pass',
      outcome: complete ? 'complete' : isRugby ? 'bad-pass' : 'incomplete',
      secondaryPlayerSlot: isTeammateLink ? prev.slotId : undefined,
      secondaryPlayerName: isTeammateLink ? prev.name : undefined,
      minute,
      second: nextEventSecond(),
      period,
      recordedAt: new Date().toISOString(),
    })
    if (!ok) return

    setDesktopTarget({ side, player })
    if (complete) {
      lastPasserRef.current = { side, slotId: player.slotId, name: player.name }
      setLastPassNote(`Pass: #${player.shirtNumber ?? '-'} ${player.name}`)
    } else {
      lastPasserRef.current = null
      setLastPassNote(`Incomplete Pass: #${player.shirtNumber ?? '-'} ${player.name}`)
    }
  }

  const activeDesktopTarget =
    desktopTarget ?? { side: activeSide, player: (activeSide === 'home' ? homeRoster : awayRoster)[0] }

  function openPlayerMenu(side: 'home' | 'away', player: RosterSlot) {
    setDesktopTarget({ side, player })
    setSelectedSlot({ side, player })
    setSelectedDef(null)
  }

  async function logDesktopMetric(def: EventDef, overrideOutcome?: string, overrideSubType?: string) {
    const resolved = resolveTapAction(def, 1)
    const outcomeVal = overrideOutcome ?? resolved.outcome
    const subVal = overrideSubType ?? def.subTypes?.[0]
    const uuid = newEventUuid()
    const targetSide = unassignedMode ? activeSide : activeDesktopTarget?.side || activeSide
    const targetPlayer = unassignedMode ? undefined : activeDesktopTarget?.player
    const isSecondHalf = period === '2H' || period === 'ET2'
    const shouldFlip = flipDirection2H && isSecondHalf
    const finalCoord = capturedCoord ? flipPitchCoords(capturedCoord, shouldFlip) : null

    const ok = await recordEvent({
      eventUuid: uuid,
      teamSide: targetSide,
      playerSlot: targetPlayer?.slotId,
      squadPlayerId: targetPlayer?.squadPlayerId ?? undefined,
      playerName: targetPlayer?.name,
      eventType: resolved.eventType,
      outcome: outcomeVal,
      subType: subVal,
      pitchX: finalCoord?.x,
      pitchY: finalCoord?.y,
      minute,
      second: nextEventSecond(),
      period,
      recordedAt: new Date().toISOString(),
    })
    if (!ok) return
    if (capturedCoord) {
      setCapturedCoord(null)
      setCapturedEndCoord(null)
    }
    if (match.collectionMode === 'single-agent' && triggersPendingOutcome(match.sportKind, resolved.eventType, outcomeVal)) {
      setPendingGkShot({
        shotUuid: uuid,
        shotTeamSide: targetSide,
        minute,
        shooterSlot: targetPlayer?.slotId,
        shooterSquadPlayerId: targetPlayer?.squadPlayerId ?? null,
        shooterName: targetPlayer?.name,
      })
    }
  }

  function selectDesktopPlayer(side: 'home' | 'away', player: RosterSlot) {
    setUnassignedMode(false)
    setActiveSide(side)
    setDesktopTarget({ side, player })
  }

  async function confirmSubstitutionSwap(outgoing: RosterSlot) {
    if (!subIncoming) return
    const currentRoster = activeSide === 'home' ? homeRoster : awayRoster
    const updated = applySubstitutionSwap(currentRoster, outgoing.slotId, subIncoming.slotId)
    if (!updated) {
      setSyncError('Could not swap those players.')
      setSubIncoming(null)
      return
    }
    await recordEvent({
      eventUuid: newEventUuid(),
      teamSide: activeSide,
      playerSlot: subIncoming.slotId,
      squadPlayerId: subIncoming.squadPlayerId ?? undefined,
      playerName: subIncoming.name,
      secondaryPlayerSlot: outgoing.slotId,
      secondaryPlayerName: outgoing.name,
      eventType: 'sub',
      outcome: 'complete',
      minute,
      second: nextEventSecond(),
      period,
      recordedAt: new Date().toISOString(),
    })
    await updateMatchMeta(activeSide === 'home' ? { homeRoster: updated } : { awayRoster: updated })
    setDesktopTarget({ side: activeSide, player: { ...subIncoming, isStarter: true } })
    setUnassignedMode(false)
    setSubIncoming(null)
  }

  function clientPointToPitch(e: React.PointerEvent<SVGSVGElement>): { x: number; y: number } | null {
    const svg = pitchSvgRef.current
    if (!svg) return null
    const rect = svg.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const rawX = ((e.clientX - rect.left) / rect.width) * 100
    const rawY = ((e.clientY - rect.top) / rect.height) * 100
    return {
      x: Math.round(Math.max(0, Math.min(100, rawX)) * 10) / 10,
      y: Math.round(Math.max(0, Math.min(100, rawY)) * 10) / 10,
    }
  }

  function handlePlayerPointerDown(side: 'home' | 'away', player: RosterSlot) {
    holdTriggeredRef.current = false
    playerPointerHandledRef.current = false
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true
      if (playerTapRef.current) {
        clearTimeout(playerTapRef.current.timer)
        playerTapRef.current = null
      }
      openPlayerMenu(side, player)
    }, TIMING.HOLD_MS)
  }

  function handlePlayerActivate(side: 'home' | 'away', player: RosterSlot) {
    if (playerTapMode === 'modal') {
      openPlayerMenu(side, player)
      return
    }
    if (playerTapMode === 'select') {
      selectDesktopPlayer(side, player)
      return
    }
    const key = `${side}:${player.slotId}`
    if (playerTapRef.current && playerTapRef.current.slotId === key) {
      clearTimeout(playerTapRef.current.timer)
      playerTapRef.current = null
      logPlayerTouchlinePass(side, player, false)
      return
    }
    if (playerTapRef.current) clearTimeout(playerTapRef.current.timer)
    const timer = setTimeout(() => {
      playerTapRef.current = null
      logPlayerTouchlinePass(side, player, true)
    }, TIMING.DOUBLE_TAP_MS)
    playerTapRef.current = { slotId: key, timer }
  }

  function handlePlayerPointerUp(side: 'home' | 'away', player: RosterSlot) {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    playerPointerHandledRef.current = true
    if (holdTriggeredRef.current) return
    handlePlayerActivate(side, player)
  }

  function handlePlayerClick(side: 'home' | 'away', player: RosterSlot) {
    if (playerPointerHandledRef.current) {
      playerPointerHandledRef.current = false
      return
    }
    handlePlayerActivate(side, player)
  }

  async function triggerNextAction(act: NextLogicalAction) {
    if (!flowPrompt) return
    const targetSide =
      act.teamSide === 'same'
        ? flowPrompt.sourceSide
        : flowPrompt.sourceSide === 'home' ? 'away' : 'home'
    const targetRoster = targetSide === 'home' ? homeRoster : awayRoster
    const defaultPlayer =
      act.eventType === 'gk-save'
        ? targetRoster.find((p) => p.position === 'GK') || targetRoster[0]
        : undefined
    await recordEvent({
      eventUuid: newEventUuid(),
      teamSide: targetSide,
      playerSlot: defaultPlayer?.slotId,
      squadPlayerId: defaultPlayer?.squadPlayerId ?? undefined,
      playerName: defaultPlayer?.name,
      eventType: act.eventType,
      outcome: act.outcome,
      subType: act.subType,
      minute,
      second: nextEventSecond(),
      period,
      linkedEventUuid: flowPrompt.linkedEventUuid,
      recordedAt: new Date().toISOString(),
    })
    setFlowPrompt(null)
  }

  async function resolveGkAction(outcome: 'saved' | 'conceded', gkSlot?: RosterSlot) {
    if (!pendingGkShot) return
    const gkSide = pendingGkShot.shotTeamSide === 'home' ? 'away' : 'home'
    const oppRoster = gkSide === 'home' ? homeRoster : awayRoster
    const gk = gkSlot || oppRoster.find((p) => p.position === 'GK') || oppRoster[0]

    await recordEvent({
      eventUuid: newEventUuid(),
      teamSide: gkSide,
      playerSlot: gk?.slotId,
      squadPlayerId: gk?.squadPlayerId ?? undefined,
      playerName: gk?.name || 'Goalkeeper',
      eventType: 'gk-save',
      subType: 'normal',
      outcome,
      minute: pendingGkShot.minute,
      period,
      linkedEventUuid: pendingGkShot.shotUuid,
      recordedAt: new Date().toISOString(),
    })

    if (outcome === 'conceded') {
      await recordEvent({
        eventUuid: newEventUuid(),
        teamSide: pendingGkShot.shotTeamSide,
        playerSlot: pendingGkShot.shooterSlot,
        squadPlayerId: pendingGkShot.shooterSquadPlayerId ?? undefined,
        playerName: pendingGkShot.shooterName,
        eventType: 'goal',
        subType: 'open-play',
        outcome: 'scored',
        minute: pendingGkShot.minute,
        period,
        linkedEventUuid: pendingGkShot.shotUuid,
        recordedAt: new Date().toISOString(),
      })
    }
    setPendingGkShot(null)
  }

  async function undoEvent(target: LedgerRow) {
    await recordEvent({
      eventUuid: newEventUuid(),
      teamSide: target.teamSide,
      eventType: 'revoke',
      minute: target.minute,
      period,
      revokesEventUuid: target.eventUuid,
      recordedAt: new Date().toISOString(),
    })
  }

  async function addRosterPlayer(e: React.FormEvent) {
    e.preventDefault()
    if (!newPlayerName.trim()) return
    const current = activeSide === 'home' ? homeRoster : awayRoster
    const shirtNum = newPlayerShirt ? Number(newPlayerShirt) : current.length + 1
    if (current.some((p) => p.shirtNumber === shirtNum)) {
      setSyncError(`Shirt #${shirtNum} is already assigned on this team.`)
      return
    }
    const next: RosterSlot[] = [
      ...current,
      {
        slotId: `${activeSide}-${newEventUuid().slice(-8)}`,
        name: newPlayerName.trim(),
        shirtNumber: shirtNum,
        position: newPlayerPos,
        isStarter: current.filter((p) => p.isStarter).length < (match.sportKind === 'rugby' ? 15 : 11),
      },
    ]
    await updateMatchMeta(activeSide === 'home' ? { homeRoster: next } : { awayRoster: next })
    setNewPlayerName('')
    setNewPlayerShirt('')
  }

  const eventsList = useMemo(
    () =>
      sortEventsByFrequency(
        match.sportKind === 'football' ? FOOTBALL_EVENTS : RUGBY_EVENTS,
        match.sportKind,
      ),
    [match.sportKind],
  )
  const numericShortcuts = useMemo(() => getNumericShortcutDefs(eventsList, 9), [eventsList])
  const shownRoster = activeSide === 'home' ? homeRoster : awayRoster
  const starters = shownRoster.filter((p) => p.isStarter)
  const bench = shownRoster.filter((p) => !p.isStarter)
  const clockInfo = formatMatchClock(minute, displaySecond, period, match.sportKind)
  const isSecondHalf = period === '2H' || period === 'ET2'
  const effectiveFlipped = flipDirection2H && isSecondHalf
  const activeTeamName = activeSide === 'home' ? match.homeName : match.awayName
  const activeAttacksRight = (activeSide === 'home') !== effectiveFlipped
  const attackDirectionLabel = activeAttacksRight
    ? `${activeTeamName.toUpperCase()} ATTACKS RIGHT →`
    : `← ${activeTeamName.toUpperCase()} ATTACKS LEFT`
  const clockOverrun =
    clockRunning &&
    ((period === '1H' && minute >= (match.sportKind === 'rugby' ? 45 : 50)) ||
      (period === '2H' && minute >= (match.sportKind === 'rugby' ? 86 : 96)))
  const activeTargetLabel = unassignedMode
    ? `${activeTeamName} (Team Only)`
    : `#${activeDesktopTarget?.player?.shirtNumber ?? '-'} ${activeDesktopTarget?.player?.name || 'Pick Player'}`

  // PC / TV Second-Screen keyboard shortcuts (safe inside text inputs/modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (onboarding.isBlockingHotkeys) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (selectedSlot || pendingGkShot || subIncoming || showShortcuts) return

      const lower = e.key.toLowerCase()
      if (e.key === '?') {
        e.preventDefault()
        setShowShortcuts(true)
        return
      }
      if (e.key === ' ') {
        e.preventDefault()
        setClockRunning((prev) => {
          const next = !prev
          updateMatchMeta({ status: next ? 'live' : 'halftime', currentMinute: minute })
          return next
        })
        return
      }
      if (lower === 'a') {
        e.preventDefault()
        switchTeam('home')
        return
      }
      if (lower === 's') {
        e.preventDefault()
        switchTeam('away')
        return
      }
      if (lower === 't') {
        e.preventDefault()
        setUnassignedMode((v) => !v)
        return
      }
      if (lower === 'p') {
        e.preventDefault()
        setSquadView((v) => (v === 'grid' ? 'pitch' : 'grid'))
        return
      }
      if (lower === 'd') {
        e.preventDefault()
        setDaylightMode((v) => !v)
        return
      }
      if (lower === 'f') {
        e.preventDefault()
        setTvMode((v) => !v)
        return
      }
      if (lower === 'z') {
        if (activeFeed[0]) {
          e.preventDefault()
          undoEvent(activeFeed[0])
        }
        return
      }
      if (e.key >= '1' && e.key <= '9') {
        const hit = numericShortcuts.find((s) => s.key === e.key)
        if (hit) {
          e.preventDefault()
          logDesktopMetric(hit.def)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div
      data-theme={daylightMode ? 'daylight' : 'dark'}
      className={`collect-page pb-36 lg:pb-6 ${tvMode ? 'space-y-2.5' : 'space-y-4'}`}
    >
      {/* WORKSPACE TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/agent"
            className="whitespace-nowrap shrink-0 font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
          >
            &larr; Agent Hub
          </Link>
          <nav aria-label="Match Workspace" className="flex flex-wrap items-center gap-1.5">
            <span
              aria-current="page"
              className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#101a14]"
            >
              Pitch Tagger
            </span>
            <Link
              href={`/agent/${match.id}/film`}
              className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
            >
              Film Room
            </Link>
            <Link
              href={`/agent/${match.id}/report`}
              className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
            >
              Report
            </Link>
            {canExportCsv && (
              <a
                href={`/api/data-engine/matches/${match.id}/export`}
                className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
              >
                CSV
              </a>
            )}
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={daylightMode}
            onClick={() => setDaylightMode((v) => !v)}
            className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2.5 py-2 font-mono text-[11px] uppercase tracking-widest text-white"
            title="Toggle outdoor daylight high-contrast mode (key: D)"
          >
            {daylightMode ? 'Night Mode' : 'Daylight'}
          </button>
          <button
            type="button"
            aria-pressed={tvMode}
            onClick={() => setTvMode((v) => !v)}
            className="hidden whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2.5 py-2 font-mono text-[11px] uppercase tracking-widest text-white lg:inline-flex lg:items-center"
            title="Toggle PC/TV focus mode with 1-9 key hints (key: F)"
          >
            {tvMode ? 'TV Focus ✓' : 'PC / TV'}
          </button>
          <button
            type="button"
            aria-pressed={onboarding.hydrated && onboarding.hintsEnabled}
            data-testid="hints-toggle-pill"
            onClick={onboarding.toggleHints}
            className={`whitespace-nowrap shrink-0 rounded-sm border px-2.5 py-2 font-mono text-[11px] uppercase tracking-widest ${
              onboarding.hydrated && onboarding.hintsEnabled
                ? 'border-[#7AC78F] bg-[#7AC78F] font-bold text-[#07100A]'
                : 'border-[#2a4a3a] bg-[#16261d] text-white'
            }`}
            title="Toggle contextual onboarding hints & replay this screen's tour"
          >
            {onboarding.hydrated ? `? Hints: ${onboarding.hintsEnabled ? 'On' : 'Off'}` : '? Hints'}
          </button>
          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            className="hidden whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2.5 py-2 font-mono text-[11px] uppercase tracking-widest text-white lg:inline-flex lg:items-center"
            title="Show keyboard shortcuts (key: ?)"
          >
            Keys (?)
          </button>
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest tabular-nums ${
              !online || retrying || queued.length > 0
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-white/15 bg-[#0a0f0c] text-white/75'
            }`}
            title={
              retrying
                ? 'Server temporarily busy; queued events are retrying automatically in the background'
                : !online
                  ? 'Offline mode active; events are safely buffered on this device'
                  : 'Connection and sync queue status'
            }
          >
            <span className={online && !retrying ? 'text-[#83c68e]' : 'text-amber-300'}>
              {!online ? 'Offline' : retrying ? 'Retrying' : 'Online'}
            </span>
            <span aria-hidden="true" className="opacity-40">&middot;</span>
            <span>{queued.length > 0 ? `${queued.length} Pending` : 'Synced'}</span>
          </span>
          <button
            type="button"
            onClick={syncNow}
            aria-busy={syncing}
            disabled={syncing || !online}
            className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          {dualJoinPath && (
            <button
              type="button"
              onClick={() => {
                const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${dualJoinPath}` : dualJoinPath
                navigator.clipboard
                  ?.writeText(fullUrl)
                  .then(() => {
                    setCopiedJoin(true)
                    if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
                    copyTimerRef.current = setTimeout(() => setCopiedJoin(false), TIMING.COPY_FLASH_MS)
                  })
                  .catch(() => {})
              }}
              className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
            >
              {copiedJoin ? 'Join Link Copied!' : 'Away Join Link'}
            </button>
          )}
        </div>
      </div>

      {syncError && (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-sm border border-red-400/40 bg-red-500/15 px-3 py-2 font-mono text-xs text-red-200">
          <span>{syncError}</span>
          <button type="button" onClick={() => setSyncError('')} className="btn-pip text-red-200 underline">
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-2.5 text-white sm:px-4 sm:py-2">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="min-w-0 lg:flex lg:items-center lg:gap-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 sm:gap-x-3">
              <span className="headline text-xl sm:text-2xl">{match.homeName}</span>
              <span className="shrink-0 whitespace-nowrap font-mono text-2xl font-bold tabular-nums text-accent sm:text-3xl">
                {compiled.homeScore} - {compiled.awayScore}
              </span>
              <span className="headline text-xl sm:text-2xl">{match.awayName}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 font-mono text-[11px] uppercase tracking-widest text-white/60">
              <span className="hidden sm:inline">
                {match.sportKind} · {match.collectionMode} {match.liveSyncApproved ? '· LIVE PUBLIC' : '· SHADOW'}
              </span>
              {compiled.possession.tracked && (
                <span className="tabular-nums text-white/80">
                  Poss: {compiled.possession.homePossessionPct}%-{compiled.possession.awayPossessionPct}% · Terr: {compiled.possession.homeTerritoryPct}%-{compiled.possession.awayTerritoryPct}%
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <select
              aria-label="Match Period"
              value={period}
              onChange={(e) => {
                const nextP = e.target.value as '1H' | '2H' | 'ET1' | 'ET2'
                setPeriod(nextP)
                setClockRunning(false)
                const halfLen = match.sportKind === 'rugby' ? 40 : 45
                const startMin =
                  nextP === '1H' ? 0 : nextP === '2H' ? halfLen : nextP === 'ET1' ? halfLen * 2 : halfLen * 2 + 15
                setClockMinute(startMin)
              }}
              className="rounded-sm border border-white/25 bg-[#101a14] px-2 py-2 font-mono text-xs uppercase tracking-widest text-white focus:border-[#83c68e] focus:outline-none sm:px-2.5"
            >
              <option value="1H">1H</option>
              <option value="2H">2H</option>
              <option value="ET1">ET1</option>
              <option value="ET2">ET2</option>
            </select>
            <div className="flex items-center gap-1 rounded-sm border border-white/15 bg-[#101a14] p-0.5 sm:p-1">
              <button
                type="button"
                aria-label="Subtract 1 minute"
                onClick={() => setClockMinute(minute - 1)}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-xs uppercase tracking-widest text-white"
              >
                -1&apos;
              </button>
              <button
                type="button"
                aria-label="Subtract 10 seconds"
                onClick={() => nudgeClockSeconds(-10)}
                className="hidden items-center justify-center whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-[11px] uppercase text-white/80 sm:inline-flex"
              >
                -10s
              </button>
              <span
                data-testid="match-clock-readout"
                className={`min-w-[62px] text-center font-mono text-base font-bold tabular-nums sm:min-w-[66px] sm:text-xl ${
                  clockInfo.stoppage ? 'text-amber-300' : 'text-white'
                }`}
              >
                {clockInfo.label}
              </span>
              <button
                type="button"
                aria-label="Add 10 seconds"
                onClick={() => nudgeClockSeconds(10)}
                className="hidden items-center justify-center whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-[11px] uppercase text-white/80 sm:inline-flex"
              >
                +10s
              </button>
              <button
                type="button"
                aria-label="Add 1 minute"
                onClick={() => setClockMinute(minute + 1)}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-xs uppercase tracking-widest text-white"
              >
                +1&apos;
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextRunning = !clockRunning
                setClockRunning(nextRunning)
                updateMatchMeta({ status: nextRunning ? 'live' : 'halftime', currentMinute: minute })
              }}
              className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90 sm:px-3.5"
            >
              {clockRunning ? 'Pause' : 'Live'}
            </button>
            {clockOverrun && (
              <button
                type="button"
                onClick={() => {
                  if (period === '1H') {
                    setClockRunning(false)
                    setPeriod('2H')
                    setClockMinute(match.sportKind === 'rugby' ? 40 : 45)
                  } else {
                    setClockRunning(false)
                    updateMatchMeta({ status: 'finished', currentMinute: minute, approvalStatus: 'pending_review' })
                  }
                }}
                title="Extended stoppage time detected — click to move to next period or finish match (clock keeps running until you click)"
                className="animate-pulse whitespace-nowrap shrink-0 rounded-sm border border-amber-400/70 bg-amber-500/20 px-2.5 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-amber-200 hover:bg-amber-500/30"
              >
                {period === '1H' ? 'End 1H?' : 'End 2H?'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setClockRunning(false)
                updateMatchMeta({ status: 'finished', currentMinute: minute, approvalStatus: 'pending_review' })
              }}
              title="Stop the match clock and mark this match finished for review"
              className="hidden whitespace-nowrap shrink-0 rounded-sm border border-white/25 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] sm:inline-flex sm:items-center"
            >
              Finish
            </button>
          </div>
        </div>
      </div>

      {pendingPrompts.length > 0 && (
        <div className="rounded-sm border border-amber-400/50 bg-amber-500/15 p-3">
          {pendingPrompts.map((p) => (
            <div key={p.eventUuid} className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-xs uppercase tracking-widest text-amber-200">
                Action Needed ({p.minute}&apos;): {p.teamSide.toUpperCase()} Shot on Target — Record Opponent GK Action
              </p>
              <button
                type="button"
                onClick={() =>
                  setPendingGkShot({
                    shotUuid: p.eventUuid,
                    shotTeamSide: p.teamSide,
                    minute: p.minute,
                    shooterSlot: p.playerSlot ?? undefined,
                    shooterSquadPlayerId: p.squadPlayerId ?? null,
                    shooterName: p.playerName ?? undefined,
                  })
                }
                className="rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
              >
                Resolve GK Action
              </button>
            </div>
          ))}
        </div>
      )}

      {flowPrompt && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 p-2.5 lg:hidden">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
              Next Logical Action ({flowPrompt.sourceLabel})
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {flowPrompt.actions.map((act) => (
                <button
                  key={`${act.eventType}-${act.outcome || ''}`}
                  type="button"
                  onClick={() => triggerNextAction(act)}
                  className="rounded-sm bg-[#83c68e] px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFlowPrompt(null)}
            className="rounded-sm border border-white/25 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-white/75"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TEAM SWITCH & UTILITY STRIP */}
      <div
        data-tour-id="team-switcher"
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        <div className="grid grid-cols-2 gap-1.5 rounded-sm border border-white/15 bg-[#0a0f0c] p-1 sm:flex sm:flex-wrap" role="group" aria-label="Active team">
          <button
            type="button"
            aria-pressed={activeSide === 'home'}
            onClick={() => switchTeam('home')}
            title="Select home team (key: A)"
            className={`truncate whitespace-nowrap rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors sm:px-4 ${
              activeSide === 'home' ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'text-white/80 hover:text-white'
            }`}
          >
            {match.homeName}
          </button>
          <button
            type="button"
            aria-pressed={activeSide === 'away'}
            onClick={() => switchTeam('away')}
            title="Select away team (key: S)"
            className={`truncate whitespace-nowrap rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors sm:px-4 ${
              activeSide === 'away' ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'text-white/80 hover:text-white'
            }`}
          >
            {match.awayName}
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0">
          <button
            type="button"
            aria-pressed={unassignedMode}
            onClick={() => setUnassignedMode((v) => !v)}
            className={`whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors lg:hidden ${
              unassignedMode
                ? 'border-[#83c68e] bg-[#83c68e] font-bold text-[#101a14]'
                : 'border-white/20 bg-[#0a0f0c] text-white/80 hover:border-[#83c68e]'
            }`}
            title="Tag Now, Name Later: record events for team without naming a player (key: T)"
          >
            {unassignedMode ? 'Team Only ✓' : 'Unassigned'}
          </button>
          <button
            type="button"
            aria-pressed={autoFlipPossession}
            onClick={() => setAutoFlipPossession((v) => !v)}
            className={`whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
              autoFlipPossession
                ? 'border-[#83c68e] bg-[#16261d] text-[#83c68e]'
                : 'border-white/20 bg-[#0a0f0c] text-white/70'
            }`}
            title="Auto-switch active team after tackles, interceptions, recoveries, and saves (separate from 2H pitch direction flip)"
          >
            Poss. Flip {autoFlipPossession ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            aria-pressed={showPossBar}
            onClick={() => setShowPossBar((v) => !v)}
            title="Toggle ball-in-play possession and territory tracker bar"
            className={`whitespace-nowrap rounded-sm border px-3 py-1.5 font-mono text-xs uppercase tracking-widest transition-colors ${
              showPossBar ? 'border-[#83c68e] bg-[#83c68e] font-semibold text-[#101a14]' : 'border-white/20 bg-[#0a0f0c] text-white/80 hover:border-[#83c68e]'
            }`}
          >
            Possession ({possState === 'dead' ? 'Dead' : possState.toUpperCase()})
          </button>
          <button
            type="button"
            aria-pressed={showRosterEdit}
            onClick={() => setShowRosterEdit((v) => !v)}
            title="Add a player quickly to the active team roster"
            className="whitespace-nowrap rounded-sm border border-white/20 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white/80 transition-colors hover:border-[#83c68e]"
          >
            {showRosterEdit ? 'Close Roster' : '+ Players'}
          </button>
        </div>
      </div>

      {showPossBar && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 rounded-sm border border-white/15 bg-[#0a0f0c] p-2">
          {[
            { k: 'h-own', label: `${match.homeName} Own`, side: 'home' as const, out: 'in-play' as const, sub: 'own-half' as const },
            { k: 'h-opp', label: `${match.homeName} Opp`, side: 'home' as const, out: 'in-play' as const, sub: 'opp-half' as const },
            { k: 'dead', label: 'Ball Dead', side: 'home' as const, out: 'dead' as const, sub: undefined },
            { k: 'a-opp', label: `${match.awayName} Opp`, side: 'away' as const, out: 'in-play' as const, sub: 'opp-half' as const },
            { k: 'a-own', label: `${match.awayName} Own`, side: 'away' as const, out: 'in-play' as const, sub: 'own-half' as const },
          ].map((btn) => (
            <button
              key={btn.k}
              type="button"
              onClick={() => switchPossession(btn.k, btn.side, btn.out, btn.sub)}
              className={`rounded-sm py-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                possState === btn.k ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#101a14] text-white/80 hover:border-[#83c68e]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {showRosterEdit && (
        <form onSubmit={addRosterPlayer} className="flex flex-wrap gap-2 rounded-sm border border-white/15 bg-[#0a0f0c] p-3">
          <input
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            placeholder="Player name"
            required
            className="flex-1 rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#83c68e] focus:outline-none"
          />
          <input
            type="number"
            value={newPlayerShirt}
            onChange={(e) => setNewPlayerShirt(e.target.value)}
            placeholder="#"
            className="w-20 rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 font-mono text-sm text-white placeholder:text-white/40 focus:border-[#83c68e] focus:outline-none"
          />
          <select
            value={newPlayerPos}
            onChange={(e) => setNewPlayerPos(e.target.value)}
            className="rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white focus:border-[#83c68e] focus:outline-none"
          >
            {match.sportKind === 'rugby' ? (
              <>
                <option value="FWD">FWD (1-8)</option>
                <option value="SH">SH (9)</option>
                <option value="FH">FH (10)</option>
                <option value="BACK">BACK (11-15)</option>
              </>
            ) : (
              <>
                <option value="GK">GK</option>
                <option value="CB">DEF</option>
                <option value="MID">MID</option>
                <option value="S">FWD</option>
              </>
            )}
          </select>
          <button type="submit" className="rounded-sm bg-[#83c68e] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90">
            Add Player
          </button>
        </form>
      )}

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <div className="min-w-0 space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
              1. Pick Player &middot; 2. Log Action
            </p>
            <p className="text-xs text-white/60">
              Active Team: <strong className="text-white">{activeSide === 'home' ? match.homeName : match.awayName}</strong>
              {activeDesktopTarget?.player ? (
                <span> &middot; Armed: <strong className="text-[#83c68e]">#{activeDesktopTarget.player.shirtNumber ?? '-'} {activeDesktopTarget.player.name}</strong></span>
              ) : null}
            </p>
          </div>
          <div
            data-tour-id="interaction-mode-bar"
            className="flex w-full flex-wrap items-center justify-between gap-1.5"
          >
            <div className="flex flex-wrap gap-1 rounded-sm border border-white/15 bg-[#101a14] p-0.5" role="group" aria-label="Tap behavior">
              {(
                [
                  { id: 'select', label: 'Select Player', tip: 'Tap a player to arm them for the Metric Pad' },
                  { id: 'pass', label: '1-Tap Pass', tip: '1-Tap logs a complete pass, 2-Tap logs incomplete' },
                  { id: 'modal', label: 'Full Modal', tip: 'Tap any player to open the full event & pitch-zone modal' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={playerTapMode === m.id}
                  title={m.tip}
                  onClick={() => {
                    setPlayerTapMode(m.id)
                    if (m.id === 'modal') onboarding.triggerMicroTip('lineupFullModal')
                  }}
                  className="min-h-[30px] whitespace-nowrap rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-wider"
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex gap-1 rounded-sm border border-white/15 bg-[#101a14] p-0.5" role="group" aria-label="Squad view">
              <button
                type="button"
                onClick={() => setSquadView('grid')}
                aria-pressed={squadView === 'grid'}
                title="View players as a position-grouped lineup grid (key: P)"
                className="min-h-[30px] whitespace-nowrap rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-wider"
              >
                Lineup
              </button>
              <button
                type="button"
                onClick={() => {
                  setSquadView('pitch')
                  onboarding.triggerMicroTip('pitchMapTap')
                }}
                aria-pressed={squadView === 'pitch'}
                title="View both teams on the interactive tactical pitch map (key: P)"
                className="min-h-[30px] whitespace-nowrap rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-wider"
              >
                Pitch Map
              </button>
            </div>
          </div>
        </div>
        {squadView === 'pitch' && (
          <div data-tour-id="pitch-map-canvas" className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
                Tap pitch to set XY location &middot; Tap circle to pick player
              </p>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  aria-pressed={flipDirection2H}
                  onClick={() => setFlipDirection2H((v) => !v)}
                  title="Mirror sides on the pitch map automatically during the 2nd half (separate from Poss. Flip)"
                  className={`min-h-[30px] whitespace-nowrap rounded-sm border px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider ${
                    flipDirection2H ? 'border-[#83c68e] text-[#83c68e]' : 'border-white/20 text-white/65'
                  }`}
                >
                  2H Auto-Flip {flipDirection2H ? 'On' : 'Off'}
                </button>
                {capturedCoord && (
                  <button
                    type="button"
                    onClick={() => {
                      setCapturedCoord(null)
                      setCapturedEndCoord(null)
                    }}
                    title="Armed pitch coordinate attached to your next tagged event — click to clear"
                    className="min-h-[30px] whitespace-nowrap rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-[#101a14]"
                  >
                    Loc {Math.round(capturedCoord.x)},{Math.round(capturedCoord.y)} &times;
                  </button>
                )}
              </div>
            </div>
            <TacticalPitchSvg
              sportKind={match.sportKind}
              svgRef={pitchSvgRef}
              onPointerDown={(e) => {
                const pt = clientPointToPitch(e)
                if (!pt) return
                pitchDragStartRef.current = pt
                setCapturedCoord(pt)
                setCapturedEndCoord(null)
              }}
              onPointerUp={(e) => {
                const start = pitchDragStartRef.current
                pitchDragStartRef.current = null
                const end = clientPointToPitch(e)
                if (!start || !end) return
                const dist = Math.hypot(end.x - start.x, end.y - start.y)
                if (dist >= 6) {
                  setCapturedEndCoord(end)
                }
              }}
              attackDirectionLabel={attackDirectionLabel}
              players={buildFormationTokens(
                match.sportKind,
                homeRoster.filter((p) => p.isStarter),
                awayRoster.filter((p) => p.isStarter),
                { flipSides: effectiveFlipped },
              )}
              armedSlotId={unassignedMode ? null : activeDesktopTarget?.player?.slotId ?? null}
              onSelectPlayer={(tok) => {
                const roster = tok.teamSide === 'home' ? homeRoster : awayRoster
                const found = roster.find((r) => r.slotId === tok.slotId)
                if (!found) return
                setUnassignedMode(false)
                setActiveSide(tok.teamSide)
                setDesktopTarget({ side: tok.teamSide, player: found })
                if (playerTapMode === 'modal') {
                  setSelectedSlot({ side: tok.teamSide, player: found })
                  setSelectedDef(null)
                }
              }}
              vectorStart={capturedCoord}
              vectorEnd={capturedEndCoord}
              ballPos={capturedCoord ?? { x: 50, y: 50 }}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
            {playerTapMode === 'select'
              ? `Tap player to arm Metric Pad · Hold or ⋮ for full modal (${activeSide === 'home' ? match.homeName : match.awayName})`
              : playerTapMode === 'pass'
                ? `1-Tap = Pass · 2-Tap = Incomplete · Hold or ⋮ = All Metrics (${activeSide === 'home' ? match.homeName : match.awayName})`
                : `Tap any player to open full metrics & pitch-zone modal (${activeSide === 'home' ? match.homeName : match.awayName})`}
          </p>
          {lastPassNote && (
            <span className="font-mono text-[11px] text-[#83c68e]">
              {lastPassNote}
            </span>
          )}
        </div>

        <div data-tour-id="lineup-grid" className="space-y-3">
        {([
          ...(match.sportKind === 'rugby'
            ? [
                { label: 'Forwards (1-8)', list: starters.filter((p) => (p.shirtNumber ?? 99) <= 8 || p.position === 'FWD') },
                { label: 'Halfbacks (9-10)', list: starters.filter((p) => p.shirtNumber === 9 || p.shirtNumber === 10 || p.position === 'SH' || p.position === 'FH') },
                { label: 'Backs (11-15)', list: starters.filter((p) => (p.shirtNumber ?? 0) >= 11 && p.position !== 'FWD' && p.position !== 'SH' && p.position !== 'FH') },
              ]
            : [
                { label: 'Goalkeeper', list: starters.filter((p) => p.position === 'GK') },
                { label: 'Defenders', list: starters.filter((p) => ['RB', 'CB', 'LB', 'DEF', 'RWB', 'LWB'].includes(String(p.position || '').toUpperCase())) },
                { label: 'Midfielders', list: starters.filter((p) => ['MID', 'DM', 'CM', 'CAM', 'LM', 'RM'].includes(String(p.position || '').toUpperCase())) },
                { label: 'Forwards', list: starters.filter((p) => !['GK', 'RB', 'CB', 'LB', 'DEF', 'RWB', 'LWB', 'MID', 'DM', 'CM', 'CAM', 'LM', 'RM'].includes(String(p.position || '').toUpperCase())) },
              ]),
        ] as const)
          .filter((row) => row.list.length > 0)
          .map((row) => (
            <div key={row.label} className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/50">{row.label}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {row.list.map((p) => {
                  const isArmed =
                    activeDesktopTarget?.side === activeSide &&
                    activeDesktopTarget?.player?.slotId === p.slotId
                  return (
                    <div key={p.slotId} className="relative flex">
                      <button
                        type="button"
                        data-registered={registeredPlayerSlot === p.slotId ? 'true' : undefined}
                        onPointerDown={() => handlePlayerPointerDown(activeSide, p)}
                        onPointerUp={() => handlePlayerPointerUp(activeSide, p)}
                        onClick={() => handlePlayerClick(activeSide, p)}
                        onPointerLeave={() => { if (holdTimerRef.current) { clearTimeout(holdTimerRef.current); holdTimerRef.current = null } }}
                        onPointerCancel={() => { if (holdTimerRef.current) { clearTimeout(holdTimerRef.current); holdTimerRef.current = null } }}
                        onContextMenu={(e) => {
                          e.preventDefault()
                          openPlayerMenu(activeSide, p)
                        }}
                        className={`flex min-h-[54px] w-full items-center justify-between gap-2 rounded-sm px-3 py-2 pr-9 text-left text-white transition-colors ${
                          isArmed
                            ? 'border border-[#83c68e] ring-1 ring-[#83c68e] bg-[#1f3a2a]'
                            : 'border border-[#2a4a3a] bg-[#16261d]'
                        }`}
                      >
                        <span className="truncate text-xs font-semibold">{p.name}</span>
                        <span className="shrink-0 font-mono text-base font-bold tabular-nums text-[#83c68e]">
                          #{p.shirtNumber ?? '-'}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={`Open all metrics for ${p.name}`}
                        title={`Open all metrics for ${p.name}`}
                        onClick={(e) => {
                          e.stopPropagation()
                          openPlayerMenu(activeSide, p)
                        }}
                        className="btn-pip absolute right-1.5 top-1/2 -translate-y-1/2 px-1.5 py-1 font-mono text-xs text-white/70 hover:text-[#83c68e]"
                      >
                        ⋮
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {bench.length > 0 && (
          <div className="mt-4 border-t border-white/15 pt-3">
            <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/60">
              Bench (Tap Sub In to Swap Starter)
            </p>
            <div className="flex flex-wrap gap-2">
              {bench.map((p) => {
                const isArmed =
                  !unassignedMode &&
                  activeDesktopTarget?.side === activeSide &&
                  activeDesktopTarget?.player?.slotId === p.slotId
                return (
                  <div key={p.slotId} className="flex items-stretch gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUnassignedMode(false)
                        setDesktopTarget({ side: activeSide, player: p })
                        if (playerTapMode === 'modal') {
                          setSelectedSlot({ side: activeSide, player: p })
                          setSelectedDef(null)
                        }
                      }}
                      className={`rounded-sm border px-2.5 py-2 text-xs font-semibold transition-colors ${
                        isArmed ? 'border-[#83c68e] ring-1 ring-[#83c68e]' : 'border-white/25'
                      }`}
                    >
                      <span className="mr-1 font-mono tabular-nums text-accent">#{p.shirtNumber ?? '-'}</span>
                      {p.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Substitute in ${p.name}`}
                      onClick={() => setSubIncoming(p)}
                      className="whitespace-nowrap rounded-sm border border-[#83c68e]/50 bg-[#16261d] px-2 py-2 font-mono text-[11px] font-bold uppercase text-[#83c68e]"
                    >
                      Sub In
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP RIGHT PANE: SHARED FREQUENCY-ORDERED METRIC PAD */}
      <div className="hidden lg:block">
        <PitchMetricPad
          dataTourId="metric-pad"
          eventsList={eventsList}
          sportKind={match.sportKind}
          targetLabel={activeTargetLabel}
          isUnassigned={unassignedMode}
          onToggleUnassigned={() => setUnassignedMode((v) => !v)}
          showShortcuts
          registeredActionKey={registeredActionKey}
          onHoldOpen={onboarding.resetQuickTapStreak}
          onLogMetric={(def, overrideOutcome, overrideSubType) => {
            if (!overrideOutcome && !overrideSubType) {
              onboarding.recordQuickTap()
            } else {
              onboarding.resetQuickTapStreak()
            }
            logDesktopMetric(def, overrideOutcome, overrideSubType)
          }}
          onUndoLast={() => {
            if (activeFeed[0]) undoEvent(activeFeed[0])
          }}
          lastEventLabel={
            activeFeed[0]
              ? `${activeFeed[0].minute}' ${activeFeed[0].playerName || activeFeed[0].teamSide} ${activeFeed[0].eventType}`
              : null
          }
          nextActionSlot={
            flowPrompt ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#83c68e]/45 bg-[#83c68e]/12 px-2.5 py-1.5">
                <div className="min-w-0">
                  <p className="truncate font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                    Next Logical Action &middot; {flowPrompt.sourceLabel}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {flowPrompt.actions.map((act) => (
                      <button
                        key={`${act.eventType}-${act.outcome || ''}`}
                        type="button"
                        onClick={() => triggerNextAction(act)}
                        className="rounded-sm bg-[#83c68e] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#101a14] hover:opacity-90"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFlowPrompt(null)}
                  className="shrink-0 rounded-sm border border-white/25 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/75 hover:border-white/50"
                >
                  Dismiss
                </button>
              </div>
            ) : undefined
          }
        />
      </div>
      </div>

      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <h3 className="headline mb-3 text-2xl text-white">Event Ledger ({activeFeed.length})</h3>
        {!activeFeed.length ? (
          <p className="text-sm text-white/60">No events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {activeFeed.slice(0, 25).map((ev) => (
              <li key={ev.eventUuid} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm text-white">
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-mono font-bold tabular-nums text-[#83c68e]">{ev.minute}&apos;</span>
                  <span className="font-mono text-xs uppercase tracking-widest text-white/60">{ev.teamSide}</span>
                  <span>
                    <strong>{ev.playerName || 'Team'}</strong> · {ev.eventType}
                    {ev.subType ? ` [${ev.subType}]` : ''}
                    {ev.outcome ? ` (${ev.outcome})` : ''}
                    {ev.secondaryPlayerName ? ` -> ${ev.secondaryPlayerName}` : ''}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => undoEvent(ev)}
                  className="shrink-0 rounded-sm border border-red-400/40 px-2.5 py-1 font-mono text-xs uppercase tracking-widest text-red-300 transition-colors hover:border-red-400 hover:bg-red-500/15"
                >
                  Undo
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sm border border-white/20 bg-[#0a0f0c] p-5 text-white shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">{selectedSlot.side} event</p>
                <h3 className="headline text-2xl text-white">
                  #{selectedSlot.player.shirtNumber ?? '-'} {selectedSlot.player.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlot(null)
                  setSelectedDef(null)
                }}
                className="rounded-sm border border-white/25 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
              >
                Close
              </button>
            </div>

            {!selectedDef ? (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {(match.sportKind === 'football'
                    ? [
                        { id: 'all', label: 'All' },
                        { id: 'goal,shot', label: 'Scoring / Shots' },
                        { id: 'distribution,cross', label: 'Pass / Dribble' },
                        { id: 'defense,gk', label: 'Defense / GK' },
                        { id: 'other,discipline,sub', label: 'Set Piece / Cards' },
                      ]
                    : [
                        { id: 'all', label: 'All' },
                        { id: 'rugby-score', label: 'Scoring' },
                        { id: 'rugby-attack', label: 'Attack' },
                        { id: 'rugby-defense,rugby-play', label: 'Defense / Ruck' },
                        { id: 'rugby-setpiece,discipline,sub', label: 'Set Piece / Cards' },
                      ]
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setModalCat(c.id)}
                      className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                        modalCat === c.id ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#101a14] text-white/80 hover:border-[#83c68e]'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between rounded-sm border border-white/15 bg-[#101a14] px-3 py-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-white/75">
                    {quickTapMode ? '1x Tap = Positive · 2x Tap = Opposite' : 'Full Sub-Type & Pitch Mode'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickTapMode((v) => !v)}
                    className="rounded-sm border border-[#83c68e]/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#83c68e]"
                  >
                    {quickTapMode ? 'Switch to Detailed' : 'Switch to 1x/2x Tap'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {eventsList
                    .filter((def) => modalCat === 'all' || modalCat.split(',').includes(def.category))
                    .map((def) => (
                      <button
                        key={def.eventType}
                        type="button"
                        data-registered={registeredActionKey === def.eventType ? 'true' : undefined}
                        onClick={() => handleActionTileClick(def)}
                        className="min-h-[52px] rounded-sm border border-white/20 bg-[#1a2e22] px-2 py-3 text-center font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:bg-[#83c68e] hover:text-[#101a14]"
                      >
                        <div>{def.label}</div>
                        {quickTapMode && (def.doubleTapOutcome || def.oppositeEventType) && (
                          <div className="mt-0.5 text-[9px] text-[#83c68e]">
                            2x: {def.oppositeEventType || def.doubleTapOutcome}
                          </div>
                        )}
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="headline text-xl text-white">{selectedDef.label}</p>
                {selectedDef.subTypes && (
                  <div>
                    <p className="mb-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]">Type / Source / Facet</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedDef.subTypes.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setChosenSubType(st)}
                          className={`rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${
                            chosenSubType === st ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#101a14] text-white/80 hover:border-[#83c68e]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {selectedDef.outcomes && (
                  <div>
                    <p className="mb-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]">Outcome</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedDef.outcomes.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setChosenOutcome(o)}
                          className={`rounded-sm px-3 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${
                            chosenOutcome === o ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#101a14] text-white/80 hover:border-[#83c68e]'
                          }`}
                        >
                          {o}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {(selectedDef.supportsAssist || selectedDef.supportsSecondaryPlayer) && (
                  <div>
                    <p className="mb-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                      {selectedDef.eventType === 'sub' ? 'Player coming OFF' : 'Assisted by (optional)'}
                    </p>
                    <select
                      value={secondarySlotId}
                      onChange={(e) => setSecondarySlotId(e.target.value)}
                      className="w-full rounded-sm border border-white/20 bg-[#101a14] px-3 py-2 text-sm text-white focus:border-[#83c68e] focus:outline-none"
                    >
                      <option value="">-- None --</option>
                      {(selectedSlot.side === 'home' ? homeRoster : awayRoster)
                        .filter((p) => p.slotId !== selectedSlot.player.slotId)
                        .map((p) => (
                          <option key={p.slotId} value={p.slotId}>
                            #{p.shirtNumber ?? '-'} {p.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div>
                  <p className="mb-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e]">Pitch Zone (optional, for Shot/Try/Kick maps)</p>
                  <div className="grid grid-cols-3 gap-1 rounded-sm border border-white/20 bg-[#101a14] p-1.5">
                    {(match.sportKind === 'rugby'
                      ? [
                          { label: 'In 22m L', x: 85, y: 17 },
                          { label: 'In 22m C', x: 85, y: 50 },
                          { label: 'In 22m R', x: 85, y: 83 },
                          { label: 'HW-22 L', x: 60, y: 17 },
                          { label: 'HW-22 C', x: 60, y: 50 },
                          { label: 'HW-22 R', x: 60, y: 83 },
                          { label: 'Own L', x: 25, y: 17 },
                          { label: 'Own C', x: 25, y: 50 },
                          { label: 'Own R', x: 25, y: 83 },
                        ]
                      : [
                          { label: 'Final L', x: 84, y: 17 },
                          { label: 'Final C', x: 84, y: 50 },
                          { label: 'Final R', x: 84, y: 83 },
                          { label: 'Mid L', x: 50, y: 17 },
                          { label: 'Mid C', x: 50, y: 50 },
                          { label: 'Mid R', x: 50, y: 83 },
                          { label: 'Own L', x: 17, y: 17 },
                          { label: 'Own C', x: 17, y: 50 },
                          { label: 'Own R', x: 17, y: 83 },
                        ]
                    ).map((z) => (
                      <button
                        key={z.label}
                        type="button"
                        onClick={() => setPitchZone(pitchZone?.label === z.label ? null : z)}
                        className={`rounded-sm py-1.5 font-mono text-[10px] uppercase tracking-widest transition-colors ${
                          pitchZone?.label === z.label
                            ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                            : 'border border-white/20 text-white/80 hover:border-[#83c68e]'
                        }`}
                      >
                        {z.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDef(null)}
                    className="rounded-sm border border-white/25 px-4 py-3 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    aria-busy={submittingModal}
                    disabled={submittingModal}
                    onClick={submitModalEvent}
                    className="flex-1 rounded-sm bg-[#83c68e] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90 disabled:opacity-50"
                  >
                    {submittingModal ? 'Saving...' : `Save Event (${minute}')`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {pendingGkShot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-sm border border-white/20 bg-[#0a0f0c] p-5 text-white">
            <p className="font-mono text-xs uppercase tracking-widest text-amber-300">Dual-Entry Resolution</p>
            <h3 className="headline mt-1 text-2xl text-white">Goalkeeper Outcome ({pendingGkShot.minute}&apos;)</h3>
            <p className="mt-1 text-sm text-white/60">
              A Shot on Target requires a Goalkeeper outcome to resolve the ledger.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => resolveGkAction('saved')}
                className="rounded-sm border border-white/25 bg-[#101a14] px-4 py-4 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e]"
              >
                GK Saved
              </button>
              <button
                type="button"
                onClick={() => resolveGkAction('conceded')}
                className="rounded-sm bg-[#83c68e] px-4 py-4 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
              >
                Goal Conceded
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPendingGkShot(null)}
              className="mt-3 w-full rounded-sm border border-white/25 py-2 font-mono text-xs uppercase tracking-widest text-white/80 hover:border-[#83c68e] hover:text-white"
            >
              Leave Pending
            </button>
          </div>
        </div>
      )}
      {/* CONFIRMATION TOAST WITH INLINE UNDO (EYES-ON-PITCH FEEDBACK) */}
      {tapToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="tap-toast"
          className="fixed bottom-[112px] left-3 right-3 z-40 flex items-center justify-between gap-2 rounded-sm border border-[#83c68e] bg-[#0a0f0c]/95 px-3 py-2.5 text-xs text-white shadow-2xl backdrop-blur lg:bottom-5 lg:left-auto lg:right-5 lg:max-w-md"
        >
          <span className="min-w-0 truncate font-mono">{tapToast.text}</span>
          {tapToast.eventUuid && (
            <button
              type="button"
              onClick={() => {
                const target = activeFeed.find((e) => e.eventUuid === tapToast.eventUuid)
                if (target) undoEvent(target)
                setTapToast(null)
              }}
              className="shrink-0 whitespace-nowrap rounded-sm bg-[#83c68e] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#101a14]"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {/* BENCH SUBSTITUTION SWAP MODAL */}
      {subIncoming && (
        <PitchSubModal
          incomingPlayer={subIncoming}
          teamName={activeSide === 'home' ? match.homeName : match.awayName}
          starters={starters}
          clockLabel={clockInfo.label}
          onConfirmSwap={confirmSubstitutionSwap}
          onArmOnly={() => {
            setUnassignedMode(false)
            setDesktopTarget({ side: activeSide, player: subIncoming })
            setSubIncoming(null)
          }}
          onClose={() => setSubIncoming(null)}
        />
      )}

      {/* PC / TV SECOND-SCREEN KEYBOARD SHORTCUTS GUIDE */}
      {showShortcuts && (
        <PitchShortcutsOverlay
          numericShortcuts={numericShortcuts}
          homeName={match.homeName}
          awayName={match.awayName}
          onClose={() => setShowShortcuts(false)}
        />
      )}

      {/* MOBILE / TABLET THUMB-ZONE DOCK + EXPANDABLE METRIC DRAWER */}
      <PitchMobileDock
        eventsList={eventsList}
        sportKind={match.sportKind}
        homeLabel={match.homeName}
        awayLabel={match.awayName}
        activeSide={activeSide}
        onSwitchTeam={switchTeam}
        clockLabel={clockInfo.label}
        stoppage={clockInfo.stoppage}
        clockRunning={clockRunning}
        onToggleClock={() => {
          const nextRunning = !clockRunning
          setClockRunning(nextRunning)
          updateMatchMeta({ status: nextRunning ? 'live' : 'halftime', currentMinute: minute })
        }}
        online={online}
        queuedCount={queued.length}
        targetLabel={activeTargetLabel}
        isUnassigned={unassignedMode}
        onToggleUnassigned={() => setUnassignedMode((v) => !v)}
        registeredActionKey={registeredActionKey}
        onLogMetric={logDesktopMetric}
        onUndoLast={() => {
          if (activeFeed[0]) undoEvent(activeFeed[0])
        }}
        lastEventLabel={
          activeFeed[0]
            ? `${activeFeed[0].minute}' ${activeFeed[0].playerName || activeFeed[0].teamSide} ${activeFeed[0].eventType}`
            : null
        }
        drawerOpen={mobileDrawerOpen}
        onSetDrawerOpen={setMobileDrawerOpen}
      />

      <CoachmarkOverlay
        active={onboarding.activeTour}
        steps={onboarding.steps}
        stepIdx={onboarding.stepIdx}
        viewMode={squadView}
        onNext={onboarding.nextStep}
        onPrev={onboarding.prevStep}
        onSkip={onboarding.skipTour}
        onTurnOffHints={onboarding.turnOffHints}
      />
      <CoachmarkMicroTip
        tipId={onboarding.activeMicroTip}
        onDismiss={onboarding.dismissMicroTip}
        onTurnOffHints={onboarding.turnOffHints}
      />
    </div>
  )
}