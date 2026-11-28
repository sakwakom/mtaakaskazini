'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import {
  enqueueOfflineEvent,
  flushOfflineQueue,
  getQueuedEvents,
  loadMatchSnapshot,
  requestDurableStorage,
  saveMatchSnapshot,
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

const FOOTBALL_FREQ_ORDER = [
  'pass', 'progressive-pass', 'ball-recovery', 'tackle', 'interception', 'dribble', 'ball-lost',
  'second-ball', 'ball-won', 'cross-left', 'cross-right', 'clearance', 'aerial-duel',
  'shot-in-box', 'shot-out-box', 'key-pass', 'through-pass', 'foul', 'throw-in', 'corner',
  'block', 'box-touch', 'box-carry', 'gk-save', 'gk-goal-kick', 'gk-throw-out', 'gk-kick-out',
  'gk-claim', 'gk-run-out', 'set-piece-chance', 'freekick', 'goal', 'assist', 'offside',
  'yellow-card', 'second-yellow', 'red-card', 'sub', 'own-goal', 'penalty', 'penalty-missed',
]

const RUGBY_FREQ_ORDER = [
  'rugby-pass', 'ball-carry', 'ruck', 'tackle', 'base-pass', 'kick-from-hand', 'kick-reception',
  'lineout', 'scrum', 'turnover-won', 'turnover-conceded', 'knock-on', 'lost-in-tackle',
  'tackle-break', 'line-break', 'offload', 'entry-22', 'penalty-conceded', 'penalty-gain',
  'maul', 'restart', 'restart-reception', 'restart-retrieval', 'advantage-gained', 'assist-tackle',
  'lineout-throw', 'lineout-jumper', 'no8-pickup', 'try', 'conversion', 'penalty-goal', 'drop-goal',
  'held-up', 'charge-down', 'step-out', 'rugby-assist', 'free-kick-conceded', 'yellow-card', 'red-card', 'sub',
]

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
}: {
  initialMatch: CollectorMatchProp
  initialLedger: LedgerRow[]
  canExportCsv: boolean
  dualJoinPath?: string | null
}) {
  const [match, setMatch] = useState<CollectorMatchProp>(initialMatch)
  const [serverLedger, setServerLedger] = useState<LedgerRow[]>(initialLedger)
  const [queued, setQueued] = useState<QueuedEventPayload[]>([])
  const [online, setOnline] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [copiedJoin, setCopiedJoin] = useState(false)

  const [activeSide, setActiveSide] = useState<'home' | 'away'>('home')
  const [period, setPeriod] = useState<'1H' | '2H' | 'ET1' | 'ET2'>('1H')
  const [clockRunning, setClockRunning] = useState(initialMatch.status === 'live')
  const [minute, setMinute] = useState<number>(initialMatch.currentMinute || 0)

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
  const [touchlinePassMode, setTouchlinePassMode] = useState(true)
  const [registeredPlayerSlot, setRegisteredPlayerSlot] = useState<string | null>(null)
  const [lastPassNote, setLastPassNote] = useState<string>('')
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const holdTriggeredRef = useRef(false)
  const playerTapRef = useRef<{ slotId: string; timer: ReturnType<typeof setTimeout> } | null>(null)
  const lastPasserRef = useRef<{ side: 'home' | 'away'; slotId: string; name: string } | null>(null)
  const [desktopTarget, setDesktopTarget] = useState<{ side: 'home' | 'away'; player: RosterSlot } | null>(null)
  const [desktopSubDef, setDesktopSubDef] = useState<EventDef | null>(null)
  const [desktopSubType, setDesktopSubType] = useState('')
  const [desktopOutcome, setDesktopOutcome] = useState('')
  const metricHoldRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const metricHoldFiredRef = useRef(false)

  const [showRosterEdit, setShowRosterEdit] = useState(false)
  const [newPlayerName, setNewPlayerName] = useState('')
  const [newPlayerShirt, setNewPlayerShirt] = useState('')
  const [newPlayerPos, setNewPlayerPos] = useState(initialMatch.sportKind === 'rugby' ? 'FWD' : 'MID')

  const homeRoster = match.homeRoster.length
    ? match.homeRoster
    : buildFallbackRoster('home', match.sportKind)
  const awayRoster = match.awayRoster.length
    ? match.awayRoster
    : buildFallbackRoster('away', match.sportKind)

  const refreshQueue = useCallback(async () => {
    const q = await getQueuedEvents(match.id).catch(() => [])
    setQueued(q)
  }, [match.id])

  const syncNow = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return
    setSyncing(true)
    try {
      const res = await flushOfflineQueue(match.id)
      await refreshQueue()
      if (res.response || res.synced > 0) {
        const stateRes = await fetch(`/api/data-engine/matches/${match.id}/state`, {
          credentials: 'include',
        })
        if (stateRes.ok) {
          const d = await stateRes.json()
          setServerLedger(d.ledger || [])
          await saveMatchSnapshot(match.id, d)
        }
      }
    } finally {
      setSyncing(false)
    }
  }, [match.id, refreshQueue])

  useEffect(() => {
    requestDurableStorage()
    setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true)
    loadMatchSnapshot(match.id).then((snap: any) => {
      if (snap?.ledger && !navigator.onLine) setServerLedger(snap.ledger)
    }).catch(() => {})
    refreshQueue()

    const onOnline = () => {
      setOnline(true)
      syncNow()
    }
    const onOffline = () => setOnline(false)
    const onVis = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) syncNow()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVis)
    const flushTimer = setInterval(() => {
      if (navigator.onLine) syncNow()
    }, 10000)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVis)
      clearInterval(flushTimer)
    }
  }, [match.id, refreshQueue, syncNow])

  useEffect(() => {
    if (!online || match.status !== 'live') return
    const t = setInterval(async () => {
      const res = await fetch(`/api/data-engine/matches/${match.id}/state`, {
        credentials: 'include',
      }).catch(() => null)
      if (res?.ok) {
        const d = await res.json()
        setServerLedger(d.ledger || [])
        await saveMatchSnapshot(match.id, d).catch(() => {})
      }
    }, 5000)
    return () => clearInterval(t)
  }, [match.id, match.status, online])

  useEffect(() => {
    if (!clockRunning) return
    const t = setInterval(() => setMinute((m) => Math.min(150, m + 1)), 60000)
    return () => clearInterval(t)
  }, [clockRunning])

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
      .sort((a, b) => b.minute - a.minute || b.eventUuid.localeCompare(a.eventUuid))
  }, [mergedLedger])

  async function updateMatchMeta(patch: Record<string, unknown>) {
    setMatch((prev) => ({ ...prev, ...(patch as any) }))
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      await fetch(`/api/data-engine/matches/${match.id}/state`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(patch),
      }).catch(() => {})
    }
  }

  async function recordEvent(payload: QueuedEventPayload) {
    const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
      match.sportKind,
      payload,
      activeFeed,
    )
    setRegisteredActionKey(enrichedPrimary.eventType)
    setTimeout(() => setRegisteredActionKey((cur) => (cur === enrichedPrimary.eventType ? null : cur)), 900)
    await enqueueOfflineEvent(match.id, enrichedPrimary)
    for (const extra of extraEvents) {
      await enqueueOfflineEvent(match.id, extra)
    }
    await refreshQueue()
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
      syncNow()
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
      second: new Date().getSeconds(),
      period,
      recordedAt: new Date().toISOString(),
    })
  }

  async function submitModalEvent() {
    if (!selectedSlot || !selectedDef) return
    const uuid = newEventUuid()
    const roster = selectedSlot.side === 'home' ? homeRoster : awayRoster
    const secPlayer = secondarySlotId ? roster.find((r) => r.slotId === secondarySlotId) : null

    const outcomeVal = chosenOutcome || selectedDef.outcomes?.[0] || undefined
    const subTypeVal = chosenSubType || selectedDef.subTypes?.[0] || undefined

    await recordEvent({
      eventUuid: uuid,
      teamSide: selectedSlot.side,
      playerSlot: selectedSlot.player.slotId,
      squadPlayerId: selectedSlot.player.squadPlayerId ?? undefined,
      playerName: selectedSlot.player.name,
      eventType: selectedDef.eventType,
      outcome: outcomeVal,
      subType: subTypeVal,
      secondaryPlayerSlot: secPlayer?.slotId,
      secondaryPlayerName: secPlayer?.name,
      pitchX: pitchZone?.x,
      pitchY: pitchZone?.y,
      minute,
      second: new Date().getSeconds(),
      period,
      recordedAt: new Date().toISOString(),
    })

    const needsSingleGkPrompt =
      match.collectionMode === 'single-agent' &&
      triggersPendingOutcome(match.sportKind, selectedDef.eventType, outcomeVal)

    const shotSide = selectedSlot.side
    const shooter = selectedSlot.player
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
        shooterSlot: shooter.slotId,
        shooterSquadPlayerId: shooter.squadPlayerId ?? null,
        shooterName: shooter.name,
      })
    }
  }

  async function quickRecordTap(def: EventDef, tapCount: 1 | 2) {
    if (!selectedSlot) return
    const resolved = resolveTapAction(def, tapCount)
    const uuid = newEventUuid()
    await recordEvent({
      eventUuid: uuid,
      teamSide: selectedSlot.side,
      playerSlot: selectedSlot.player.slotId,
      squadPlayerId: selectedSlot.player.squadPlayerId ?? undefined,
      playerName: selectedSlot.player.name,
      eventType: resolved.eventType,
      outcome: resolved.outcome,
      subType: def.subTypes?.[0],
      minute,
      second: new Date().getSeconds(),
      period,
      recordedAt: new Date().toISOString(),
    })
    const needsSingleGkPrompt =
      match.collectionMode === 'single-agent' &&
      triggersPendingOutcome(match.sportKind, resolved.eventType, resolved.outcome)
    const shotSide = selectedSlot.side
    const shooter = selectedSlot.player
    setSelectedSlot(null)
    setSelectedDef(null)
    setModalCat('all')
    if (needsSingleGkPrompt) {
      setPendingGkShot({
        shotUuid: uuid,
        shotTeamSide: shotSide,
        minute,
        shooterSlot: shooter.slotId,
        shooterSquadPlayerId: shooter.squadPlayerId ?? null,
        shooterName: shooter.name,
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
    }, 320)
    tapTimerRef.current = { key, timer }
  }

  async function logPlayerTouchlinePass(side: 'home' | 'away', player: RosterSlot, complete: boolean) {
    const isRugby = match.sportKind === 'rugby'
    const prev = lastPasserRef.current
    const isTeammateLink =
      prev && prev.side === side && prev.slotId !== player.slotId

    const uuid = newEventUuid()
    setRegisteredPlayerSlot(player.slotId)
    setTimeout(() => setRegisteredPlayerSlot((c) => (c === player.slotId ? null : c)), 700)

    await recordEvent({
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
      second: new Date().getSeconds(),
      period,
      recordedAt: new Date().toISOString(),
    })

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
    const target = activeDesktopTarget
    if (!target?.player) return
    const resolved = resolveTapAction(def, 1)
    const outcomeVal = overrideOutcome ?? resolved.outcome
    const subVal = overrideSubType ?? def.subTypes?.[0]
    const uuid = newEventUuid()
    setRegisteredActionKey(def.eventType)
    setTimeout(() => setRegisteredActionKey((c) => (c === def.eventType ? null : c)), 700)
    await recordEvent({
      eventUuid: uuid,
      teamSide: target.side,
      playerSlot: target.player.slotId,
      squadPlayerId: target.player.squadPlayerId ?? undefined,
      playerName: target.player.name,
      eventType: resolved.eventType,
      outcome: outcomeVal,
      subType: subVal,
      minute,
      second: new Date().getSeconds(),
      period,
      recordedAt: new Date().toISOString(),
    })
    if (match.collectionMode === 'single-agent' && triggersPendingOutcome(match.sportKind, resolved.eventType, outcomeVal)) {
      setPendingGkShot({
        shotUuid: uuid,
        shotTeamSide: target.side,
        minute,
        shooterSlot: target.player.slotId,
        shooterSquadPlayerId: target.player.squadPlayerId ?? null,
        shooterName: target.player.name,
      })
    }
    setDesktopSubDef(null)
  }

  function handleDesktopMetricDown(def: EventDef) {
    metricHoldFiredRef.current = false
    if (metricHoldRef.current) clearTimeout(metricHoldRef.current)
    metricHoldRef.current = setTimeout(() => {
      metricHoldFiredRef.current = true
      setDesktopSubDef(def)
      setDesktopSubType(def.subTypes?.[0] || '')
      setDesktopOutcome(def.outcomes?.[0] || '')
    }, 350)
  }

  function handleDesktopMetricUp(def: EventDef) {
    if (metricHoldRef.current) {
      clearTimeout(metricHoldRef.current)
      metricHoldRef.current = null
    }
    if (metricHoldFiredRef.current) return
    logDesktopMetric(def)
  }

  function handlePlayerPointerDown(side: 'home' | 'away', player: RosterSlot) {
    holdTriggeredRef.current = false
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true
      if (playerTapRef.current) {
        clearTimeout(playerTapRef.current.timer)
        playerTapRef.current = null
      }
      openPlayerMenu(side, player)
    }, 350)
  }

  function handlePlayerPointerUp(side: 'home' | 'away', player: RosterSlot) {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
    if (holdTriggeredRef.current) return
    if (!touchlinePassMode) {
      openPlayerMenu(side, player)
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
    }, 260)
    playerTapRef.current = { slotId: key, timer }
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
      second: new Date().getSeconds(),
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
    const next: RosterSlot[] = [
      ...current,
      {
        slotId: `${activeSide}-${Date.now()}`,
        name: newPlayerName.trim(),
        shirtNumber: newPlayerShirt ? Number(newPlayerShirt) : current.length + 1,
        position: newPlayerPos,
        isStarter: current.filter((p) => p.isStarter).length < (match.sportKind === 'rugby' ? 15 : 11),
      },
    ]
    await updateMatchMeta(activeSide === 'home' ? { homeRoster: next } : { awayRoster: next })
    setNewPlayerName('')
    setNewPlayerShirt('')
  }

  const eventsList = useMemo(() => {
    const order = match.sportKind === 'football' ? FOOTBALL_FREQ_ORDER : RUGBY_FREQ_ORDER
    const rank = new Map(order.map((k, idx) => [k, idx]))
    return (match.sportKind === 'football' ? FOOTBALL_EVENTS : RUGBY_EVENTS)
      .filter((d) => d.category !== 'meta')
      .slice()
      .sort((a, b) => (rank.get(a.eventType) ?? 999) - (rank.get(b.eventType) ?? 999))
  }, [match.sportKind])
  const shownRoster = activeSide === 'home' ? homeRoster : awayRoster
  const starters = shownRoster.filter((p) => p.isStarter)
  const bench = shownRoster.filter((p) => !p.isStarter)

  return (
    <div className="collect-page space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/agent"
          className="font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
        >
          &larr; Agent Hub
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-sm px-2 py-1 font-mono text-[11px] uppercase tracking-widest ${
              online ? 'border border-[#83c68e]/40 bg-[#83c68e]/15 text-[#83c68e]' : 'border border-amber-400/40 bg-amber-500/15 text-amber-300'
            }`}
          >
            {online ? 'Online' : 'Offline Mode'}
          </span>
          <span className="rounded-sm border border-white/20 bg-[#0a0f0c] px-2 py-1 font-mono text-[11px] uppercase tracking-widest tabular-nums text-white/80">
            Queue: {queued.length}
          </span>
          <button
            type="button"
            onClick={syncNow}
            disabled={syncing || !online}
            className="rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          <Link
            href={`/agent/${match.id}/film`}
            className="rounded-sm border border-[#83c68e]/40 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e] transition-colors hover:border-[#83c68e]"
          >
            Film Room
          </Link>
          <Link
            href={`/agent/${match.id}/report`}
            className="rounded-sm border border-white/25 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
          >
            Report / PDF
          </Link>
          {canExportCsv && (
            <a
              href={`/api/data-engine/matches/${match.id}/export`}
              className="rounded-sm border border-white/25 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
            >
              CSV
            </a>
          )}
          {dualJoinPath && (
            <button
              type="button"
              onClick={() => {
                const fullUrl = typeof window !== 'undefined' ? `${window.location.origin}${dualJoinPath}` : dualJoinPath
                navigator.clipboard?.writeText(fullUrl).catch(() => {})
                setCopiedJoin(true)
                setTimeout(() => setCopiedJoin(false), 2000)
              }}
              className="rounded-sm border border-[#83c68e]/40 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-[#83c68e] transition-colors hover:border-[#83c68e]"
            >
              {copiedJoin ? 'Join Link Copied!' : 'Copy Away Join Link'}
            </button>
          )}
        </div>
      </div>

      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
              {match.sportKind} · {match.collectionMode} {match.liveSyncApproved ? '· LIVE PUBLIC' : '· SHADOW'}
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="headline text-2xl sm:text-3xl">{match.homeName}</span>
              <span className="font-mono text-3xl font-bold tabular-nums text-accent sm:text-4xl">
                {compiled.homeScore} - {compiled.awayScore}
              </span>
              <span className="headline text-2xl sm:text-3xl">{match.awayName}</span>
            </div>
            {compiled.possession.tracked && (
              <p className="mt-1 font-mono text-xs tabular-nums text-white/80">
                Possession: {compiled.possession.homePossessionPct}% - {compiled.possession.awayPossessionPct}% · Territory: {compiled.possession.homeTerritoryPct}% - {compiled.possession.awayTerritoryPct}%
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              className="rounded-sm border border-white/25 bg-[#101a14] px-2.5 py-2 font-mono text-xs uppercase tracking-widest text-white focus:border-[#83c68e] focus:outline-none"
            >
              <option value="1H">1H</option>
              <option value="2H">2H</option>
              <option value="ET1">ET1</option>
              <option value="ET2">ET2</option>
            </select>
            <span className="font-mono text-2xl font-bold tabular-nums text-white">{minute}&apos;</span>
            <button
              type="button"
              onClick={() => setMinute((m) => Math.min(150, m + 1))}
              className="rounded-sm border border-white/25 px-2.5 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
            >
              +1&apos;
            </button>
            <button
              type="button"
              onClick={() => {
                const nextRunning = !clockRunning
                setClockRunning(nextRunning)
                updateMatchMeta({ status: nextRunning ? 'live' : 'halftime', currentMinute: minute })
              }}
              className="rounded-sm bg-[#83c68e] px-3 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
            >
              {clockRunning ? 'Pause / HT' : 'Kick Off / Live'}
            </button>
            <button
              type="button"
              onClick={() => {
                setClockRunning(false)
                updateMatchMeta({ status: 'finished', currentMinute: minute, approvalStatus: 'pending_review' })
              }}
              className="rounded-sm border border-white/25 px-3 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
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
                  setPendingGkShot({ shotUuid: p.eventUuid, shotTeamSide: p.teamSide, minute: p.minute })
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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 p-3">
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
                  className="rounded-sm bg-[#83c68e] px-3 py-1 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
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

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveSide('home')}
            className={`rounded-sm px-4 py-2.5 font-mono text-xs uppercase tracking-widest transition-colors ${
              activeSide === 'home' ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#0a0f0c] text-white/80 hover:border-[#83c68e] hover:text-white'
            }`}
          >
            {match.homeName}
          </button>
          <button
            type="button"
            onClick={() => setActiveSide('away')}
            className={`rounded-sm px-4 py-2.5 font-mono text-xs uppercase tracking-widest transition-colors ${
              activeSide === 'away' ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 bg-[#0a0f0c] text-white/80 hover:border-[#83c68e] hover:text-white'
            }`}
          >
            {match.awayName}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowPossBar((v) => !v)}
            className={`rounded-sm border px-3 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${
              showPossBar ? 'border-[#83c68e] bg-[#83c68e]/15 text-[#83c68e]' : 'border-white/20 bg-[#0a0f0c] text-white/80 hover:border-[#83c68e]'
            }`}
          >
            Possession ({possState === 'dead' ? 'Dead' : possState.toUpperCase()})
          </button>
          <button
            type="button"
            onClick={() => setShowRosterEdit((v) => !v)}
            className="rounded-sm border border-white/20 bg-[#0a0f0c] px-3 py-2 font-mono text-xs uppercase tracking-widest text-white/80 transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
          >
            {showRosterEdit ? 'Close Roster' : '+ Add / Edit Players'}
          </button>
        </div>
      </div>

      {showPossBar && (
        <div className="grid grid-cols-5 gap-1.5 rounded-sm border border-white/15 bg-[#0a0f0c] p-2">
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

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
              Step 1: Pick Player · Step 2: Tap Action (1x Positive / 2x Opposite)
            </p>
            <p className="text-xs text-white/60">
              Active Team: <strong className="text-white">{activeSide === 'home' ? match.homeName : match.awayName}</strong>
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTouchlinePassMode((v) => !v)}
              aria-pressed={touchlinePassMode}
              className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest"
            >
              {touchlinePassMode ? 'Touchline: 1-Tap Pass / Hold Menu' : 'Touchline: Always Open Menu'}
            </button>
            <button type="button" onClick={() => setSquadView('grid')} aria-pressed={squadView === 'grid'} className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest">
              Lineup Rows
            </button>
            <button type="button" onClick={() => setSquadView('pitch')} aria-pressed={squadView === 'pitch'} className="rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest">
              Pitch Map
            </button>
          </div>
        </div>
        {squadView === 'pitch' && (
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
              Mint circles = {match.homeName} · Dark circles = {match.awayName} · Tap any player circle to log
            </p>
            <TacticalPitchSvg
              sportKind={match.sportKind}
              players={buildFormationTokens(match.sportKind, starters, awayRoster.filter((p) => p.isStarter))}
              onSelectPlayer={(tok) => {
                const roster = tok.teamSide === 'home' ? homeRoster : awayRoster
                const found = roster.find((r) => r.slotId === tok.slotId)
                if (!found) return
                setActiveSide(tok.teamSide)
                setSelectedSlot({ side: tok.teamSide, player: found })
                setSelectedDef(null)
              }}
              ballPos={{ x: 50, y: 50 }}
            />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs uppercase tracking-widest text-white/60">
            {touchlinePassMode
              ? `1-Tap = Pass · 2-Tap = Incomplete · Hold / Right-Click = All Metrics (${activeSide === 'home' ? match.homeName : match.awayName})`
              : `Tap player to open metrics menu (${activeSide === 'home' ? match.homeName : match.awayName})`}
          </p>
          {lastPassNote && (
            <span className="rounded-sm border border-[#3b82f6]/50 bg-[#2563eb]/20 px-2.5 py-0.5 font-mono text-[11px] text-white">
              {lastPassNote}
            </span>
          )}
        </div>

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
              <p className="font-mono text-[10px] uppercase tracking-widest text-white/45">{row.label}</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {row.list.map((p) => (
                  <div key={p.slotId} className="relative flex">
                    <button
                      type="button"
                      data-registered={registeredPlayerSlot === p.slotId ? 'true' : undefined}
                      onPointerDown={() => handlePlayerPointerDown(activeSide, p)}
                      onPointerUp={() => handlePlayerPointerUp(activeSide, p)}
                      onPointerCancel={() => { if (holdTimerRef.current) clearTimeout(holdTimerRef.current) }}
                      onContextMenu={(e) => {
                        e.preventDefault()
                        openPlayerMenu(activeSide, p)
                      }}
                      className="flex min-h-[58px] w-full items-center justify-between gap-2 rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-3 py-2 pr-9 text-left text-white transition-colors"
                    >
                      <span className="truncate text-xs font-semibold">{p.name}</span>
                      <span className="shrink-0 font-mono text-base font-bold tabular-nums text-[#83c68e]">
                        #{p.shirtNumber ?? '-'}
                      </span>
                    </button>
                    <button
                      type="button"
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
                ))}
              </div>
            </div>
          ))}

        {bench.length > 0 && (
          <div className="mt-4 border-t border-white/15 pt-3">
            <p className="mb-2 font-mono text-xs uppercase tracking-widest text-white/60">Bench</p>
            <div className="flex flex-wrap gap-2">
              {bench.map((p) => (
                <button
                  key={p.slotId}
                  type="button"
                  onClick={() => {
                    setSelectedSlot({ side: activeSide, player: p })
                    setSelectedDef(null)
                  }}
                  className="rounded-sm border border-white/25 bg-black/25 px-3 py-2 text-xs font-semibold transition-colors hover:border-accent"
                >
                  <span className="mr-1 font-mono tabular-nums text-accent">#{p.shirtNumber ?? '-'}</span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP RIGHT PANE: FREQUENCY-ORDERED METRICS (1-Tap Complete / Hold Sub-Events) */}
      <div className="hidden space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white lg:block">
        <div className="border-b border-white/10 pb-2">
          <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
            Desktop Metric Pad (Closest = Most Frequent)
          </p>
          <p className="mt-0.5 text-xs text-white/75">
            Target: <strong className="text-white">#{activeDesktopTarget?.player?.shirtNumber ?? '-'} {activeDesktopTarget?.player?.name || 'Pick Player'}</strong>
            <span className="ml-2 text-white/50">· 1-Tap = Complete · Hold / Right-Click = Sub-Events</span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {eventsList.slice(0, 21).map((def) => (
            <button
              key={def.eventType}
              type="button"
              data-registered={registeredActionKey === def.eventType ? 'true' : undefined}
              onPointerDown={() => handleDesktopMetricDown(def)}
              onPointerUp={() => handleDesktopMetricUp(def)}
              onPointerCancel={() => { if (metricHoldRef.current) clearTimeout(metricHoldRef.current) }}
              onContextMenu={(e) => {
                e.preventDefault()
                setDesktopSubDef(def)
                setDesktopSubType(def.subTypes?.[0] || '')
                setDesktopOutcome(def.outcomes?.[0] || '')
              }}
              className="rounded-sm border border-[#2a4a3a] bg-[#1a2e22] px-2 py-2 text-left font-mono text-[11px] uppercase tracking-wider text-white"
            >
              <div className="truncate">{def.label}</div>
              {(def.subTypes?.length || (def.outcomes?.length ?? 0) > 1) && (
                <div className="text-[9px] text-[#83c68e]">Hold: sub-events</div>
              )}
            </button>
          ))}
        </div>

        {desktopSubDef && (
          <div className="space-y-2 rounded-sm border border-[#83c68e]/40 bg-[#101a14] p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                {desktopSubDef.label} · Sub-Events
              </span>
              <button type="button" onClick={() => setDesktopSubDef(null)} className="btn-pip font-mono text-xs text-white/60">Close</button>
            </div>
            {desktopSubDef.subTypes && (
              <div className="flex flex-wrap gap-1.5">
                {desktopSubDef.subTypes.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => logDesktopMetric(desktopSubDef, desktopOutcome || desktopSubDef.outcomes?.[0], st)}
                    className="rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest"
                  >
                    {st}
                  </button>
                ))}
              </div>
            )}
            {desktopSubDef.outcomes && (
              <div className="flex flex-wrap gap-1.5">
                {desktopSubDef.outcomes.map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => logDesktopMetric(desktopSubDef, o, desktopSubType || desktopSubDef.subTypes?.[0])}
                    className="rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest"
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>

      <div className="rounded-sm border border-white/15 bg-[#0a0f0c] p-4 text-white">
        <h3 className="headline mb-3 text-2xl text-white">Event Ledger ({activeFeed.length})</h3>
        {!activeFeed.length ? (
          <p className="text-sm text-white/60">No events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {activeFeed.slice(0, 25).map((ev) => (
              <li key={ev.eventUuid} className="flex items-center justify-between gap-3 py-2.5 text-sm text-white">
                <div className="flex items-center gap-3">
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
                  className="rounded-sm border border-red-400/40 px-2.5 py-1 font-mono text-xs uppercase tracking-widest text-red-300 transition-colors hover:border-red-400 hover:bg-red-500/15"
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
                    onClick={submitModalEvent}
                    className="flex-1 rounded-sm bg-[#83c68e] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
                  >
                    Save Event ({minute}&apos;)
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
    </div>
  )
}