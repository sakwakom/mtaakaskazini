'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/lib/dataEngine/apiClient'
import type { LedgerRow } from '@/lib/dataEngine/compiler'
import { TIMING } from '@/lib/dataEngine/pitchGeometry'
import {
  flushOfflineQueue,
  getQueuedEvents,
  loadMatchSnapshot,
  requestDurableStorage,
  saveMatchSnapshot,
  type QueuedEventPayload,
} from '@/lib/dataEngine/offlineQueue'

const TRANSIENT_STATUS_RE = /\b(429|502|503|504|500)\b|failed to fetch|network|timed?\s*out/i

export function useOfflineMatchSync<T extends LedgerRow = LedgerRow>(
  matchId: string,
  initialLedger: T[],
  opts?: { pollLive?: boolean },
) {
  const [serverLedger, setServerLedger] = useState<T[]>(initialLedger)
  const [queued, setQueued] = useState<QueuedEventPayload[]>([])
  const [online, setOnline] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [syncError, setSyncError] = useState('')

  const mountedRef = useRef(true)
  const reqSeqRef = useRef(0)
  const pollAbortRef = useRef<AbortController | null>(null)
  const lastDigestRef = useRef('')
  const retryAttemptsRef = useRef(0)
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const syncNowRef = useRef<(() => Promise<void>) | null>(null)

  useEffect(() => {
    setServerLedger(initialLedger)
  }, [initialLedger])

  const applyServerLedger = useCallback((nextDocs: T[]) => {
    const digest = `${nextDocs.length}:${nextDocs[0]?.eventUuid ?? ''}:${nextDocs[nextDocs.length - 1]?.eventUuid ?? ''}`
    if (digest === lastDigestRef.current) return
    lastDigestRef.current = digest
    setServerLedger(nextDocs)
  }, [])

  const refreshQueue = useCallback(async () => {
    try {
      const q = await getQueuedEvents(matchId)
      if (mountedRef.current) setQueued(q)
    } catch {
      // ignore IndexedDB unavailable
    }
  }, [matchId])

  const fetchStateSafe = useCallback(async () => {
    pollAbortRef.current?.abort()
    const ctrl = new AbortController()
    pollAbortRef.current = ctrl
    const mySeq = ++reqSeqRef.current

    const res = await apiFetch<{ ledger?: T[] }>(`/api/data-engine/matches/${matchId}/state`, {
      signal: ctrl.signal,
    })
    if (!mountedRef.current || res.aborted || mySeq !== reqSeqRef.current) return
    if (!res.ok) {
      const msg = res.error || 'Could not refresh match state.'
      const isTransient =
        (res.status !== undefined && [429, 500, 502, 503, 504].includes(res.status)) ||
        TRANSIENT_STATUS_RE.test(msg)
      if (isTransient) {
        retryAttemptsRef.current = Math.min(retryAttemptsRef.current + 1, 6)
        setRetrying(true)
        setSyncError('')
        return
      }
      setRetrying(false)
      setSyncError(msg)
      return
    }
    retryAttemptsRef.current = 0
    setRetrying(false)
    setSyncError('')
    const docs = Array.isArray(res.data?.ledger) ? res.data!.ledger! : []
    applyServerLedger(docs)
    await saveMatchSnapshot(matchId, res.data).catch(() => {})
  }, [matchId, applyServerLedger])

  const syncNow = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current)
      retryTimerRef.current = null
    }
    setSyncing(true)
    try {
      const res = await flushOfflineQueue(matchId)
      await refreshQueue()
      if (res.response || res.synced > 0) {
        retryAttemptsRef.current = 0
        setRetrying(false)
        await fetchStateSafe()
      } else if (res.remaining > 0) {
        // Transient failure left events safely buffered in IndexedDB — back off quietly.
        const attempt = Math.min(retryAttemptsRef.current + 1, 6)
        retryAttemptsRef.current = attempt
        if (mountedRef.current) {
          setRetrying(true)
          setSyncError('')
          const delayMs = Math.min(30_000, 2_000 * Math.pow(2, attempt - 1))
          retryTimerRef.current = setTimeout(() => {
            if (mountedRef.current && navigator.onLine) {
              void syncNowRef.current?.()
            }
          }, delayMs)
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Sync failed; queued safely offline.'
      if (mountedRef.current) {
        if (TRANSIENT_STATUS_RE.test(msg)) {
          setRetrying(true)
          setSyncError('')
        } else {
          setSyncError(msg)
        }
      }
    } finally {
      if (mountedRef.current) setSyncing(false)
    }
  }, [matchId, refreshQueue, fetchStateSafe])

  useEffect(() => {
    syncNowRef.current = syncNow
  }, [syncNow])

  useEffect(() => {
    mountedRef.current = true
    requestDurableStorage()
    const isNowOnline = typeof navigator !== 'undefined' ? navigator.onLine : true
    setOnline(isNowOnline)
    if (!isNowOnline) {
      loadMatchSnapshot(matchId)
        .then((snap: any) => {
          if (mountedRef.current && snap?.ledger) applyServerLedger(snap.ledger)
        })
        .catch(() => {})
    }
    refreshQueue()

    const onOnline = () => {
      setOnline(true)
      retryAttemptsRef.current = 0
      syncNow()
    }
    const onOffline = () => {
      setOnline(false)
      setRetrying(false)
    }
    const onVis = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) syncNow()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVis)
    const flushTimer = setInterval(() => {
      if (navigator.onLine) syncNow()
    }, TIMING.FLUSH_MS)

    return () => {
      mountedRef.current = false
      pollAbortRef.current?.abort()
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVis)
      clearInterval(flushTimer)
    }
  }, [matchId, refreshQueue, syncNow, applyServerLedger])

  useEffect(() => {
    if (!online || !opts?.pollLive) return
    const t = setInterval(() => {
      fetchStateSafe()
    }, TIMING.POLL_MS)
    return () => {
      clearInterval(t)
      pollAbortRef.current?.abort()
    }
  }, [online, opts?.pollLive, fetchStateSafe])

  return {
    serverLedger,
    setServerLedger,
    queued,
    online,
    syncing,
    retrying,
    syncError,
    setSyncError,
    refreshQueue,
    syncNow,
  }
}
