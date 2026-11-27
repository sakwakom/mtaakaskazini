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
} from '@/lib/dataEngine/dictionary'
import {
  enqueueOfflineEvent,
  flushOfflineQueue,
  getQueuedEvents,
  requestDurableStorage,
  type QueuedEventPayload,
} from '@/lib/dataEngine/offlineQueue'
import { debounce } from '@/lib/dataEngine/resilience'
import type { RosterSlot } from './PitchCollector'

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

function toYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url)
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').trim()
      return id ? `https://www.youtube.com/embed/${id}?enablejsapi=1` : null
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v')
      if (v) return `https://www.youtube.com/embed/${v}?enablejsapi=1`
      if (u.pathname.startsWith('/embed/')) return url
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
  const pitchSvgRef = useRef<SVGSVGElement | null>(null)

  const [match, setMatch] = useState<FilmMatchProp>(initialMatch)
  const [serverLedger, setServerLedger] = useState<ExtendedLedgerRow[]>(initialLedger)
  const [queued, setQueued] = useState<QueuedEventPayload[]>([])
  const [syncing, setSyncing] = useState(false)
  const [online, setOnline] = useState(true)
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

  const eventsList = match.sportKind === 'rugby' ? RUGBY_EVENTS : FOOTBALL_EVENTS
  const quickHotkeys = useMemo(() => eventsList.slice(0, 6), [eventsList])
  const activeRoster = activeSide === 'home' ? match.homeRoster : match.awayRoster

  const ytEmbed = useMemo(
    () => (videoTab === 'link' && streamUrlInput ? toYouTubeEmbed(streamUrlInput) : null),
    [videoTab, streamUrlInput],
  )
  const videoSrc = videoTab === 'local' ? localVideoUrl : !ytEmbed && streamUrlInput ? streamUrlInput : null

  const activeSegment = segments[activeSegIdx] ?? segments[0]
  const matchClockSec = useMemo(() => {
    const delta = Math.max(0, currentTimeSec - (activeSegment?.videoOffsetSec ?? 0))
    return (activeSegment?.clockStartSec ?? 0) + delta
  }, [currentTimeSec, activeSegment])
  const currentMinute = Math.min(150, Math.floor(matchClockSec / 60))
  const currentSecond = Math.floor(matchClockSec % 60)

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
          const data = await stateRes.json()
          if (Array.isArray(data.ledger)) setServerLedger(data.ledger)
        }
      }
    } finally {
      setSyncing(false)
    }
  }, [match.id, refreshQueue])

  useEffect(() => {
    requestDurableStorage()
    refreshQueue()
    const onOnline = () => {
      setOnline(true)
      syncNow()
    }
    const onOffline = () => setOnline(false)
    setOnline(typeof navigator !== 'undefined' ? navigator.onLine : true)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [refreshQueue, syncNow])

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
        if (!prev || r.eventUuid.localeCompare(prev.eventUuid) >= 0) {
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
      .sort((a, b) => (a.videoStartMs ?? a.minute * 60_000) - (b.videoStartMs ?? b.minute * 60_000))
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

  const seekToMs = useCallback((ms?: number | null) => {
    if (ms == null || !videoRef.current) return
    const sec = Math.max(0, (ms - 2000) / 1000)
    videoRef.current.currentTime = sec
    setCurrentTimeSec(sec)
  }, [])

  const togglePlay = useCallback(() => {
    const v = videoRef.current
    if (!v) return
    if (v.paused) {
      v.play().catch(() => {})
      setPlaying(true)
    } else {
      v.pause()
      setPlaying(false)
    }
  }, [])

  const jumpSec = useCallback((delta: number) => {
    const v = videoRef.current
    if (!v) return
    v.currentTime = Math.max(0, Math.min(v.duration || 99999, v.currentTime + delta))
    setCurrentTimeSec(v.currentTime)
  }, [])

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
        videoRef.current?.pause()
        setPlaying(false)
      }
    }
  }, [playlistActive, playlistIdx, filteredPlays, currentTimeSec, seekToMs])

  const recordTaggedEvent = useCallback(
    async (def: EventDef) => {
      const player = activeRoster.find((p) => p.slotId === selectedPlayerSlot)
      const ms = Math.round(currentTimeSec * 1000)
      const payload: QueuedEventPayload = {
        eventUuid: newEventUuid(),
        teamSide: activeSide,
        playerSlot: player?.slotId,
        squadPlayerId: player?.squadPlayerId ?? undefined,
        playerName: player?.name,
        eventType: def.eventType,
        outcome: selectedOutcome || def.outcomes?.[0],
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
      await enqueueOfflineEvent(match.id, payload)
      await refreshQueue()
      setPitchStart(null)
      setPitchEnd(null)
      setStatusMsg(`Logged ${def.label} @ ${fmtClock(matchClockSec)}`)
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
      match.id,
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

  const debouncedSaveNote = useMemo(
    () =>
      debounce((ev: ExtendedLedgerRow, noteText: string) => {
        appendAmendment(ev, { note: noteText })
        setStatusMsg('Saved coach note (append-only)')
      }, 450),
    [appendAmendment],
  )

  // Keyboard hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault()
        togglePlay()
      } else if (e.key.toLowerCase() === 'j') {
        jumpSec(-5)
      } else if (e.key.toLowerCase() === 'l') {
        jumpSec(5)
      } else if (e.key === 'ArrowLeft') {
        jumpSec(e.shiftKey ? -10 : -2)
      } else if (e.key === 'ArrowRight') {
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
    const res = await fetch(`/api/data-engine/matches/${match.id}/state`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        filmUrl: streamUrlInput,
        videoSegments: segments,
        taggingState: overrides?.taggingState ?? 'tagging',
        approvalStatus: overrides?.approvalStatus,
      }),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok) {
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

  const maxTimelineMs = Math.max((match.sportKind === 'rugby' ? 80 : 90) * 60_000, durationSec * 1000)

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 text-white">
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

      {statusMsg && (
        <p className="rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 px-3 py-2 font-mono text-xs uppercase tracking-widest text-[#83c68e]">
          {statusMsg}
        </p>
      )}

      {/* PANE 1 (LEFT 60%) & PANE 2 (RIGHT 40%) */}
      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* PANE 1: VIDEO PLAYER + AI BOXES + TIMELINE SCRUBBER */}
        <section className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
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
            <div className="flex gap-2">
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
            {ytEmbed ? (
              <iframe
                src={ytEmbed}
                className="h-full w-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
                title={match.label}
              />
            ) : videoSrc ? (
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDurationSec(e.currentTarget.duration || 0)}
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
                    if (videoRef.current) videoRef.current.playbackRate = spd
                  }}
                  className={`rounded-sm px-2 py-1 font-mono ${
                    playbackRate === spd ? 'bg-[#83c68e] text-[#101a14]' : 'border border-white/20 text-white/75'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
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
                  const nextIdx = segments.length + 1
                  setSegments((prev) => [
                    ...prev,
                    {
                      segmentId: `seg-${nextIdx}`,
                      label: `Segment ${nextIdx} (2H)`,
                      period: '2H',
                      clockStartSec: match.sportKind === 'rugby' ? 2400 : 2700,
                      videoOffsetSec: currentTimeSec,
                    },
                  ])
                  setActiveSegIdx(segments.length)
                }}
                className="rounded-sm border border-white/20 px-2 py-1 font-mono text-[11px] uppercase tracking-widest text-white/75"
              >
                + Segment
              </button>
            </div>
          </div>

          {/* FILM TIMELINE SCRUBBER ("Every mark opens its play") */}
          <div className="space-y-1">
            <div className="flex justify-between font-mono text-[10px] uppercase tracking-widest text-white/60">
              <span>{activeFeed.length} plays · Click any mark to jump</span>
              <span>{fmtClock(currentTimeSec)} / {fmtClock(durationSec)}</span>
            </div>
            <div className="relative h-6 w-full rounded-sm border border-white/15 bg-[#101a14]">
              {activeFeed.map((ev) => {
                const ms = ev.videoStartMs ?? ev.minute * 60_000
                const leftPct = Math.max(0, Math.min(99, (ms / maxTimelineMs) * 100))
                return (
                  <button
                    key={ev.eventUuid}
                    type="button"
                    title={`${ev.minute}' ${ev.eventType} (${ev.teamSide})`}
                    onClick={() => seekToMs(ev.videoStartMs ?? ev.minute * 60_000)}
                    style={{ left: `${leftPct}%` }}
                    className={`absolute top-1 h-4 w-1.5 rounded-sm ${
                      ev.teamSide === 'home' ? 'bg-[#83c68e]' : 'bg-amber-400'
                    }`}
                  />
                )
              })}
            </div>
          </div>
        </section>

        {/* PANE 2: TAGGING PAD + INTERACTIVE PITCH SVG + AI INBOX */}
        <section className="space-y-4 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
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

          {/* Player & Outcome selector */}
          <div className="grid grid-cols-2 gap-2">
            <select
              value={selectedPlayerSlot}
              onChange={(e) => setSelectedPlayerSlot(e.target.value)}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 text-xs text-white"
            >
              <option value="">Nobody named (Quick Tag)</option>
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
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-widest text-white/60">
                Click or drag on pitch for vector (x1,y1 &rarr; x2,y2){' '}
                {pitchStart ? `· (${pitchStart.x},${pitchStart.y})` : ''}
                {pitchEnd ? ` -> (${pitchEnd.x},${pitchEnd.y})` : ''}
              </p>
              <svg
                ref={pitchSvgRef}
                viewBox="0 0 100 64"
                onPointerDown={(e) => handlePitchPointer(e, false)}
                onPointerUp={(e) => handlePitchPointer(e, true)}
                className="w-full cursor-crosshair rounded-sm border border-white/20 bg-[#101a14]"
              >
                <rect x="2" y="2" width="96" height="60" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.6" />
                <line x1="50" y1="2" x2="50" y2="62" stroke="rgba(255,255,255,0.25)" strokeWidth="0.5" />
                {match.sportKind === 'rugby' ? (
                  <>
                    <line x1="22" y1="2" x2="22" y2="62" stroke="rgba(255,255,255,0.2)" strokeDasharray="1.5" strokeWidth="0.4" />
                    <line x1="78" y1="2" x2="78" y2="62" stroke="rgba(255,255,255,0.2)" strokeDasharray="1.5" strokeWidth="0.4" />
                    <line x1="2" y1="15" x2="98" y2="15" stroke="rgba(255,255,255,0.15)" strokeDasharray="1" strokeWidth="0.4" />
                    <line x1="2" y1="49" x2="98" y2="49" stroke="rgba(255,255,255,0.15)" strokeDasharray="1" strokeWidth="0.4" />
                  </>
                ) : (
                  <>
                    <circle cx="50" cy="32" r="9" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
                    <rect x="2" y="18" width="14" height="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
                    <rect x="84" y="18" width="14" height="28" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.5" />
                  </>
                )}
                {pitchStart && (
                  <circle cx={pitchStart.x} cy={(pitchStart.y / 100) * 64} r="1.8" fill="#83c68e" />
                )}
                {pitchStart && pitchEnd && (
                  <line
                    x1={pitchStart.x}
                    y1={(pitchStart.y / 100) * 64}
                    x2={pitchEnd.x}
                    y2={(pitchEnd.y / 100) * 64}
                    stroke="#83c68e"
                    strokeWidth="0.9"
                  />
                )}
              </svg>
            </div>
          )}

          {/* Action Tag Buttons */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {eventsList.slice(0, 12).map((def, idx) => (
              <button
                key={def.eventType}
                type="button"
                onClick={() => recordTaggedEvent(def)}
                className="rounded-sm border border-white/20 bg-[#101a14] px-2 py-2 text-left font-mono text-[11px] uppercase tracking-wider text-white transition-colors hover:border-[#83c68e] hover:bg-[#83c68e] hover:text-[#101a14]"
              >
                {idx < 6 ? `[${idx + 1}] ` : ''}{def.label}
              </button>
            ))}
          </div>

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
                videoRef.current?.pause()
                setPlaying(false)
                return
              }
              setPlaylistIdx(0)
              setPlaylistActive(true)
              seekToMs(filteredPlays[0]?.videoStartMs ?? filteredPlays[0]?.minute * 60_000)
              videoRef.current?.play().catch(() => {})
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
                          seekToMs(ev.videoStartMs ?? ev.minute * 60_000)
                          videoRef.current?.play().catch(() => {})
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
                        value={ev.playerName || ''}
                        onChange={(e) => {
                          const picked = roster.find((p) => p.name === e.target.value)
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
                          <option key={p.slotId} value={p.name}>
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
