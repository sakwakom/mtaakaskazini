/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'

export class ImporterTimeoutError extends Error {
  constructor(message = 'Operation timed out') {
    super(message)
    this.name = 'ImporterTimeoutError'
  }
}

export class RateLimitError extends Error {
  retryAfterSeconds: number
  constructor(retryAfterSeconds: number) {
    super(`Too many import requests. Retry in ${retryAfterSeconds}s.`)
    this.name = 'RateLimitError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}

// 1. Sliding-window rate limiter (in-memory per process; swap with Redis if multi-instance)
const rateBuckets = new Map<string, number[]>()

export function enforceRateLimit(key: string, maxRequests: number, windowMs: number): void {
  const now = Date.now()
  const cutoff = now - windowMs
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff)
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    throw new RateLimitError(retryAfterSeconds)
  }
  timestamps.push(now)
  rateBuckets.set(key, timestamps)
}

// 2. Bounded LRU + TTL cache with explicit invalidation
type CacheEntry<T> = { value: T; expiresAt: number }

class BoundedTTLCache {
  private store = new Map<string, CacheEntry<any>>()
  constructor(private maxEntries = 500) {}

  get<T>(key: string): T | null {
    const hit = this.store.get(key)
    if (!hit) return null
    if (Date.now() > hit.expiresAt) {
      this.store.delete(key)
      return null
    }
    // Refresh LRU order
    this.store.delete(key)
    this.store.set(key, hit)
    return hit.value as T
  }

  set<T>(key: string, value: T, ttlMs = 60_000): void {
    if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value
      if (oldestKey) this.store.delete(oldestKey)
    }
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs })
  }

  invalidatePrefix(prefix: string): void {
    for (const k of this.store.keys()) {
      if (k.startsWith(prefix)) this.store.delete(k)
    }
  }

  clear(): void {
    this.store.clear()
  }
}

export const importerCache = new BoundedTTLCache(600)

export function invalidateTeamImporterCache(teamId: string | number | null | undefined): void {
  if (teamId == null) return
  importerCache.invalidatePrefix(`squad:${String(teamId)}`)
  importerCache.invalidatePrefix(`history:${String(teamId)}`)
}

export function invalidateStadiumImporterCache(): void {
  importerCache.invalidatePrefix('stadiums:')
}

// 3. Timeout guard
export async function withTimeout<T>(
  promiseOrFn: Promise<T> | (() => Promise<T>),
  timeoutMs = 8_000,
  label = 'Database operation',
): Promise<T> {
  const promise = typeof promiseOrFn === 'function' ? promiseOrFn() : promiseOrFn
  let timer: NodeJS.Timeout | undefined
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ImporterTimeoutError(`${label} exceeded ${timeoutMs}ms timeout`))
    }, timeoutMs)
  })
  try {
    return await Promise.race([promise, timeoutPromise])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

// 4. Retries with exponential backoff + jitter (only for transient errors)
const TRANSIENT_CODES = new Set([
  '40001', // PostgreSQL serialization_failure
  '40P01', // PostgreSQL deadlock_detected
  '57P01', // admin_shutdown
  '57P03', // cannot_connect_now
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
])

export function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  if (err instanceof ImporterTimeoutError) return true
  const e = err as any
  const code = String(e.code ?? e.cause?.code ?? '')
  if (TRANSIENT_CODES.has(code)) return true
  const msg = String(e.message ?? '').toLowerCase()
  return (
    msg.includes('timeout') ||
    msg.includes('connection reset') ||
    msg.includes('deadlock') ||
    msg.includes('could not serialize')
  )
}

export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: { retries?: number; baseMs?: number; timeoutMs?: number; label?: string } = {},
): Promise<T> {
  const retries = opts.retries ?? 3
  const baseMs = opts.baseMs ?? 120
  const timeoutMs = opts.timeoutMs ?? 8_000
  let lastErr: unknown

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await withTimeout(() => fn(attempt), timeoutMs, opts.label)
    } catch (err) {
      lastErr = err
      if (attempt >= retries || !isTransientError(err)) throw err
      const jitter = Math.floor(Math.random() * 50)
      const delay = baseMs * Math.pow(2, attempt - 1) + jitter
      await new Promise((r) => setTimeout(r, delay))
    }
  }
  throw lastErr
}

// 5. Canonical SHA-256 hashing & Idempotency keys
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(',')}]`
  const keys = Object.keys(value as Record<string, unknown>).sort()
  const pairs = keys.map(
    (k) => `${JSON.stringify(k)}:${canonicalStringify((value as Record<string, unknown>)[k])}`,
  )
  return `{${pairs.join(',')}}`
}

export function sha256Hex(input: unknown): string {
  const text = typeof input === 'string' ? input : canonicalStringify(input)
  return crypto.createHash('sha256').update(text).digest('hex')
}

export function buildIdempotencyKey(params: {
  matchId: string | number
  side: string
  payloadHash: string
}): string {
  return sha256Hex(`${String(params.matchId)}:${params.side}:${params.payloadHash}`)
}
