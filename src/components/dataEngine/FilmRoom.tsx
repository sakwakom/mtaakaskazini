'use client'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { compileMatchLedger, type LedgerRow } from '@/lib/dataEngine/compiler'
import {
  FOOTBALL_EVENTS,
  RUGBY_EVENTS,
  newEventUuid,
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
import { TIMING, effectiveStartMs, sortEventsByFrequency } from '@/lib/dataEngine/pitchGeometry'
import { useOfflineMatchSync } from '@/hooks/dataEngine/useOfflineMatchSync'
import {
  enqueueOfflineEvent,
  type QueuedEventPayload,
} from '@/lib/dataEngine/offlineQueue'
import { debounce } from '@/lib/dataEngine/debounce'
import { FilmTimelineBar } from './FilmTimelineBar'
import type { RosterSlot } from './PitchCollector'
import { PitchMetricPad } from './PitchMetricPad'
import { TacticalPitchSvg, buildFormationTokens } from './TacticalPitchSvg'

export interface VideoSegment {
  segmentId: string
  label: string
  period: '1H' | '2H' | 'ET1' | 'ET2'
  clockStartSec: number
  videoOffsetSec: number
  videoMissing?: boolean
}

export interface FilmMatchProp {
  id: string
  label: string
  sportKind: EngineSportKind
  homeName: string
  awayName: string
  status: 'scheduled' | 'live' | 'halftime' | 'finished' | 'cancelled'
  taggingState: 'queued' | 'tagging' | 'in_review' | 'live'
  approvalStatus: string
  isSandbox: boolean
  filmUrl: string
  filmFormation: string
  filmNotes: string
  videoSegments: VideoSegment[]
  homeAttackDirection1H: 'ltr' | 'rtl'
  homeRoster: RosterSlot[]
  awayRoster: RosterSlot[]
}

export interface ExtendedLedgerRow extends LedgerRow {
  bbox?: { label?: string; x?: number; y?: number; w?: number; h?: number; confidence?: number } | null
  confidence?: number | null
}

function toYouTubeVideoId(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim()
      return id || null
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return v
      if (u.pathname.startsWith('/embed/')) return u.pathname.split('/')[2] || null
      if (u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2] || null
    }
    return null
  } catch {
    return null
  }
}

