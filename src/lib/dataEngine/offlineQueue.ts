'use client'

export interface QueuedEventPayload {
  eventUuid: string
  teamSide: 'home' | 'away'
  playerSlot?: string
  squadPlayerId?: number | string
  playerName?: string
  eventType: string
  outcome?: string
  subType?: string
  secondaryPlayerSlot?: string
  secondaryPlayerName?: string
  minute: number
  second?: number
  period?: '1H' | '2H' | 'ET1' | 'ET2'
  pitchX?: number
  pitchY?: number
  endX?: number
  endY?: number
  videoStartMs?: number
  videoEndMs?: number
  bbox?: unknown
  confidence?: number
  source?: 'manual' | 'ai_cv' | 'import'
  verificationStatus?: 'verified' | 'suggested' | 'rejected'
  supersedesEventUuid?: string
  note?: string
  linkedEventUuid?: string
  revokesEventUuid?: string
  recordedAt: string
}

export interface DeadLetterQueuedEvent extends QueuedEventPayload {
  agentMatchId: string
  deadLetteredAt: string
  reason: string
  status?: number
}

const DB_NAME = 'kaskazini_collect_v1'
const DB_VERSION = 2
const STORE_QUEUE = 'pending_events'
const STORE_SNAPSHOTS = 'match_snapshots'
const STORE_DEAD_LETTER = 'dead_letter_events'
const CHUNK_SIZE = 50
const PERMANENT_CLIENT_STATUSES = new Set([400, 404, 422])

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_QUEUE)) {
        const s = db.createObjectStore(STORE_QUEUE, { keyPath: 'eventUuid' })
        s.createIndex('byMatch', 'agentMatchId', { unique: false })
      }
      if (!db.objectStoreNames.contains(STORE_SNAPSHOTS)) {
        db.createObjectStore(STORE_SNAPSHOTS, { keyPath: 'agentMatchId' })
      }
      if (!db.objectStoreNames.contains(STORE_DEAD_LETTER)) {
        const dl = db.createObjectStore(STORE_DEAD_LETTER, { keyPath: 'eventUuid' })
        dl.createIndex('byMatch', 'agentMatchId', { unique: false })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export async function requestDurableStorage(): Promise<void> {
  try {
    await navigator.storage?.persist?.()
  } catch {
    // ignore
  }
}

export async function enqueueOfflineEvent(agentMatchId: string, event: QueuedEventPayload): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite')
    tx.objectStore(STORE_QUEUE).put({ ...event, agentMatchId })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function getQueuedEvents(agentMatchId: string): Promise<QueuedEventPayload[]> {
  const db = await openDb()
  const rows = await new Promise<any[]>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readonly')
    const req = tx.objectStore(STORE_QUEUE).index('byMatch').getAll(agentMatchId)
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
  db.close()
  return rows.sort((a, b) => a.eventUuid.localeCompare(b.eventUuid))
}

export async function removeQueuedEvents(uuids: string[]): Promise<void> {
  if (!uuids.length) return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_QUEUE, 'readwrite')
    const store = tx.objectStore(STORE_QUEUE)
    for (const id of uuids) store.delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

async function moveChunkToDeadLetter(
  agentMatchId: string,
  events: QueuedEventPayload[],
  reason: string,
  status?: number,
): Promise<void> {
  if (!events.length) return
  const db = await openDb()
  const now = new Date().toISOString()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_DEAD_LETTER, STORE_QUEUE], 'readwrite')
    const dlStore = tx.objectStore(STORE_DEAD_LETTER)
    const qStore = tx.objectStore(STORE_QUEUE)
    for (const ev of events) {
      dlStore.put({
        ...ev,
        agentMatchId,
        deadLetteredAt: now,
        reason,
        status,
      } satisfies DeadLetterQueuedEvent)
      qStore.delete(ev.eventUuid)
    }
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function getDeadLetterEvents(agentMatchId: string): Promise<DeadLetterQueuedEvent[]> {
  const db = await openDb()
  const rows = await new Promise<DeadLetterQueuedEvent[]>((resolve, reject) => {
    const tx = db.transaction(STORE_DEAD_LETTER, 'readonly')
    const req = tx.objectStore(STORE_DEAD_LETTER).index('byMatch').getAll(agentMatchId)
    req.onsuccess = () => resolve((req.result as DeadLetterQueuedEvent[]) || [])
    req.onerror = () => reject(req.error)
  })
  db.close()
  return rows
}

