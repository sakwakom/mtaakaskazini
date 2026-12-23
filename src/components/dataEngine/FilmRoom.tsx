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
import { runMatchQaAudit } from '@/lib/dataEngine/validation'
import { useOfflineMatchSync } from '@/hooks/dataEngine/useOfflineMatchSync'
import {
  enqueueOfflineEvent,
  type QueuedEventPayload,
} from '@/lib/dataEngine/offlineQueue'
import { debounce } from '@/lib/dataEngine/debounce'
import { useOnboarding } from '@/hooks/dataEngine/useOnboarding'
import { CoachmarkMicroTip } from './CoachmarkMicroTip'
import { CoachmarkOverlay } from './CoachmarkOverlay'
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

type TagConsoleMode = 'pad' | 'arrow' | 'player'

export function FilmRoom({
  initialMatch,
  initialLedger,
  currentUserId = null,
}: {
  initialMatch: FilmMatchProp
  initialLedger: ExtendedLedgerRow[]
  currentUserId?: string | null
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ytPlayerRef = useRef<any>(null)
  const ytContainerRef = useRef<HTMLDivElement | null>(null)
  const pitchSvgRef = useRef<SVGSVGElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [match, setMatch] = useState<FilmMatchProp>(initialMatch)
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
  } = useOfflineMatchSync<ExtendedLedgerRow>(match.id, initialLedger)
  const onboarding = useOnboarding('videoTagger', currentUserId)
  const [statusMsg, setStatusMsg] = useState('')
  const [daylightMode, setDaylightMode] = useState(false)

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
  const [tagConsoleMode, setTagConsoleMode] = useState<TagConsoleMode>('pad')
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
  const [qaOpen, setQaOpen] = useState(false)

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
  const quickRosterStarters = useMemo(
    () => activeRoster.filter((p) => p.isStarter).slice(0, 15),
    [activeRoster],
  )

  const ytVideoId = useMemo(
    () => (videoTab === 'link' && streamUrlInput ? toYouTubeVideoId(streamUrlInput) : null),
    [videoTab, streamUrlInput],
  )
  const videoSrc = videoTab === 'local' ? localVideoUrl : !ytVideoId && streamUrlInput ? streamUrlInput : null
  const hasVideoSource = Boolean(ytVideoId || videoSrc)

  const activeSegment = segments[activeSegIdx] ?? segments[0]
  const matchClockSec = useMemo(() => {
    const delta = Math.max(0, currentTimeSec - (activeSegment?.videoOffsetSec ?? 0))
    return (activeSegment?.clockStartSec ?? 0) + delta
  }, [currentTimeSec, activeSegment])
  const currentMinute = Math.min(150, Math.floor(matchClockSec / 60))
  const currentSecond = Math.floor(matchClockSec % 60)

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

  const latestRecordedEvent = useMemo(() => {
    if (!activeFeed.length) return null
    return activeFeed.reduce((latest, cur) => {
      const lTime = latest.recordedAt || ''
      const cTime = cur.recordedAt || ''
      if (cTime > lTime) return cur
      return latest
    }, activeFeed[activeFeed.length - 1])
  }, [activeFeed])

  const compiled = useMemo(
    () => compileMatchLedger(mergedLedger, match.sportKind),
    [mergedLedger, match.sportKind],
  )

  const qaWarnings = useMemo(
    () =>
      runMatchQaAudit(match.sportKind, mergedLedger, {
        home: match.homeRoster,
        away: match.awayRoster,
      }),
    [match.sportKind, mergedLedger, match.homeRoster, match.awayRoster],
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
      if (videoRef.current) {
        videoRef.current.currentTime = sec
      }
      setCurrentTimeSec(sec)
    },
    [ytVideoId],
  )

  const checkPlaylistAdvance = useCallback(
    (nextTimeSec: number) => {
      if (!playlistActive || !filteredPlays.length) return
      const currentClip = filteredPlays[playlistIdx]
      if (!currentClip) return
      const clipStartMs = effectiveStartMs(currentClip)
      const endSec = ((currentClip.videoEndMs ?? clipStartMs + 4000) + 1500) / 1000
      if (nextTimeSec >= endSec) {
        if (playlistIdx + 1 < filteredPlays.length) {
          const nextIdx = playlistIdx + 1
          setPlaylistIdx(nextIdx)
          seekToMs(effectiveStartMs(filteredPlays[nextIdx]))
        } else {
          setPlaylistActive(false)
          if (ytVideoId) ytPlayerRef.current?.pauseVideo?.()
          else videoRef.current?.pause()
          setPlaying(false)
        }
      }
    },
    [playlistActive, playlistIdx, filteredPlays, seekToMs, ytVideoId],
  )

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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const YT = (window as any).YT
      if (!YT?.Player) return
      try { ytPlayerRef.current?.destroy?.() } catch {}
      ytPlayerRef.current = new YT.Player(ytContainerRef.current, {
        videoId: ytVideoId,
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
        events: {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onReady: (ev: any) => {
            if (cancelled) return
            const d = ev.target?.getDuration?.()
            if (typeof d === 'number' && Number.isFinite(d) && d > 0) setDurationSec(d)
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onStateChange: (ev: any) => {
            if (cancelled) return
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const st = (window as any).YT?.PlayerState
            if (st) setPlaying(ev.data === st.PLAYING)
          },
        },
      })
      pollTimer = setInterval(() => {
        const p = ytPlayerRef.current
        if (!p?.getCurrentTime) return
        const t = p.getCurrentTime()
        if (typeof t === 'number' && Number.isFinite(t)) {
          setCurrentTimeSec(t)
          checkPlaylistAdvance(t)
        }
        const d = p.getDuration?.()
        if (typeof d === 'number' && Number.isFinite(d) && d > 0) setDurationSec(d)
      }, 250)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  }, [ytVideoId, checkPlaylistAdvance])

  // Simulated practice clock when no video file or stream is loaded
  useEffect(() => {
    if (hasVideoSource || !playing) return
    const timer = setInterval(() => {
      setCurrentTimeSec((prev) => {
        const next = Math.min(durationSec || 5400, prev + 0.25 * playbackRate)
        checkPlaylistAdvance(next)
        return next
      })
    }, 250)
    return () => clearInterval(timer)
  }, [hasVideoSource, playing, playbackRate, durationSec, checkPlaylistAdvance])

  useEffect(() => {
    return () => {
      if (localVideoUrl) URL.revokeObjectURL(localVideoUrl)
    }
  }, [localVideoUrl])

  const togglePlay = useCallback(() => {
    if (ytVideoId && ytPlayerRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    if (v && videoSrc) {
      if (v.paused) {
        v.play().catch(() => {})
        setPlaying(true)
      } else {
        v.pause()
        setPlaying(false)
      }
      return
    }
    setPlaying((p) => !p)
  }, [ytVideoId, videoSrc])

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
      if (v && videoSrc) {
        v.currentTime = Math.max(0, Math.min(v.duration || 99999, v.currentTime + delta))
        setCurrentTimeSec(v.currentTime)
        return
      }
      setCurrentTimeSec((prev) => Math.max(0, Math.min(durationSec || 5400, prev + delta)))
    },
    [ytVideoId, videoSrc, durationSec],
  )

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
        subType: overrideSubType || (resolved.eventType === 'ruck' ? undefined : def.subTypes?.[0]),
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

  const revokeEvent = useCallback(
    async (target: ExtendedLedgerRow) => {
      const payload: QueuedEventPayload = {
        eventUuid: newEventUuid(),
        teamSide: target.teamSide,
        eventType: 'revoke',
        minute: target.minute,
        second: target.second ?? 0,
        period: (target.period as QueuedEventPayload['period']) || '1H',
        revokesEventUuid: target.eventUuid,
        source: 'manual',
        verificationStatus: 'verified',
        recordedAt: new Date().toISOString(),
      }
      await enqueueOfflineEvent(match.id, payload)
      await refreshQueue()
      setStatusMsg(`Revoked ${target.eventType} (${target.minute}')`)
      if (online) syncNow()
    },
    [match.id, online, refreshQueue, syncNow],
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
        period: (original.period as QueuedEventPayload['period']) || '1H',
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (onboarding.isBlockingHotkeys) return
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
        setSelectedPlayerSlot('')
      } else if (e.key.toLowerCase() === 's') {
        setActiveSide('away')
        setSelectedPlayerSlot('')
      } else if (e.key.toLowerCase() === 'd') {
        e.preventDefault()
        setDaylightMode((v) => !v)
      } else if (/^[1-6]$/.test(e.key)) {
        const def = quickHotkeys[Number(e.key) - 1]
        if (def) recordTaggedEvent(def)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onboarding.isBlockingHotkeys, togglePlay, jumpSec, quickHotkeys, recordTaggedEvent])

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

  const selectedPlayer = activeRoster.find((p) => p.slotId === selectedPlayerSlot)

  return (
    <div
      data-theme={daylightMode ? 'daylight' : 'dark'}
      className="collect-page mx-auto w-full max-w-[1920px] space-y-3 px-3 py-4 text-white xl:px-5"
    >
      {/* WORKSPACE TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/agent"
            className="whitespace-nowrap shrink-0 font-mono text-xs uppercase tracking-widest text-[#83c68e] underline"
          >
            &larr; Agent Hub
          </Link>
          <nav aria-label="Match Workspace" className="flex flex-wrap items-center gap-1.5">
            <Link
              href={`/agent/${match.id}`}
              className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
            >
              Pitch Tagger
            </Link>
            <span
              aria-current="page"
              className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-widest text-[#101a14]"
            >
              Film Room
            </span>
            <Link
              href={`/agent/${match.id}/report`}
              className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white transition-colors hover:border-[#83c68e]"
            >
              Report
            </Link>
          </nav>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={daylightMode}
            onClick={() => setDaylightMode((v) => !v)}
            className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest text-white hover:border-[#83c68e]"
            title="Toggle outdoor daylight high-contrast mode (key: D)"
          >
            {daylightMode ? 'Night Mode' : 'Daylight'}
          </button>
          <button
            type="button"
            aria-pressed={onboarding.hydrated && onboarding.hintsEnabled}
            data-testid="hints-toggle-pill"
            onClick={onboarding.toggleHints}
            className={`whitespace-nowrap shrink-0 rounded-sm border px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest ${
              onboarding.hydrated && onboarding.hintsEnabled
                ? 'border-[#7AC78F] bg-[#7AC78F] font-bold text-[#07100A]'
                : 'border-[#2a4a3a] bg-[#16261d] text-white/80 hover:border-[#7AC78F]'
            }`}
            title="Toggle contextual onboarding hints & replay this screen's tour"
          >
            {onboarding.hydrated ? `? Hints: ${onboarding.hintsEnabled ? 'On' : 'Off'}` : '? Hints'}
          </button>
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest tabular-nums ${
              !online || retrying || queued.length > 0
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-white/15 bg-[#0a0f0c] text-white/75'
            }`}
            title={
              retrying
                ? 'Server temporarily busy; queued events retry automatically'
                : 'Sync connection and offline queue status'
            }
          >
            <span className={online && !retrying ? 'text-[#83c68e]' : 'text-amber-300'}>
              {!online ? 'Offline Mode' : retrying ? 'Retrying' : 'Online'}
            </span>
            <span aria-hidden="true" className="opacity-40">&middot;</span>
            <span>Queue {queued.length}</span>
          </span>
          <button
            type="button"
            onClick={syncNow}
            aria-busy={syncing}
            disabled={syncing || !online}
            className="whitespace-nowrap shrink-0 rounded-sm border border-[#2a4a3a] bg-[#16261d] px-3 py-1.5 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e] disabled:opacity-50"
          >
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
          <button
            type="button"
            onClick={() =>
              match.isSandbox
                ? saveMatchVideoMeta({ taggingState: 'tagging' })
                : saveMatchVideoMeta({ taggingState: 'in_review', approvalStatus: 'pending_review' })
            }
            title={
              match.isSandbox
                ? 'Save this training session (excluded from official competition review)'
                : 'Save video sync and submit this match for supervisor review'
            }
            className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] hover:opacity-90"
          >
            {match.isSandbox ? 'Save Training Session' : 'Complete & Submit'}
          </button>
        </div>
      </div>

      {/* COMPACT MATCH SUMMARY BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-white/15 bg-[#0a0f0c] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-xl text-white">
            {match.label}{' '}
            <span className="font-mono text-base tabular-nums text-[#83c68e]">
              ({compiled.homeScore}-{compiled.awayScore})
            </span>
          </h1>
          {match.isSandbox && (
            <span className="rounded-sm border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-200">
              Training
            </span>
          )}
          <span className="font-mono text-[11px] uppercase tracking-widest text-white/60">
            {match.sportKind}
            <span aria-hidden="true" className="mx-1.5 text-white/30">&middot;</span>
            {match.isSandbox ? 'training only' : match.taggingState}
          </span>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#83c68e]">
          {activeSegment?.period || '1H'} {fmtClock(matchClockSec)}
        </span>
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

      {/* 3-COLUMN FULL-WIDTH PC STUDIO COCKPIT (LEFT: ROSTER | CENTER: VIDEO + SCRUBBER | RIGHT: METRIC PAD) */}
      <div className="grid gap-3 xl:grid-cols-[252px_minmax(0,1fr)_390px] xl:items-start">
        {/* CENTER ON XL (FIRST ON MOBILE/TABLET): VIDEO PLAYER + AI BOXES + TRANSPORT + OPTIONAL PITCH + TIMELINE */}
        <section className="min-w-0 space-y-2.5 rounded-sm border border-white/15 bg-[#0a0f0c] p-3 xl:order-2">
          <div data-tour-id="source-bar" className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Video source">
                <button
                  type="button"
                  aria-pressed={videoTab === 'local'}
                  onClick={() => setVideoTab('local')}
                  className={`whitespace-nowrap shrink-0 rounded-sm px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest ${
                    videoTab === 'local'
                      ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                      : 'border border-white/20 text-white/75'
                  }`}
                >
                  Local File (Zero Upload)
                </button>
                <button
                  type="button"
                  aria-pressed={videoTab === 'link'}
                  onClick={() => setVideoTab('link')}
                  className={`whitespace-nowrap shrink-0 rounded-sm px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest ${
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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-white/15 bg-[#101a14] px-3 py-1.5">
                <input
                  ref={fileInputRef}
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
                  {localFileName ? `${localFileName} · On-Device` : 'Stays on device — or use Practice Timer below'}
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
                  className="whitespace-nowrap shrink-0 rounded-sm bg-[#83c68e] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14]"
                >
                  Save Link
                </button>
              </div>
            )}
          </div>

          {/* VIDEO CANVAS + SVG CV OVERLAY */}
          <div className="relative min-h-[250px] w-full overflow-hidden rounded-sm border border-white/15 bg-black sm:aspect-video">
            {ytVideoId ? (
              <div ref={ytContainerRef} className="h-full w-full" />
            ) : videoSrc ? (
              <video
                ref={videoRef}
                src={videoSrc}
                controls
                onTimeUpdate={(e) => {
                  const t = e.currentTarget.currentTime
                  setCurrentTimeSec(t)
                  checkPlaylistAdvance(t)
                }}
                onLoadedMetadata={(e) => {
                  setDurationSec(e.currentTarget.duration || 0)
                  e.currentTarget.playbackRate = playbackRate
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex h-full min-h-[250px] flex-col items-center justify-center gap-3 px-6 pb-6 pt-11 text-center text-white/65 sm:pt-6">
                <p className="font-mono text-xs uppercase tracking-widest text-[#83c68e]">
                  Practice Clock Mode {playing ? '(Running)' : '(Paused)'} · {fmtClock(matchClockSec)}
                </p>
                <p className="max-w-md text-xs text-white/60">
                  Press Play below to advance match time without a video file, or load an MP4 / YouTube link anytime. Hotkeys: Space (Play), J/L (&plusmn;5s), &larr;/&rarr; (&plusmn;2s), A/S (Team), 1&ndash;6 (Quick Tag).
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="whitespace-nowrap rounded-sm bg-[#83c68e] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14]"
                  >
                    {playing ? 'Pause Clock' : 'Start Practice Clock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoTab('local')
                      fileInputRef.current?.click()
                    }}
                    className="whitespace-nowrap rounded-sm border border-white/25 bg-[#16261d] px-3.5 py-2 font-mono text-xs uppercase tracking-widest text-white hover:border-[#83c68e]"
                  >
                    Choose Video File
                  </button>
                </div>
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
            <div className="pointer-events-none absolute left-2 top-2 rounded-sm bg-black/75 px-2 py-1 font-mono text-xs tabular-nums text-[#83c68e]">
              {activeSegment?.period || '1H'} {fmtClock(matchClockSec)}
            </div>
          </div>

          {/* GROUPED TRANSPORT + SEGMENT SYNC BAR */}
          <div
            data-tour-id="kickoff-controls"
            className="flex flex-col gap-1.5 rounded-sm border border-white/10 bg-[#101a14] px-2 py-1.5 text-[11px] xl:flex-row xl:flex-nowrap xl:items-center xl:justify-between xl:gap-1.5"
          >
            <div className="flex flex-wrap items-center gap-1 xl:flex-nowrap">
              <button type="button" onClick={() => jumpSec(-10)} className="whitespace-nowrap rounded-sm border border-white/20 px-1.5 py-1 font-mono">-10s</button>
              <button type="button" onClick={() => jumpSec(-2)} className="whitespace-nowrap rounded-sm border border-white/20 px-1.5 py-1 font-mono">-2s</button>
              <button type="button" onClick={togglePlay} className="whitespace-nowrap rounded-sm bg-[#83c68e] px-2 py-1 font-mono font-semibold text-[#101a14]">
                {playing ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={() => jumpSec(2)} className="whitespace-nowrap rounded-sm border border-white/20 px-1.5 py-1 font-mono">+2s</button>
              <button type="button" onClick={() => jumpSec(10)} className="whitespace-nowrap rounded-sm border border-white/20 px-1.5 py-1 font-mono">+10s</button>
              <span aria-hidden="true" className="mx-0.5 hidden h-3.5 w-px bg-white/15 sm:inline-block" />
              <div className="flex gap-1" role="group" aria-label="Playback speed">
                {[0.5, 1, 1.5, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    aria-pressed={playbackRate === spd}
                    onClick={() => {
                      setPlaybackRate(spd)
                      if (ytVideoId && ytPlayerRef.current?.setPlaybackRate) ytPlayerRef.current.setPlaybackRate(spd)
                      else if (videoRef.current) videoRef.current.playbackRate = spd
                    }}
                    className={`whitespace-nowrap rounded-sm px-1.5 py-1 font-mono ${
                      playbackRate === spd ? 'bg-[#83c68e] font-semibold text-[#101a14]' : 'border border-white/20 text-white/75'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-1 border-t border-white/10 pt-1.5 xl:flex-nowrap xl:border-t-0 xl:pt-0">
              <select
                aria-label="Match half segment"
                value={activeSegIdx}
                onChange={(e) => setActiveSegIdx(Number(e.target.value))}
                className="w-[98px] rounded-sm border border-white/20 bg-[#0a0f0c] px-1.5 py-1 font-mono text-[11px] text-white"
              >
                {segments.map((s, idx) => (
                  <option key={s.segmentId} value={idx}>
                    {s.period} @{Math.floor(s.clockStartSec / 60)}&apos;
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="Set kickoff sync point to current video timestamp"
                onClick={() => {
                  const next = [...segments]
                  next[activeSegIdx] = { ...activeSegment, videoOffsetSec: currentTimeSec }
                  setSegments(next)
                  saveMatchVideoMeta()
                }}
                className="whitespace-nowrap rounded-sm border border-[#83c68e]/40 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#83c68e]"
              >
                Kickoff
              </button>
              <button
                type="button"
                title="Add match half / segment"
                onClick={() => {
                  const nextIdx = segments.length + 1
                  const newIndex = segments.length
                  setSegments((prev) => [
                    ...prev,
                    {
                      segmentId: `seg-${nextIdx}-${Date.now()}`,
                      label: `Segment ${nextIdx} (2H)`,
                      period: '2H',
                      clockStartSec: match.sportKind === 'rugby' ? 2400 : 2700,
                      videoOffsetSec: currentTimeSec,
                    },
                  ])
                  setActiveSegIdx(newIndex)
                }}
                className="whitespace-nowrap rounded-sm border border-white/20 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-white/75"
              >
                + Seg
              </button>
            </div>
          </div>

          {/* Interactive SVG Pitch (optional spacious view beneath video when Arrow / Player mode active) */}
          {tagConsoleMode !== 'pad' && (
            <div className="space-y-1.5 rounded-sm border border-[#1f3b2c] bg-[#0b1115] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-widest text-white/70">
                  {tagConsoleMode === 'arrow'
                    ? `Drag pitch for arrow ${pitchStart ? `(${pitchStart.x},${pitchStart.y})` : ''}${pitchEnd ? ` -> (${pitchEnd.x},${pitchEnd.y})` : ''}`
                    : 'Click a numbered circle to arm player'}
                </p>
                {(pitchStart || pitchEnd) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPitchStart(null)
                      setPitchEnd(null)
                    }}
                    className="btn-pip font-mono text-[11px] uppercase text-[#83c68e] underline"
                  >
                    Clear XY
                  </button>
                )}
              </div>
              <TacticalPitchSvg
                sportKind={match.sportKind}
                svgRef={pitchSvgRef}
                onPointerDown={tagConsoleMode === 'arrow' ? (e) => handlePitchPointer(e, false) : undefined}
                onPointerUp={tagConsoleMode === 'arrow' ? (e) => handlePitchPointer(e, true) : undefined}
                players={tagConsoleMode === 'player' ? formationTokens : []}
                armedSlotId={selectedPlayerSlot || null}
                onSelectPlayer={
                  tagConsoleMode === 'player'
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

          {/* FILM TIMELINE SCRUBBER */}
          <div data-tour-id="timeline-scrubber">
            <FilmTimelineBar
              sportKind={match.sportKind}
              events={activeFeed}
              currentTimeSec={currentTimeSec}
              durationSec={durationSec || 5400}
              homeName={match.homeName}
              awayName={match.awayName}
              onSelectEvent={(ev) => seekToMs(effectiveStartMs(ev))}
            />
          </div>
        </section>

        {/* LEFT RAIL ON XL: TEAM SWITCHER + TAGGING MODE + COMPACT VERTICAL QUICK ROSTER */}
        <aside
          data-tour-id="player-roster-pad"
          className="min-w-0 space-y-2.5 rounded-sm border border-white/15 bg-[#0a0f0c] p-3 xl:sticky xl:top-3 xl:order-1"
        >
          <div className="grid grid-cols-1 gap-1.5" role="group" aria-label="Active team">
            <button
              type="button"
              aria-pressed={activeSide === 'home'}
              onClick={() => {
                setActiveSide('home')
                setSelectedPlayerSlot('')
              }}
              className={`truncate whitespace-nowrap rounded-sm px-2.5 py-2 text-left font-mono text-[11px] uppercase tracking-widest ${
                activeSide === 'home'
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 text-white/75'
              }`}
            >
              [A] {match.homeName}
            </button>
            <button
              type="button"
              aria-pressed={activeSide === 'away'}
              onClick={() => {
                setActiveSide('away')
                setSelectedPlayerSlot('')
              }}
              className={`truncate whitespace-nowrap rounded-sm px-2.5 py-2 text-left font-mono text-[11px] uppercase tracking-widest ${
                activeSide === 'away'
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 text-white/75'
              }`}
            >
              [S] {match.awayName}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1" role="group" aria-label="Tagging mode">
            {(
              [
                { id: 'pad', label: 'Pad' },
                { id: 'arrow', label: 'Arrow' },
                { id: 'player', label: 'Pitch' },
              ] as { id: TagConsoleMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={tagConsoleMode === m.id}
                onClick={() => setTagConsoleMode(m.id)}
                className={`whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-[10px] uppercase tracking-widest ${
                  tagConsoleMode === m.id
                    ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                    : 'border border-white/20 text-white/75'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="space-y-2 rounded-sm border border-white/15 bg-[#101a14] p-2.5">
            <div className="text-[11px] leading-snug">
              <span className="font-mono uppercase tracking-widest text-white/55">Armed: </span>
              <strong className="font-mono text-[#83c68e]">
                {selectedPlayer
                  ? `#${selectedPlayer.shirtNumber ?? '-'} ${selectedPlayer.name}`
                  : 'Unassigned (Pass-2)'}
              </strong>
            </div>

            <button
              type="button"
              aria-pressed={selectedPlayerSlot === ''}
              onClick={() => setSelectedPlayerSlot('')}
              className={`w-full whitespace-nowrap rounded-sm px-2 py-1.5 font-mono text-[11px] uppercase ${
                selectedPlayerSlot === ''
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 bg-[#0a0f0c] text-white/80'
              }`}
            >
              Unassigned (Team Only)
            </button>

            <div
              className="grid grid-cols-2 gap-1 sm:grid-cols-3 xl:grid-cols-2"
              role="group"
              aria-label="Quick player selection"
            >
              {quickRosterStarters.map((p) => {
                const shortName = p.name.split(' ')[0]
                const isSelected = selectedPlayerSlot === p.slotId
                return (
                  <button
                    key={p.slotId}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedPlayerSlot(p.slotId)}
                    className={`truncate whitespace-nowrap rounded-sm px-2 py-1.5 text-left font-mono text-[11px] ${
                      isSelected
                        ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                        : 'border border-white/20 bg-[#0a0f0c] text-white/85'
                    }`}
                  >
                    #{p.shirtNumber ?? '?'} {shortName}
                  </button>
                )
              })}
            </div>

            <div className="space-y-1.5 pt-1">
              <select
                aria-label="Full squad player list"
                value={selectedPlayerSlot}
                onChange={(e) => setSelectedPlayerSlot(e.target.value)}
                className="w-full rounded-sm border border-white/20 bg-[#0a0f0c] px-2 py-1.5 text-xs text-white"
              >
                <option value="">Nobody named (Pass-2)</option>
                {activeRoster.map((p) => (
                  <option key={p.slotId} value={p.slotId}>
                    #{p.shirtNumber ?? '-'} {p.name} ({p.isStarter ? 'Starter' : 'Sub'})
                  </option>
                ))}
              </select>
              <input
                aria-label="Outcome override"
                value={selectedOutcome}
                onChange={(e) => setSelectedOutcome(e.target.value)}
                placeholder="Outcome override (optional)"
                className="w-full rounded-sm border border-white/20 bg-[#0a0f0c] px-2.5 py-1.5 text-xs text-white placeholder:text-white/40"
              />
            </div>
          </div>
        </aside>

        {/* RIGHT RAIL ON XL: METRIC PAD DIRECTLY BESIDE VIDEO EDGE + NEXT LOGICAL ACTION + AI CV */}
        <section className="min-w-0 space-y-2.5 xl:sticky xl:top-3 xl:order-3">
          <div className="rounded-sm border border-white/15 bg-[#0a0f0c] px-3 py-2">
            <p className="font-mono text-[10px] uppercase leading-snug tracking-widest text-white/60">
              Keys 1&ndash;6: {quickHotkeys.map((d, i) => `[${i + 1}] ${d.label}`).join(' · ')}
            </p>
          </div>

          <PitchMetricPad
            dataTourId="metric-pad"
            compact
            showShortcuts
            eventsList={eventsList}
            sportKind={match.sportKind}
            targetLabel={`${activeSide === 'home' ? match.homeName : match.awayName} · ${selectedPlayer ? `#${selectedPlayer.shirtNumber ?? '-'} ${selectedPlayer.name}` : 'Unassigned'}`}
            registeredActionKey={registeredTagKey}
            onHoldOpen={onboarding.resetQuickTapStreak}
            onLogMetric={(def, overrideOutcome, overrideSubType) => {
              if (!overrideOutcome && !overrideSubType) {
                onboarding.recordQuickTap()
              } else {
                onboarding.resetQuickTapStreak()
              }
              recordTaggedEvent(def, 1, overrideOutcome, overrideSubType)
            }}
            onUndoLast={latestRecordedEvent ? () => revokeEvent(latestRecordedEvent) : undefined}
            lastEventLabel={latestRecordedEvent ? `${latestRecordedEvent.eventType} (${latestRecordedEvent.minute}')` : null}
          />

          {filmFlowPrompt && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#83c68e]/40 bg-[#83c68e]/10 px-3 py-2">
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
                    className="whitespace-nowrap rounded-sm bg-[#83c68e] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#101a14]"
                  >
                    {act.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setFilmFlowPrompt(null)}
                className="btn-pip font-mono text-[10px] uppercase text-white/75"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* AI CV SUGGESTION INBOX */}
          {aiSuggestions.length > 0 && (
            <div className="space-y-2 rounded-sm border border-white/15 bg-[#0a0f0c] p-3">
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
                      className="btn-pip text-left font-mono text-white/90 hover:text-[#83c68e]"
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
                        className="rounded-sm border border-red-400/40 px-2 py-0.5 font-mono text-[10px]"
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

      {/* COLLAPSIBLE SOFT QA REVIEW FLAGS (PASS-2 NON-BLOCKING) */}
      {qaWarnings.length > 0 && (
        <section
          data-testid="qa-flags-panel"
          className="rounded-sm border border-amber-400/40 bg-amber-500/10 px-4 py-2.5"
        >
          <button
            type="button"
            aria-expanded={qaOpen}
            onClick={() => setQaOpen((o) => !o)}
            className="flex w-full items-center justify-between gap-2 text-left font-mono text-xs uppercase tracking-widest text-amber-200"
          >
            <span>QA Flags ({qaWarnings.length}) · Non-Blocking Pass-2 Review</span>
            <span className="text-[11px] text-amber-300/85">{qaOpen ? 'Hide' : 'Review'}</span>
          </button>
          {qaOpen && (
            <ul className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto border-t border-amber-400/25 pt-2.5 text-xs">
              {qaWarnings.map((w, idx) => {
                const target = w.eventUuid ? activeFeed.find((e) => e.eventUuid === w.eventUuid) : null
                return (
                  <li
                    key={`${w.code}-${w.eventUuid || idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-amber-400/20 bg-[#0a0f0c]/70 px-2.5 py-1.5 text-amber-100"
                  >
                    <span>
                      <strong className="mr-1.5 font-mono text-[10px] uppercase tracking-wider text-amber-300">
                        {w.code}
                      </strong>
                      {w.message}
                    </span>
                    {target && (
                      <button
                        type="button"
                        onClick={() => seekToMs(effectiveStartMs(target))}
                        className="btn-pip font-mono text-[10px] uppercase tracking-wider text-[#83c68e] hover:underline"
                      >
                        Jump {target.period || '1H'} {target.minute}&apos;
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}

      {/* PANE 3: EVERY ACTION LOG + PASS-2 NAMING + PLAYLIST SEEKER */}
      <section className="space-y-3 rounded-sm border border-white/15 bg-[#0a0f0c] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="headline text-2xl text-white">Every Action ({filteredPlays.length})</h2>
            <button
              type="button"
              aria-pressed={filterUnassigned}
              onClick={() => setFilterUnassigned((v) => !v)}
              className={`whitespace-nowrap rounded-sm px-2.5 py-1.5 font-mono text-[11px] uppercase tracking-widest ${
                filterUnassigned
                  ? 'bg-[#83c68e] font-semibold text-[#101a14]'
                  : 'border border-white/20 text-white/80'
              }`}
            >
              Only Nobody Named ({unassignedCount})
            </button>
            <select
              aria-label="Filter by team"
              value={filterTeam}
              onChange={(e) => setFilterTeam(e.target.value as 'all' | 'home' | 'away')}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 font-mono text-xs text-white"
            >
              <option value="all">Both Teams</option>
              <option value="home">{match.homeName}</option>
              <option value="away">{match.awayName}</option>
            </select>
            <select
              aria-label="Filter by action"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="rounded-sm border border-white/20 bg-[#101a14] px-2.5 py-1.5 font-mono text-xs text-white"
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
              else if (videoRef.current && videoSrc) videoRef.current.play().catch(() => {})
              setPlaying(true)
            }}
            className="whitespace-nowrap rounded-sm bg-[#83c68e] px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-widest text-[#101a14] disabled:opacity-40"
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
                <th className="p-2 text-right">Undo</th>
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
                          else if (videoRef.current && videoSrc) videoRef.current.play().catch(() => {})
                        }}
                        className="btn-pip font-mono font-bold text-[#83c68e] hover:underline"
                      >
                        {ev.period || '1H'} {ev.minute}&apos;{String(ev.second ?? 0).padStart(2, '0')}
                      </button>
                    </td>
                    <td className="p-2 font-mono uppercase text-white/75">
                      {ev.teamSide === 'home' ? match.homeName : match.awayName}
                    </td>
                    <td className="p-2">
                      <select
                        aria-label={`Assign player for ${ev.eventType} at ${ev.minute}'`}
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
                        aria-label={`Coach note for ${ev.eventType} at ${ev.minute}'`}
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
                    <td className="p-2 text-right">
                      <button
                        type="button"
                        onClick={() => revokeEvent(ev)}
                        aria-label={`Undo ${ev.eventType} at ${ev.minute}'`}
                        className="whitespace-nowrap rounded-sm border border-red-400/40 px-2 py-1 font-mono text-[10px] uppercase"
                      >
                        Undo
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <CoachmarkOverlay
        active={onboarding.activeTour}
        steps={onboarding.steps}
        stepIdx={onboarding.stepIdx}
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