function fmtClock(secTotal: number): string {
  const s = Math.max(0, Math.floor(secTotal))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function FilmRoom({
  initialMatch,
  initialLedger,
}: {
  initialMatch: FilmMatchProp
  initialLedger: ExtendedLedgerRow[]
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)
  const pitchSvgRef = useRef<SVGSVGElement | null>(null)

  const [match, setMatch] = useState<FilmMatchProp>(initialMatch)
  const {
    serverLedger,
    queued,
    online,
    syncing,
    syncError,
    setSyncError,
    refreshQueue,
    syncNow,
  } = useOfflineMatchSync<ExtendedLedgerRow>(match.id, initialLedger)
  const [statusMsg, setStatusMsg] = useState('')

  // Video state
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null)
  const [localFileName, setLocalFileName] = useState<string>('')
  const [streamUrlInput, setStreamUrlInput] = useState(initialMatch.filmUrl || '')
  const [videoTab, setVideoTab] = useState<'local' | 'link'>(
    initialMatch.filmUrl ? 'link' : 'local',
  )
  const [currentTimeSec, setCurrentTimeSec] = useState(0)
  const [durationSec, setDurationSec] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [showCvBoxes, setShowCvBoxes] = useState(true)

  // Segments calibration
  const [segments, setSegments] = useState<VideoSegment[]>(
    initialMatch.videoSegments.length
      ? initialMatch.videoSegments
      : [{ segmentId: 'seg-1', label: '1st Half', period: '1H', clockStartSec: 0, videoOffsetSec: 0 }],
  )
  const [activeSegIdx, setActiveSegIdx] = useState(0)

  // Tagging state
  const [activeSide, setActiveSide] = useState<'home' | 'away'>('home')
  const [tagMode, setTagMode] = useState<'quick' | 'detailed'>('quick')
  const [selectedOutcome, setSelectedOutcome] = useState('')
  const [selectedPlayerSlot, setSelectedPlayerSlot] = useState('')
  const [pitchStart, setPitchStart] = useState<{ x: number; y: number } | null>(null)
  const [pitchEnd, setPitchEnd] = useState<{ x: number; y: number } | null>(null)
  const [draggingPitch, setDraggingPitch] = useState(false)

  // Log, Pass-2 Naming & Playlist state
  const [filterUnassigned, setFilterUnassigned] = useState(false)
  const [filterTeam, setFilterTeam] = useState<'all' | 'home' | 'away'>('all')
  const [filterAction, setFilterAction] = useState<string>('all')
  const [playlistActive, setPlaylistActive] = useState(false)
  const [playlistIdx, setPlaylistIdx] = useState(0)
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({})
  const [filmFlowPrompt, setFilmFlowPrompt] = useState<{
    sourceSide: 'home' | 'away'
    linkedEventUuid: string
    actions: NextLogicalAction[]
  } | null>(null)
  const [registeredTagKey, setRegisteredTagKey] = useState<string | null>(null)
  const [pitchClickMode, setPitchClickMode] = useState<'location' | 'player'>('location')

  const eventsList = useMemo(
    () =>
      sortEventsByFrequency(
        match.sportKind === 'rugby' ? RUGBY_EVENTS : FOOTBALL_EVENTS,
        match.sportKind,
      ),
    [match.sportKind],
  )
  const quickHotkeys = useMemo(() => eventsList.slice(0, 6), [eventsList])
  const activeRoster = activeSide === 'home' ? match.homeRoster : match.awayRoster

  const ytVideoId = useMemo(
    () => (videoTab === 'link' && streamUrlInput ? toYouTubeVideoId(streamUrlInput) : null),
    [videoTab, streamUrlInput],
  )
  const videoSrc = videoTab === 'local' ? localVideoUrl : !ytVideoId && streamUrlInput ? streamUrlInput : null

  const activeSegment = segments[activeSegIdx] ?? segments[0]
  const matchClockSec = useMemo(() => {
    const delta = Math.max(0, currentTimeSec - (activeSegment?.videoOffsetSec ?? 0))
    return (activeSegment?.clockStartSec ?? 0) + delta
  }, [currentTimeSec, activeSegment])
  const currentMinute = Math.min(150, Math.floor(matchClockSec / 60))
  const currentSecond = Math.floor(matchClockSec % 60)

  useEffect(() => {
    setMatch(initialMatch)
  }, [initialMatch])

  useEffect(() => {
    if (!ytVideoId) {
      try { ytPlayerRef.current?.destroy?.() } catch {}
      ytPlayerRef.current = null
      return
    }
    let cancelled = false
    let pollTimer: ReturnType<typeof setInterval> | null = null

    const mountPlayer = () => {
      if (cancelled || !ytContainerRef.current) return
      const YT = (window as any).YT
      if (!YT?.Player) return
      try { ytPlayerRef.current?.destroy?.() } catch {}
      ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
        videoId: ytVideoId,
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          onReady: (ev: any) => {
            if (cancelled) return
            const d = ev.target?.getDuration?.()
            if (typeof d === 'number' && Number.isFinite(d) && d > 0) setDurationSec(d)
          },
          onStateChange: (ev: any) => {
            if (cancelled) return
            const st = (window as any).YT?.PlayerState
            if (st) setPlaying(ev.data === st.PLAYING)
          },
        },
      })
      pollTimer = setInterval(() => {
        const p = ytPlayerRef.current
        if (!p?.getCurrentTime) return
        const t = p.getCurrentTime()
        if (typeof t === 'number' && Number.isFinite(t)) setCurrentTimeSec(t)
        const d = p.getDuration?.()
        if (typeof d === 'number' && Number.isFinite(d) && d > 0) setDurationSec(d)
      }, 250)
    }

    const win = window as any
    if (win.YT?.Player) {
      mountPlayer()
    } else {
      const prevReady = win.onYouTubeIframeAPIReady
      win.onYouTubeIframeAPIReady = () => {
        prevReady?.()
        mountPlayer()
      }
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const s = document.createElement('script')
        s.src = 'https://www.youtube.com/iframe_api'
        document.head.appendChild(s)
      }
    }

    return () => {
      cancelled = true
      if (pollTimer) clearInterval(pollTimer)
      try { ytPlayerRef.current?.destroy?.() } catch {}
      ytPlayerRef.current = null
    }
  }, [ytVideoId])

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl)
    }
  }, [localVideoUrl])

  const mergedLedger = useMemo(() => {
    const seen = new Set<string>()
    const out: ExtendedLedgerRow[] = []
    for (const r of serverLedger) {
      if (!seen.has(r.eventUuid)) {
        seen.add(r.eventUuid)
        out.push(r)
      }
    }
    for (const q of queued) {
      if (!seen.has(q.eventUuid)) {
        seen.add(q.eventUuid)
        out.push({
          ...q,
          bbox: (q.bbox as ExtendedLedgerRow['bbox']) ?? null,
          sportKind: match.sportKind,
          category: eventsList.find((e) => e.eventType === q.eventType)?.category || 'action',
          ledgerStatus: 'resolved',
        })
      }
    }
    return out
  }, [serverLedger, queued, match.sportKind, eventsList])

  // Apply revokes + superseding amendments for display
  const activeFeed = useMemo(() => {
    const revoked = new Set<string>()
    const amendments = new Map<string, ExtendedLedgerRow>()
    for (const r of mergedLedger) {
      if (r.revokesEventUuid) revoked.add(r.revokesEventUuid)
      if (r.ledgerStatus === 'revoked') revoked.add(r.eventUuid)
      if (r.supersedesEventUuid) {
        const prev = amendments.get(r.supersedesEventUuid)
        const rTime = r.recordedAt || ''
        const pTime = prev?.recordedAt || ''
        if (!prev || rTime > pTime || (rTime === pTime && r.eventUuid.localeCompare(prev.eventUuid) >= 0)) {
          amendments.set(r.supersedesEventUuid, r)
        }
      }
    }
    return mergedLedger
      .filter(
        (r) =>
          !r.revokesEventUuid &&
          !r.supersedesEventUuid &&
          r.eventType !== 'revoke' &&
          !revoked.has(r.eventUuid),
      )
      .map((r) => {
        const am = amendments.get(r.eventUuid)
        if (!am) return r
        return {
          ...r,
          playerSlot: am.playerSlot ?? r.playerSlot,
          squadPlayerId: am.squadPlayerId ?? r.squadPlayerId,
          playerName: am.playerName ?? r.playerName,
          note: am.note ?? r.note,
          verificationStatus: am.verificationStatus ?? r.verificationStatus,
        }
      })
      .filter((r) => r.verificationStatus !== 'rejected')
      .sort((a, b) => effectiveStartMs(a) - effectiveStartMs(b))
  }, [mergedLedger])

  const compiled = useMemo(
    () => compileMatchLedger(mergedLedger, match.sportKind),
    [mergedLedger, match.sportKind],
  )

  const aiSuggestions = useMemo(
    () => activeFeed.filter((r) => r.source === 'ai_cv' && r.verificationStatus === 'suggested'),
    [activeFeed],
  )

  const unassignedCount = useMemo(
    () => activeFeed.filter((r) => !r.playerName).length,
    [activeFeed],
  )

  const filteredPlays = useMemo(() => {
    return activeFeed.filter((r) => {
      if (filterTeam !== 'all' && r.teamSide !== filterTeam) return false
      if (filterAction !== 'all' && r.eventType !== filterAction) return false
      if (filterUnassigned && r.playerName) return false
      return true
    })
  }, [activeFeed, filterTeam, filterAction, filterUnassigned])

  const activeCvBoxes = useMemo(() => {
    if (!showCvBoxes) return []
    const curMs = currentTimeSec * 1000
    return activeFeed.filter(
      (r) =>
        r.bbox &&
        r.videoStartMs != null &&
        Math.abs(r.videoStartMs - curMs) <= 2500,
    )
  }, [activeFeed, currentTimeSec, showCvBoxes])

  const seekToMs = useCallback(
    (ms?: number | null) => {
      if (ms == null) return
      const sec = Math.max(0, (ms - 2000) / 1000)
      if (ytVideoId && ytPlayerRef.current?.seekTo) {
        ytPlayerRef.current.seekTo(sec, true)
        setCurrentTimeSec(sec)
        return
      }
      if (!videoRef.current) return
      videoRef.current.currentTime = sec
      setCurrentTimeSec(sec)
    },
    [ytVideoId],
  )

  const togglePlay = useCallback(() => {
    if (ytVideoId && ytPlayerRef.current) {
      const st = (window as any).YT?.PlayerState
      const curState = ytPlayerRef.current.getPlayerState?.()
      if (st && curState === st.PLAYING) {
        ytPlayerRef.current.pauseVideo?.()
        setPlaying(false)
      } else {
        ytPlayerRef.current.playVideo?.()
        setPlaying(true)
      }
      return
    }
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      v.play().catch(() => {})
      setPlaying(true)
    } else {
      v.pause()
      setPlaying(false)
    }
  }, [ytVideoId])

  const jumpSec = useCallback(
    (delta: number) => {
      if (ytVideoId && ytPlayerRef.current?.getCurrentTime) {
        const cur = ytPlayerRef.current.getCurrentTime() || 0
        const dur = ytPlayerRef.current.getDuration?.() || 99999
        const next = Math.max(0, Math.min(dur, cur + delta))
        ytPlayerRef.current.seekTo?.(next, true)
        setCurrentTimeSec(next)
        return
      }
      const v = videoRef.current
      if (!v) return
      v.currentTime = Math.max(0, Math.min(v.duration || 99999, v.currentTime + delta))
      setCurrentTimeSec(v.currentTime)
    },
    [ytVideoId],
  )

  // Playlist auto-advance
  useEffect(() => {
    if (!playlistActive || !filteredPlays.length) return
    const currentClip = filteredPlays[playlistIdx]
    if (!currentClip || currentClip.videoStartMs == null) return
    const endSec = ((currentClip.videoEndMs ?? currentClip.videoStartMs + 4000) + 1500) / 1000
    if (currentTimeSec >= endSec) {
      if (playlistIdx + 1 < filteredPlays.length) {
        const nextIdx = playlistIdx + 1
        setPlaylistIdx(nextIdx)
        seekToMs(filteredPlays[nextIdx].videoStartMs)
      } else {
        setPlaylistActive(false)
        if (ytVideoId) ytPlayerRef.current?.pauseVideo?.()
        else videoRef.current?.pause()
        setPlaying(false)
      }
    }
  }, [playlistActive, playlistIdx, filteredPlays, currentTimeSec, seekToMs, ytVideoId])

  const recordTaggedEvent = useCallback(
    async (def: EventDef, tapCount: 1 | 2 = 1, overrideOutcome?: string, overrideSubType?: string) => {
      const player = activeRoster.find((p) => p.slotId === selectedPlayerSlot)
      const ms = Math.round(currentTimeSec * 1000)
      const resolved = resolveTapAction(def, tapCount)
      const payload: QueuedEventPayload = {
        eventUuid: newEventUuid(),
        teamSide: activeSide,
        playerSlot: player?.slotId,
        squadPlayerId: player?.squadPlayerId ?? undefined,
        playerName: player?.name,
        eventType: resolved.eventType,
        outcome: overrideOutcome || selectedOutcome || resolved.outcome,
        subType: overrideSubType || def.subTypes?.[0],
        minute: currentMinute,
        second: currentSecond,
        period: activeSegment?.period || '1H',
        pitchX: pitchStart?.x,
        pitchY: pitchStart?.y,
        endX: pitchEnd?.x,
        endY: pitchEnd?.y,
        videoStartMs: ms,
        videoEndMs: ms + 3000,
        source: 'manual',
        verificationStatus: 'verified',
        recordedAt: new Date().toISOString(),
      }
      const descFeed = [...activeFeed].reverse()
      const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
        match.sportKind,
        payload,
        descFeed,
      )
      setRegisteredTagKey(def.eventType)
      setTimeout(() => setRegisteredTagKey((cur) => (cur === def.eventType ? null : cur)), TIMING.REGISTER_FLASH_MS)
      await enqueueOfflineEvent(match.id, enrichedPrimary)
      for (const extra of extraEvents) {
        await enqueueOfflineEvent(match.id, extra)
      }
      await refreshQueue()
      setPitchStart(null)
      setPitchEnd(null)
      const next = getNextLogicalActions(match.sportKind, enrichedPrimary.eventType)
      if (next.length > 0) {
        setFilmFlowPrompt({
          sourceSide: enrichedPrimary.teamSide,
          linkedEventUuid: enrichedPrimary.eventUuid,
          actions: next,
        })
      }
      const assistTag = extraEvents.length ? ' (+ Auto-Assist!)' : ''
      setStatusMsg(`Logged ${enrichedPrimary.eventType} (${enrichedPrimary.outcome || 'ok'}) @ ${fmtClock(matchClockSec)}${assistTag}`)
      if (online) syncNow()
    },
    [
      activeRoster,
      selectedPlayerSlot,
      currentTimeSec,
      activeSide,
      selectedOutcome,
      currentMinute,
      currentSecond,
      activeSegment,
      pitchStart,
      pitchEnd,
      activeFeed,
      match.id,
      match.sportKind,
      matchClockSec,
      online,
      refreshQueue,
      syncNow,
    ],
  )

  const appendAmendment = useCallback(
    async (
      original: ExtendedLedgerRow,
      patch: {
        playerSlot?: string
        squadPlayerId?: number | string | null
        playerName?: string
        note?: string
        verificationStatus?: 'verified' | 'suggested' | 'rejected'
      },
    ) => {
      const payload: QueuedEventPayload = {
        eventUuid: newEventUuid(),
        supersedesEventUuid: original.eventUuid,
        teamSide: original.teamSide,
        eventType: original.eventType,
        minute: original.minute,
        second: original.second ?? 0,
        period: (original.period as any) || '1H',
        playerSlot: patch.playerSlot ?? original.playerSlot ?? undefined,
        squadPlayerId: patch.squadPlayerId ?? original.squadPlayerId ?? undefined,
        playerName: patch.playerName ?? original.playerName ?? undefined,
        note: patch.note ?? original.note ?? undefined,
        verificationStatus: patch.verificationStatus ?? 'verified',
        source: 'manual',
        recordedAt: new Date().toISOString(),
      }
      await enqueueOfflineEvent(match.id, payload)
      await refreshQueue()
      if (online) syncNow()
    },
    [match.id, online, refreshQueue, syncNow],
  )

  const noteDebouncersRef = useRef<Map<string, ReturnType<typeof debounce>>>(new Map())
  useEffect(() => {
    const map = noteDebouncersRef.current
    return () => {
      for (const d of map.values()) d.cancel()
      map.clear()
    }
  }, [])

  const debouncedSaveNote = useCallback(
    (ev: ExtendedLedgerRow, noteText: string) => {
      let fn = noteDebouncersRef.current.get(ev.eventUuid)
      if (!fn) {
        fn = debounce((row: ExtendedLedgerRow, txt: string) => {
          appendAmendment(row, { note: txt })
          setStatusMsg('Saved coach note (append-only)')
        }, TIMING.NOTE_DEBOUNCE_MS)
        noteDebouncersRef.current.set(ev.eventUuid, fn)
      }
      fn(ev, noteText)
    },
    [appendAmendment],
  )

  // Keyboard hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A') return
      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePlay()
      } else if (e.key.toLowerCase() === 'j') {
        jumpSec(-5)
      } else if (e.key.toLowerCase() === 'l') {
        jumpSec(5)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        jumpSec(e.shiftKey ? -10 : -2)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        jumpSec(e.shiftKey ? 10 : 2)
      } else if (e.key.toLowerCase() === 'a') {
        setActiveSide('home')
      } else if (e.key.toLowerCase() === 's') {
        setActiveSide('away')
      } else if (/^[1-6]$/.test(e.key)) {
        const def = quickHotkeys[Number(e.key) - 1]
        if (def) recordTaggedEvent(def)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [togglePlay, jumpSec, quickHotkeys, recordTaggedEvent])

  async function saveMatchVideoMeta(overrides?: Partial<FilmMatchProp>) {
    const res = await apiFetch(`/api/data-engine/matches/${match.id}/state`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filmUrl: streamUrlInput,
        videoSegments: segments,
        taggingState: overrides?.taggingState ?? 'tagging',
        approvalStatus: overrides?.approvalStatus,
      }),
    })
    if (!res.ok) {
      setSyncError(res.error || 'Could not save video metadata.')
      return
    }
    const data = res.data || {}
    setSyncError('')
    setMatch((m) => ({
      ...m,
      filmUrl: streamUrlInput,
      videoSegments: segments,
      taggingState: data.match?.taggingState || m.taggingState,
      approvalStatus: data.match?.approvalStatus || m.approvalStatus,
    }))
    setStatusMsg(
      data.autoPromoted
        ? `Auto-published Live -> Global Match #${data.promotedMatchId}`
        : 'Saved video sync & match state.',
    )
  }

  function handlePitchPointer(e: React.PointerEvent<SVGSVGElement>, isUp = false) {
    const svg = pitchSvgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const x = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)))
    const y = Math.max(0, Math.min(100, Math.round(((e.clientY - rect.top) / rect.height) * 100)))
    if (!isUp) {
      setPitchStart({ x, y })
      setPitchEnd(null)
      setDraggingPitch(true)
    } else if (draggingPitch) {
      setDraggingPitch(false)
      if (pitchStart && (Math.abs(x - pitchStart.x) > 2 || Math.abs(y - pitchStart.y) > 2)) {
        setPitchEnd({ x, y })
      }
    }
  }

  const formationTokens = useMemo(
    () => buildFormationTokens(match.sportKind, match.homeRoster, match.awayRoster),
    [match.sportKind, match.homeRoster, match.awayRoster],
  )

  return (
    <div className="collect-page mx-auto max-w-7xl space-y-5 px-4 py-6 text-white">
      {/* TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/agent"
            className="font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
          >
            &larr; Agent Hub
          </Link>
          <h1 className="headline text-2xl text-white">
            {match.label}{' '}
            <span className="font-mono text-base text-[#83c68e]">
              ({compiled.homeScore}-{compiled.awayScore})
            </span>
          </h1>
          <span className="rounded-sm border border-white/20 bg-[#0a0f0c] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-white/75">
            {match.taggingState}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm border border-white/20 bg-[#0a0f0c] px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest text-white/75">
            Queue: {queued.length}
          </span>
          <button
            type="button"
            onClick={syncNow}
            aria-busy={syncing}
            disabled={syncing || !online}
            className="rounded-sm border border-white/25 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          <button
            type="button"
            onClick={() => saveMatchVideoMeta({ taggingState: 'in_review', approvalStatus: 'pending_review' })}
            className="rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
          >
            Complete &amp; Submit
          </button>
          <Link
            href={`/agent/${match.id}/report`}
            className="rounded-sm border border-white/25 bg-[#0a0f0c] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] hover:text-[#83c68e]"
          >
            Report
          </Link>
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

      {statusMsg && (
        <p className="rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 px-3 py-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          {statusMsg}
        </p>
      )}

      {/* PANE 1 (LEFT 60%) & PANE 2 (RIGHT 40%) */}
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* PANE 1: VIDEO PLAYER + AI BOXES + TIMELINE SCRUBBER */}
        <section className="min-w-0 space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setVideoTab('local')}
                className={`rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest ${
                  videoTab === 'local'
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'border border-white/20 text-white/75'
                }`}
              >
                Local File (Zero Upload)
              </button>
              <button
                type="button"
                onClick={() => setVideoTab('link')}
                className={`rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest ${
                  videoTab === 'link'
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'border border-white/20 text-white/75'
                }`}
              >
                Stream / YouTube URL
              </button>
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 font-mono text-[11px] uppercase tracking-widest text-white/75">
              <input
                type="checkbox"
                checked={showCvBoxes}
                onChange={(e) => setShowCvBoxes(e.target.checked)}
              />
              AI CV Boxes
            </label>
          </div>

          {videoTab === 'local' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-white/15 bg-[#101a14] px-3 py-2">
              <input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  if (localVideoUrl) URL.revokeObjectURL(localVideoUrl)
                  setLocalVideoUrl(URL.createObjectURL(file))
                  setLocalFileName(file.name)
                }}
                className="text-xs text-white/80 file:mr-3 file:rounded-sm file:border-0 file:bg-[#83c68e] file:px-3 file:py-1 file:font-mono file:text-xs file:font-semibold file:text-[#101a14]"
              />
              <span className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">
                {localFileName ? `${localFileName} · On-Device` : 'Stays on your device — never uploaded'}
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <input
                value={streamUrlInput}
                onChange={(e) => setStreamUrlInput(e.target.value)}
                placeholder="Paste YouTube, MP4, or stream URL"
                className="flex-1 rounded-sm border border-white/20 bg-[#101a14] px-3 py-1.5 text-sm text-white placeholder:text-white/40 focus:border-[#83c68e] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => saveMatchVideoMeta()}
                className="rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14]"
              >
                Save Link
              </button>
            </div>
          )}

          {/* VIDEO CANVAS + SVG CV OVERLAY */}
          <div className="relative aspect-video w-full overflow-hidden rounded-sm border border-white/15 bg-black">
            {ytVideoId ? (
              <div ref={ytContainerRef} className="h-full w-full" />
            ) : videoSrc ? (
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => { setDurationSec(e.currentTarget.duration || 0); e.currentTarget.playbackRate = playbackRate }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center p-6 text-center text-white/50">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Drop or choose a match video file
                </p>
                <p className="mt-1 text-xs">
                  Zero upload latency. Hotkeys: Space (Play/Pause), J/L (±5s), ←/→ (±2s), A/S (Home/Away), 1–6 (Tag).
                </p>
              </div>
            )}

            {/* Toggleable YOLO CV Bounding-Box HUD */}
            {showCvBoxes && activeCvBoxes.length > 0 && (
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                {activeCvBoxes.map((ev) => {
                  const b = ev.bbox!
                  const w = Number(b.w ?? 0.2) * 100
                  const h = Number(b.h ?? 0.2) * 100
                  const x = Number(b.x ?? 0.5) * 100 - w / 2
                  const y = Number(b.y ?? 0.5) * 100 - h / 2
                  const conf = Math.round((Number(b.confidence ?? ev.confidence ?? 0.85)) * 100)
                  return (
                    <g key={ev.eventUuid}>
                      <rect
                        x={x}
                        y={y}
                        width={w}
                        height={h}
                        fill="none"
                        stroke="#83c68e"
                        strokeWidth="0.6"
                      />
                      <text x={x} y={Math.max(4, y - 1)} fill="#83c68e" fontSize="3">
                        {b.label || ev.eventType} {conf}%
                      </text>
                    </g>
                  )
                })}
              </svg>
            )}

            {/* Live Match Clock HUD */}
            <div className="pointer-events-none absolute left-2 top-2 rounded-sm bg-black/75 px-2 py-1 font-mono text-xs text-[#83c68e]">
              {activeSegment?.period || '1H'} {fmtClock(matchClockSec)}
            </div>
          </div>

          {/* PLAYBACK + SEGMENT SYNC BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => jumpSec(-10)} className="rounded-sm border border-white/20 px-2 py-1 font-mono">-10s</button>
              <button type="button" onClick={() => jumpSec(-2)} className="rounded-sm border border-white/20 px-2 py-1 font-mono">-2s</button>
              <button type="button" onClick={togglePlay} className="rounded-sm bg-[#83c68e] px-3 py-1 font-mono font-semibold text-[#101a14]">
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={() => jumpSec(2)} className="rounded-sm border border-white/20 px-2 py-1 font-mono">+2s</button>
              <button type="button" onClick={() => jumpSec(10)} className="rounded-sm border border-white/20 px-2 py-1 font-mono">+10s</button>
              {[0.5, 1, 1.5, 2].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    setPlaybackRate(spd)
                    if (ytVideoId && ytPlayerRef.current?.setPlaybackRate) ytPlayerRef.current.setPlaybackRate(spd)
                    else if (videoRef.current) videoRef.current.playbackRate = spd
                  }}
                  className={`rounded-sm px-2 py-1 font-mono ${
                    playbackRate === spd ? 'bg-[#83c68e] text-[#101a14]' : 'border border-white/20 text-white/75'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={activeSegIdx}
                onChange={(e) => setActiveSegIdx(Number(e.target.value))}
                className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-1 font-mono text-xs text-white"
              >
                {segments.map((s, idx) => (
                  <option key={s.segmentId} value={idx}>
                    {s.label} ({s.period} @{Math.floor(s.clockStartSec / 60)}&apos;)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = [...segments]
                  next[activeSegIdx] = { ...activeSegment, videoOffsetSec: currentTimeSec }
                  setSegments(next)
                  saveMatchVideoMeta()
                }}
                className="rounded-sm border border-[#83c68e]/40 px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-[#83c68e]"
              >
                Set Kickoff Here
              </button>
              <button
                type="button"
                onClick={() => {
                  setSegments((prev) => {
                    const nextIdx = prev.length + 1
                    setActiveSegIdx(prev.length)
                    return [
                      ...prev,
                      {
                        segmentId: `seg-${nextIdx}-${Date.now()}`,
                        label: `Segment ${nextIdx} (2H)`,
                        period: '2H',
                        clockStartSec: match.sportKind === 'rugby' ? 2400 : 2700,
                        videoOffsetSec: currentTimeSec,
                      },
                    ]
                  })
                }}
                className="rounded-sm border border-white/20 px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-white/75"
              >
                + Segment
              </button>
            </div>
          </div>

          {/* FILM TIMELINE SCRUBBER ("Every mark opens its play") */}
          <FilmTimelineBar
            sportKind={match.sportKind}
            events={activeFeed}
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            homeName={match.homeName}
            awayName={match.awayName}
            onSelectEvent={(ev) => seekToMs(ev.videoStartMs ?? ev.minute * 60_000)}
          />
        </section>

        {/* PANE 2: TAGGING PAD + INTERACTIVE PITCH SVG + AI INBOX */}
        <section className="min-w-0 space-y-4 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setActiveSide('home')}
                className={`rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest ${
                  activeSide === 'home'
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'border border-white/20 text-white/75'
                }`}
              >
                [A] {match.homeName}
              </button>
              <button
                type="button"
                onClick={() => setActiveSide('away')}
                className={`rounded-sm px-3 py-1.5 font-mono text-xs uppercase tracking-widest ${
                  activeSide === 'away'
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'border border-white/20 text-white/75'
                }`}
              >
                [S] {match.awayName}
              </button>
            </div>
            <div className="flex gap-1">
              {(['quick', 'detailed'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTagMode(m)}
                  className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest ${
                    tagMode === m ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 text-white/75'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Clear Tagging Context Pill */}
          <div className="rounded-sm border border-white/15 bg-[#101a14] px-3 py-2 text-xs">
            <span className="font-mono text-[10px] uppercase tracking-widest text-white/60">Tagging For: </span>
            <strong className="font-mono text-[#83c68e]">
              {activeSide === 'home' ? match.homeName : match.awayName}
            </strong>
            <span className="mx-1.5 text-white/30">·</span>
            <span className="text-white">
              {activeRoster.find((p) => p.slotId === selectedPlayerSlot)?.name || 'Team / Nobody named yet'}
            </span>
          </div>

          {/* Player & Outcome selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={selectedPlayerSlot}
              onChange={(e) => setSelectedPlayerSlot(e.target.value)}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="">Nobody named (Name in Pass-2)</option>
              {activeRoster.map((p) => (
                <option key={p.slotId} value={p.slotId}>
                  #{p.shirtNumber ?? '-'} {p.name}
                </option>
              ))}
            </select>
            <input
              value={selectedOutcome}
              onChange={(e) => setSelectedOutcome(e.target.value)}
              placeholder="Outcome override (optional)"
              className="rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white placeholder:text-white/40"
            />
          </div>

          {/* Interactive SVG Pitch (Football / Rugby) */}
          {tagMode === 'detailed' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                  {pitchClickMode === 'location'
                    ? `Drag pitch for arrow ${pitchStart ? `(${pitchStart.x},${pitchStart.y})` : ''}${pitchEnd ? ` -> (${pitchEnd.x},${pitchEnd.y})` : ''}`
                    : 'Click a numbered circle to pick player'}
                </p>
                <button
                  type="button"
                  onClick={() => setPitchClickMode((m) => (m === 'location' ? 'player' : 'location'))}
                  className="rounded-sm px-2 py-1 font-mono text-[10px] uppercase tracking-widest"
                >
                  Mode: {pitchClickMode === 'location' ? 'Draw Arrow' : 'Pick Player'}
                </button>
              </div>
              <TacticalPitchSvg
                sportKind={match.sportKind}
                svgRef={pitchSvgRef}
                onPointerDown={pitchClickMode === 'location' ? (e) => handlePitchPointer(e, false) : undefined}
                onPointerUp={pitchClickMode === 'location' ? (e) => handlePitchPointer(e, true) : undefined}
                players={pitchClickMode === 'player' ? formationTokens : []}
                onSelectPlayer={
                  pitchClickMode === 'player'
                    ? (tok) => {
                        setActiveSide(tok.teamSide)
                        setSelectedPlayerSlot(tok.slotId)
                      }
                    : undefined
                }
                vectorStart={pitchStart}
                vectorEnd={pitchEnd}
                ballPos={pitchStart}
                className="w-full cursor-crosshair rounded-sm border border-[#1f3b2c] bg-[#0b1115]"
              />
            </div>
          )}

          <p className="font-mono text-[10px] uppercase tracking-widest text-white/55">
            Hotkeys 1-6: {quickHotkeys.map((d, i) => `[${i + 1}] ${d.label}`).join(' · ')}
          </p>

          <PitchMetricPad
            eventsList={eventsList}
            targetLabel={`${activeSide === 'home' ? match.homeName : match.awayName} · ${activeRoster.find((p) => p.slotId === selectedPlayerSlot)?.name || 'Team / Unassigned'}`}
            registeredActionKey={registeredTagKey}
            onLogMetric={(def, overrideOutcome, overrideSubType) =>
              recordTaggedEvent(def, 1, overrideOutcome, overrideSubType)
            }
          />

          {filmFlowPrompt && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 px-2.5 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]">Next:</span>
                {filmFlowPrompt.actions.map((act) => (
                  <button
                    key={`${act.eventType}-${act.outcome || ''}`}
                    type="button"
                    onClick={async () => {
                      const targetSide =
                        act.teamSide === 'same'
                          ? filmFlowPrompt.sourceSide
                          : filmFlowPrompt.sourceSide === 'home' ? 'away' : 'home'
                      const ms = Math.round(currentTimeSec * 1000)
                      const rawEv: QueuedEventPayload = {
                        eventUuid: newEventUuid(),
                        teamSide: targetSide,
                        eventType: act.eventType,
                        outcome: act.outcome,
                        subType: act.subType,
                        minute: currentMinute,
                        second: currentSecond,
                        period: activeSegment?.period || '1H',
                        videoStartMs: ms,
                        videoEndMs: ms + 3000,
                        linkedEventUuid: filmFlowPrompt.linkedEventUuid,
                        source: 'manual',
                        verificationStatus: 'verified',
                        recordedAt: new Date().toISOString(),
                      }
                      const { enrichedPrimary, extraEvents } = deriveAutoChainedEvents(
                        match.sportKind,
                        rawEv,
                        [...activeFeed].reverse(),
                      )
                      await enqueueOfflineEvent(match.id, enrichedPrimary)
                      for (const extra of extraEvents) await enqueueOfflineEvent(match.id, extra)
                      await refreshQueue()
                      setFilmFlowPrompt(null)
                      if (online) syncNow()
                    }}
                    className="rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#101a14]"
                  >
                    {act.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFilmFlowPrompt(null)}
                className="font-mono text-[10px] uppercase text-white/60"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* AI CV SUGGESTION INBOX */}
          {aiSuggestions.length > 0 && (
            <div className="space-y-2 border-t border-white/15 pt-3">
              <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                AI CV Suggestions ({aiSuggestions.length})
              </p>
              <div className="max-h-40 space-y-1.5 overflow-y-auto">
                {aiSuggestions.map((ev) => (
                  <div
                    key={ev.eventUuid}
                    className="flex items-center justify-between gap-2 rounded-sm border border-white/15 bg-[#101a14] px-2.5 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => seekToMs(ev.videoStartMs)}
                      className="text-left font-mono text-white/90 hover:text-[#83c68e]"
                    >
                      {ev.eventType} · {ev.minute}&apos; ({Math.round((ev.confidence ?? 0.85) * 100)}%)
                    </button>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => appendAmendment(ev, { verificationStatus: 'verified' })}
                        className="rounded-sm bg-[#83c68e] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#101a14]"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => appendAmendment(ev, { verificationStatus: 'rejected' })}
                        className="rounded-sm border border-red-400/40 px-2 py-0.5 font-mono text-[10px] text-red-300"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* PANE 3: EVERY ACTION LOG + PASS-2 NAMING + PLAYLIST SEEKER */}
      <section className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="headline text-2xl text-white">Every Action ({filteredPlays.length})</h2>
            <button
              type="button"
              onClick={() => setFilterUnassigned((v) => !v)}
              className={`rounded-sm px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest ${
                filterUnassigned
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 text-white/80'
              }`}
            >
              Only Nobody Named ({unassignedCount})
            </button>
            <select
              value={filterTeam}
              onChange={(e) => setFilterTeam(e.target.value as any)}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-1 font-mono text-xs text-white"
            >
              <option value="all">Both Teams</option>
              <option value="home">{match.homeName}</option>
              <option value="away">{match.awayName}</option>
            </select>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-1 font-mono text-xs text-white"
            >
              <option value="all">All Actions</option>
              {eventsList.map((e) => (
                <option key={e.eventType} value={e.eventType}>
                  {e.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!filteredPlays.length}
            onClick={() => {
              if (playlistActive) {
                setPlaylistActive(false)
                if (ytVideoId) ytPlayerRef.current?.pauseVideo?.()
                else videoRef.current?.pause()
                setPlaying(false)
                return
              }
              setPlaylistIdx(0)
              setPlaylistActive(true)
              seekToMs(effectiveStartMs(filteredPlays[0]))
              if (ytVideoId) ytPlayerRef.current?.playVideo?.()
              else videoRef.current?.play().catch(() => {})
              setPlaying(true)
            }}
            className="rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] disabled:opacity-40"
          >
            {playlistActive
              ? `Stop Playlist (${playlistIdx + 1}/${filteredPlays.length})`
              : `Play Filtered Clips (${filteredPlays.length})`}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-white">
            <thead>
              <tr className="bg-white/[0.04] font-mono text-[10px] uppercase tracking-widest text-white/60">
                <th className="p-2">Film / Clock</th>
                <th className="p-2">Team</th>
                <th className="p-2">Player (Pass-2 Naming)</th>
                <th className="p-2">Action</th>
                <th className="p-2">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredPlays.map((ev) => {
                const roster = ev.teamSide === 'home' ? match.homeRoster : match.awayRoster
                return (
                  <tr key={ev.eventUuid} className="hover:bg-white/[0.03]">
                    <td className="p-2">
                      <button
                        type="button"
                        onClick={() => {
                          seekToMs(effectiveStartMs(ev))
                          if (ytVideoId) ytPlayerRef.current?.playVideo?.()
                          else videoRef.current?.play().catch(() => {})
                        }}
                        className="font-mono font-bold text-[#83c68e] hover:underline"
                      >
                        {ev.period || '1H'} {ev.minute}&apos;{String(ev.second ?? 0).padStart(2, '0')}
                      </button>
                    </td>
                    <td className="p-2 font-mono uppercase text-white/75">
                      {ev.teamSide === 'home' ? match.homeName : match.awayName}
                    </td>
                    <td className="p-2">
                      <select
                        value={ev.playerSlot || roster.find((p) => p.name === ev.playerName)?.slotId || ''}
                        onChange={(e) => {
                          const picked = roster.find((p) => p.slotId === e.target.value)
                          if (!picked) return
                          appendAmendment(ev, {
                            playerSlot: picked.slotId,
                            squadPlayerId: picked.squadPlayerId,
                            playerName: picked.name,
                          })
                        }}
                        className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-1 text-xs text-white"
                      >
                        <option value="">Nobody named</option>
                        {roster.map((p) => (
                          <option key={p.slotId} value={p.slotId}>
                            #{p.shirtNumber ?? '-'} {p.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-2 font-mono uppercase">
                      {ev.eventType}
                      {ev.outcome ? ` (${ev.outcome})` : ''}
                    </td>
                    <td className="p-2">
                      <input
                        value={noteDrafts[ev.eventUuid] ?? ev.note ?? ''}
                        onChange={(e) => {
                          const val = e.target.value
                          setNoteDrafts((d) => ({ ...d, [ev.eventUuid]: val }))
                          debouncedSaveNote(ev, val)
                        }}
                        placeholder="Add coach note..."
                        className="w-full min-w-[160px] rounded-sm border border-white/15 bg-[#101a14] px-2 py-1 text-xs text-white placeholder:text-white/35 focus:border-[#83c68e] focus:outline-none"
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