export async function clearDeadLetterEvents(agentMatchId: string): Promise<void> {
  const existing = await getDeadLetterEvents(agentMatchId)
  if (!existing.length) return
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_DEAD_LETTER, 'readwrite')
    const store = tx.objectStore(STORE_DEAD_LETTER)
    for (const ev of existing) store.delete(ev.eventUuid)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function saveMatchSnapshot(agentMatchId: string, data: unknown): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_SNAPSHOTS, 'readwrite')
    tx.objectStore(STORE_SNAPSHOTS).put({ agentMatchId, data, savedAt: Date.now() })
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function loadMatchSnapshot<T = any>(agentMatchId: string): Promise<T | null> {
  const db = await openDb()
  const res = await new Promise<any>((resolve, reject) => {
    const tx = db.transaction(STORE_SNAPSHOTS, 'readonly')
    const req = tx.objectStore(STORE_SNAPSHOTS).get(agentMatchId)
    req.onsuccess = () => resolve(req.result?.data ?? null)
    req.onerror = () => reject(req.error)
  })
  db.close()
  return res
}

async function postChunkWithBackoff(
  agentMatchId: string,
  events: QueuedEventPayload[],
  maxAttempts = 3,
): Promise<{ ok: boolean; status?: number; error?: string; data?: any }> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch('/api/data-engine/events/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ agentMatchId, events }),
      })
      if (res.ok) {
        return { ok: true, data: await res.json() }
      }
      if (![429, 502, 503, 504].includes(res.status) || attempt >= maxAttempts) {
        const errBody = await res.json().catch(() => null)
        return { ok: false, status: res.status, error: errBody?.error || `Sync failed (${res.status})` }
      }
    } catch (err: any) {
      if (attempt >= maxAttempts) return { ok: false, error: err?.message || 'Network error' }
    }
    const cap = Math.min(4_000, 250 * Math.pow(2, attempt - 1))
    const delay = Math.floor(Math.random() * cap)
    await new Promise((r) => setTimeout(r, delay))
  }
  return { ok: false }
}

export async function flushOfflineQueue(
  agentMatchId: string,
): Promise<{ synced: number; remaining: number; deadLettered: number; response?: any }> {
  const queued = await getQueuedEvents(agentMatchId)
  if (!queued.length) return { synced: 0, remaining: 0, deadLettered: 0 }

  let totalSynced = 0
  let totalDeadLettered = 0
  let lastData: any

  for (let i = 0; i < queued.length; i += CHUNK_SIZE) {
    const chunk = queued.slice(i, i + CHUNK_SIZE)
    const { ok, status, error, data } = await postChunkWithBackoff(agentMatchId, chunk)
    if (!ok || !data) {
      if (status !== undefined && PERMANENT_CLIENT_STATUSES.has(status)) {
        await moveChunkToDeadLetter(agentMatchId, chunk, error || `HTTP ${status}`, status)
        totalDeadLettered += chunk.length
        continue
      }
      break
    }
    const chunkUuids = new Set(chunk.map((c) => c.eventUuid))
    lastData = data
    const done = [
      ...(Array.isArray(data.accepted) ? data.accepted : []),
      ...(Array.isArray(data.duplicates) ? data.duplicates : []),
      ...(Array.isArray(data.rejected) ? data.rejected.map((r: any) => r.eventUuid).filter(Boolean) : []),
    ].filter((u) => chunkUuids.has(u))
    await removeQueuedEvents(done)
    totalSynced += done.length
  }

  const left = await getQueuedEvents(agentMatchId)
  return {
    synced: totalSynced,
    remaining: left.length,
    deadLettered: totalDeadLettered,
    response: lastData,
  }
}
