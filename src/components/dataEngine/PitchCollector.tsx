'use client'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import {
  FOOTBALL_EVENTS,
  RUGBY_EVENTS,
  newEventUuid,
  triggersPendingOutcome,
  type EngineSportKind,
  type EventDef,
} from '@/lib/dataEngine/dictionary'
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
}: {
  initialMatch: CollectorMatchProp
  initialLedger: LedgerRow[]
  canExportCsv: boolean
}) {
  const [match, setMatch] = useState<CollectorMatchProp>(initialMatch)
  const [serverLedger, setServerLedger] = useState<LedgerRow[]>(initialLedger)
  const [queued, setQueued] = useState<QueuedEventPayload[]>([])
  const [online, setOnline] = useState(true)
  const [syncing, setSyncing] = useState(false)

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

  const [showPossBar, setShowPossBar] = useState(false)
  const [possState, setPossState] = useState<string>('dead')

  const [pendingGkShot, setPendingGkShot] = useState<{
    shotUuid: string
    shotTeamSide: 'home' | 'away'
    minute: number
  } | null>(null)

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
    await enqueueOfflineEvent(match.id, payload)
    await refreshQueue()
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
    setSelectedSlot(null)
    setSelectedDef(null)
    setChosenOutcome('')
    setChosenSubType('')
    setSecondarySlotId('')
    setPitchZone(null)
    setModalCat('all')

    if (needsSingleGkPrompt) {
      setPendingGkShot({ shotUuid: uuid, shotTeamSide: shotSide, minute })
    }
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

  const eventsList = (match.sportKind === 'football' ? FOOTBALL_EVENTS : RUGBY_EVENTS).filter(
    (d) => d.category !== 'meta',
  )
  const shownRoster = activeSide === 'home' ? homeRoster : awayRoster
  const starters = shownRoster.filter((p) => p.isStarter)
  const bench = shownRoster.filter((p) => !p.isStarter)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/collect" className="kicker text-accent underline">
          &larr; Collector Hub
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`kicker rounded-sm px-2 py-1 ${
              online ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-300'
            }`}
          >
            {online ? 'Online' : 'Offline Mode'}
          </span>
          <span className="kicker rounded-sm border border-rule px-2 py-1 font-mono tabular-nums">
            Queue: {queued.length}
          </span>
          <button
            type="button"
            onClick={syncNow}
            disabled={syncing || !online}
            className="kicker rounded-sm bg-accent px-3 py-1.5 text-white transition-colors hover:opacity-90 disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          <Link
            href={`/collect/${match.id}/report`}
            className="kicker rounded-sm border border-rule px-3 py-1.5 transition-colors hover:border-accent hover:text-accent"
          >
            Report / PDF
          </Link>
          {canExportCsv && (
            <a
              href={`/api/data-engine/matches/${match.id}/export`}
              className="kicker rounded-sm border border-rule px-3 py-1.5 transition-colors hover:border-accent hover:text-accent"
            >
              CSV
            </a>
          )}
        </div>
      </div>

      <div className="rounded-sm border border-rule bg-brand p-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="kicker text-white/75">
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
              className="kicker rounded-sm border border-white/25 bg-black/30 px-2 py-2 text-white"
            >
              <option value="1H">1H</option>
              <option value="2H">2H</option>
              <option value="ET1">ET1</option>
              <option value="ET2">ET2</option>
            </select>
            <span className="font-mono text-2xl font-bold tabular-nums">{minute}&apos;</span>
            <button
              type="button"
              onClick={() => setMinute((m) => Math.min(150, m + 1))}
              className="kicker rounded-sm border border-white/30 px-2.5 py-2 hover:bg-white/10"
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
              className="kicker rounded-sm bg-accent px-3 py-2 text-white"
            >
              {clockRunning ? 'Pause / HT' : 'Kick Off / Live'}
            </button>
            <button
              type="button"
              onClick={() => {
                setClockRunning(false)
                updateMatchMeta({ status: 'finished', currentMinute: minute, approvalStatus: 'pending_review' })
              }}
              className="kicker rounded-sm border border-white/30 px-3 py-2 hover:bg-white/10"
            >
              Finish
            </button>
          </div>
        </div>
      </div>

      {pendingPrompts.length > 0 && (
        <div className="rounded-sm border-2 border-yellow-500 bg-yellow-500/15 p-3">
          {pendingPrompts.map((p) => (
            <div key={p.eventUuid} className="flex flex-wrap items-center justify-between gap-2">
              <p className="kicker text-yellow-800 dark:text-yellow-200">
                Action Needed ({p.minute}&apos;): {p.teamSide.toUpperCase()} Shot on Target — Record Opponent GK Action
              </p>
              <button
                type="button"
                onClick={() =>
                  setPendingGkShot({ shotUuid: p.eventUuid, shotTeamSide: p.teamSide, minute: p.minute })
                }
                className="kicker rounded-sm bg-accent px-3 py-2 text-white"
              >
                Resolve GK Action
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveSide('home')}
            className={`kicker rounded-sm px-4 py-2.5 transition-colors ${
              activeSide === 'home' ? 'bg-brand text-white' : 'border border-rule bg-paper'
            }`}
          >
            {match.homeName}
          </button>
          <button
            type="button"
            onClick={() => setActiveSide('away')}
            className={`kicker rounded-sm px-4 py-2.5 transition-colors ${
              activeSide === 'away' ? 'bg-brand text-white' : 'border border-rule bg-paper'
            }`}
          >
            {match.awayName}
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowPossBar((v) => !v)}
            className={`kicker rounded-sm border px-3 py-2 transition-colors ${
              showPossBar ? 'border-accent bg-accent/10 text-accent' : 'border-rule bg-paper'
            }`}
          >
            Possession / Territory
          </button>
          <button
            type="button"
            onClick={() => setShowRosterEdit((v) => !v)}
            className="kicker rounded-sm border border-rule bg-paper px-3 py-2 transition-colors hover:border-accent"
          >
            {showRosterEdit ? 'Close Roster' : '+ Add / Edit Players'}
          </button>
        </div>
      </div>

      {showPossBar && (
        <div className="grid grid-cols-5 gap-1.5 rounded-sm border border-rule bg-paper p-2">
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
              className={`kicker rounded-sm py-2 text-[10px] ${
                possState === btn.k ? 'bg-accent text-white' : 'border border-rule'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      )}

      {showRosterEdit && (
        <form onSubmit={addRosterPlayer} className="flex flex-wrap gap-2 rounded-sm border border-rule bg-paper p-3">
          <input
            value={newPlayerName}
            onChange={(e) => setNewPlayerName(e.target.value)}
            placeholder="Player name"
            required
            className="flex-1 rounded-sm border border-rule bg-transparent px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={newPlayerShirt}
            onChange={(e) => setNewPlayerShirt(e.target.value)}
            placeholder="#"
            className="w-20 rounded-sm border border-rule bg-transparent px-3 py-2 font-mono text-sm"
          />
          <select
            value={newPlayerPos}
            onChange={(e) => setNewPlayerPos(e.target.value)}
            className="rounded-sm border border-rule bg-paper px-3 py-2 text-sm"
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
          <button type="submit" className="kicker rounded-sm bg-accent px-4 py-2 text-white">
            Add Player
          </button>
        </form>
      )}

      <div className="rounded-sm border border-rule bg-[#002d04] p-4 text-white">
        <p className="kicker mb-3 text-white/75">Tap a player to log an event ({activeSide.toUpperCase()})</p>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
          {starters.map((p) => (
            <button
              key={p.slotId}
              type="button"
              onClick={() => {
                setSelectedSlot({ side: activeSide, player: p })
                setSelectedDef(null)
              }}
              className="flex min-h-[64px] flex-col items-center justify-center rounded-sm border border-white/25 bg-black/30 p-2 text-center transition-colors hover:border-accent active:bg-accent"
            >
              <span className="font-mono text-lg font-bold tabular-nums text-accent">
                {p.shirtNumber ?? '-'}
              </span>
              <span className="mt-0.5 line-clamp-1 text-xs font-semibold">{p.name}</span>
              {p.position && <span className="kicker text-[9px] text-white/70">{p.position}</span>}
            </button>
          ))}
        </div>

        {bench.length > 0 && (
          <div className="mt-4 border-t border-white/20 pt-3">
            <p className="kicker mb-2 text-white/70">Bench</p>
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

      <div className="rounded-sm border border-rule bg-paper p-4">
        <h3 className="headline mb-3 text-2xl">Event Ledger ({activeFeed.length})</h3>
        {!activeFeed.length ? (
          <p className="text-sm text-neutral-600 dark:text-neutral-300">No events recorded yet.</p>
        ) : (
          <ul className="divide-y divide-rule">
            {activeFeed.slice(0, 25).map((ev) => (
              <li key={ev.eventUuid} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold tabular-nums text-accent">{ev.minute}&apos;</span>
                  <span className="kicker text-neutral-600 dark:text-neutral-300">{ev.teamSide}</span>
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
                  className="kicker rounded-sm border border-rule px-2.5 py-1 text-red-600 transition-colors hover:border-red-600"
                >
                  Undo
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-2 sm:items-center">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-sm border border-rule bg-paper p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="kicker text-accent">{selectedSlot.side} event</p>
                <h3 className="headline text-2xl">
                  #{selectedSlot.player.shirtNumber ?? '-'} {selectedSlot.player.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlot(null)
                  setSelectedDef(null)
                }}
                className="kicker rounded-sm border border-rule px-3 py-2"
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
                      className={`kicker rounded-sm px-2.5 py-1 text-[10px] ${
                        modalCat === c.id ? 'bg-accent text-white' : 'border border-rule'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {eventsList
                    .filter((def) => modalCat === 'all' || modalCat.split(',').includes(def.category))
                    .map((def) => (
                      <button
                        key={def.eventType}
                        type="button"
                        onClick={() => {
                          setSelectedDef(def)
                          setChosenOutcome(def.outcomes?.[0] || '')
                          setChosenSubType(def.subTypes?.[0] || '')
                          setSecondarySlotId('')
                        }}
                        className="kicker min-h-[52px] rounded-sm border border-rule bg-paper px-2 py-3 text-center transition-colors hover:border-accent hover:bg-accent hover:text-white"
                      >
                        {def.label}
                      </button>
                    ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="headline text-xl">{selectedDef.label}</p>
                {selectedDef.subTypes && (
                  <div>
                    <p className="kicker mb-1.5">Type / Source / Facet</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedDef.subTypes.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setChosenSubType(st)}
                          className={`kicker rounded-sm px-3 py-2 ${
                            chosenSubType === st ? 'bg-brand text-white' : 'border border-rule'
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
                    <p className="kicker mb-1.5">Outcome</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedDef.outcomes.map((o) => (
                        <button
                          key={o}
                          type="button"
                          onClick={() => setChosenOutcome(o)}
                          className={`kicker rounded-sm px-3 py-2 ${
                            chosenOutcome === o ? 'bg-accent text-white' : 'border border-rule'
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
                    <p className="kicker mb-1.5">
                      {selectedDef.eventType === 'sub' ? 'Player coming OFF' : 'Assisted by (optional)'}
                    </p>
                    <select
                      value={secondarySlotId}
                      onChange={(e) => setSecondarySlotId(e.target.value)}
                      className="w-full rounded-sm border border-rule bg-paper px-3 py-2 text-sm"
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
                  <p className="kicker mb-1.5">Pitch Zone (optional, for Shot/Try/Kick maps)</p>
                  <div className="grid grid-cols-3 gap-1 rounded-sm border border-rule bg-[#002d04] p-1.5">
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
                        className={`kicker rounded-sm py-1.5 text-[10px] transition-colors ${
                          pitchZone?.label === z.label
                            ? 'bg-accent text-white'
                            : 'border border-white/20 text-white/80 hover:border-white'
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
                    className="kicker rounded-sm border border-rule px-4 py-3"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={submitModalEvent}
                    className="kicker flex-1 rounded-sm bg-accent px-4 py-3 text-white"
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
          <div className="w-full max-w-md rounded-sm border border-rule bg-paper p-5">
            <p className="kicker text-yellow-600">Dual-Entry Resolution</p>
            <h3 className="headline mt-1 text-2xl">Goalkeeper Outcome ({pendingGkShot.minute}&apos;)</h3>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">
              A Shot on Target requires a Goalkeeper outcome to resolve the ledger.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => resolveGkAction('saved')}
                className="kicker rounded-sm bg-brand px-4 py-4 text-white"
              >
                GK Saved
              </button>
              <button
                type="button"
                onClick={() => resolveGkAction('conceded')}
                className="kicker rounded-sm bg-accent px-4 py-4 text-white"
              >
                Goal Conceded
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPendingGkShot(null)}
              className="kicker mt-3 w-full rounded-sm border border-rule py-2"
            >
              Leave Pending
            </button>
          </div>
        </div>
      )}
    </div>
  )
}