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
  linkedEventUuid?: string
  revokesEventUuid?: string
  recordedAt: string
}

const DB_NAME = 'kaskazini_collect_v1'
const DB_VERSION = 1
const STORE_QUEUE = 'pending_events'
const STORE_SNAPSHOTS = 'match_snapshots'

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

export async function flushOfflineQueue(agentMatchId: string): Promise<{ synced: number; remaining: number; response?: any }> {
  const queued = await getQueuedEvents(agentMatchId)
  if (!queued.length) return { synced: 0, remaining: 0 }
  const res = await fetch('/api/data-engine/events/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ agentMatchId, events: queued }),
  })
  if (!res.ok) return { synced: 0, remaining: queued.length }
  const data = await res.json()
  const done = [
    ...(Array.isArray(data.accepted) ? data.accepted : []),
    ...(Array.isArray(data.duplicates) ? data.duplicates : []),
    ...(Array.isArray(data.rejected) ? data.rejected.map((r: any) => r.eventUuid).filter(Boolean) : []),
  ]
  await removeQueuedEvents(done)
  const left = await getQueuedEvents(agentMatchId)
  return { synced: done.length, remaining: left.length, response: data }
}