/* eslint-disable @typescript-eslint/no-explicit-any */
import { logDataEngine } from './logger'

export function debounce<T extends (...args: any[]) => void>(
  fn: T,
  delayMs = 300,
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null
  const wrapped = (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      fn(...args)
    }, delayMs)
  }
  wrapped.cancel = () => {
    if (timer) {
      clearTimeout(timer)
      timer = null
    }
  }
  return wrapped
}

export class DataEngineRateLimitError extends Error {
  retryAfterSeconds: number
  constructor(retryAfterSeconds: number) {
    super(`Rate limit exceeded. Retry in ${retryAfterSeconds}s.`)
    this.name = 'DataEngineRateLimitError'
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export class DataEngineTimeoutError extends Error {
  constructor(message = 'Operation timed out') {
    super(message)
    this.name = 'DataEngineTimeoutError'
  }
}

export class CircuitOpenError extends Error {
  constructor(name: string) {
    super(`Circuit breaker "${name}" is OPEN; falling back gracefully.`)
    this.name = 'CircuitOpenError'
  }
}

// Sliding-window Rate Limiter
const rateWindows = new Map<string, number[]>()

export function enforceDataEngineRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  now = Date.now(),
): void {
  const cutoff = now - windowMs
  if (rateWindows.size > 2000) {
    for (const [k, list] of rateWindows.entries()) {
      if (!list.some((t) => t > cutoff)) rateWindows.delete(k)
    }
  }
  const hits = (rateWindows.get(key) ?? []).filter((t) => t > cutoff)
  if (hits.length >= maxRequests) {
    const oldest = hits[0] ?? now
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    throw new DataEngineRateLimitError(retryAfterSeconds)
  }
  hits.push(now)
  rateWindows.set(key, hits)
}

export function resetDataEngineRateLimits(): void {
  rateWindows.clear()
}

// Bounded LRU + TTL Cache
interface CacheSlot<T> {
  value: T
  expiresAt: number
}

export class BoundedTTLCache {
  private store = new Map<string, CacheSlot<any>>()
  constructor(private maxEntries = 500) {}

  get<T>(key: string): T | null {
    const slot = this.store.get(key)
    if (!slot) return null
    if (Date.now() > slot.expiresAt) {
      this.store.delete(key)
      return null
    }
    this.store.delete(key)
    this.store.set(key, slot)
    return slot.value as T
  }

  set<T>(key: string, value: T, ttlMs = 30_000): void {
    if (this.store.has(key)) this.store.delete(key)
    if (this.store.size >= this.maxEntries) {
      const oldest = this.store.keys().next().value
      if (oldest) this.store.delete(oldest)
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

export const dataEngineCache = new BoundedTTLCache(600)

// Timeout Guard
export async function withTimeout<T>(
  fn: () => Promise<T>,
  timeoutMs = 5_000,
  label = 'Data Engine operation',
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let settled = false
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      if (settled) return

      console.warn('[dataEngine.withTimeout] operation timed out and was abandoned', {
        label,
        timeoutMs,
        at: new Date().toISOString(),
      })
      reject(new DataEngineTimeoutError(`${label} timed out after ${timeoutMs}ms`))
    }, timeoutMs)
  })
  try {
    return await Promise.race([
      fn().then(
        (v) => {
          settled = true
          return v
        },
        (e) => {
          settled = true
          throw e
        },
      ),
      timeoutPromise,
    ])
  } finally {
    if (timer) clearTimeout(timer)
  }
}

// Exponential Backoff with Full Jitter
const TRANSIENT_DB_CODES = new Set([
  '40001',
  '40P01',
  '57P01',
  '57P03',
  'ECONNRESET',
  'ETIMEDOUT',
  'EPIPE',
])

export function isTransientFailure(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  if (err instanceof DataEngineTimeoutError) return true
  const e = err as any
  const code = String(e.code ?? e.cause?.code ?? '')
  if (TRANSIENT_DB_CODES.has(code)) return true
  const status = Number(e.status ?? 0)
  if (status === 429 || status === 502 || status === 503 || status === 504) return true
  const msg = String(e.message ?? '').toLowerCase()
  return (
    msg.includes('timeout') ||
    msg.includes('deadlock') ||
    msg.includes('econnreset') ||
    msg.includes('could not serialize')
  )
}

export async function withExponentialBackoff<T>(
  fn: (attempt: number) => Promise<T>,
  opts: {
    retries?: number
    baseMs?: number
    maxMs?: number
    timeoutMs?: number
    label?: string
    shouldRetry?: (err: unknown) => boolean
  } = {},
): Promise<T> {
  const retries = Math.max(1, opts.retries ?? 3)
  const baseMs = opts.baseMs ?? 120
  const maxMs = opts.maxMs ?? 4_000
  const timeoutMs = opts.timeoutMs ?? 5_000
  const shouldRetry = opts.shouldRetry ?? isTransientFailure
  let lastErr: unknown

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await withTimeout(() => fn(attempt), timeoutMs, opts.label)
    } catch (err) {
      lastErr = err
      if (attempt >= retries || !shouldRetry(err)) throw err
      const cap = Math.min(maxMs, baseMs * Math.pow(2, attempt - 1))
      const delay = Math.floor(Math.random() * cap)
      await new Promise((r) => setTimeout(r, delay))
    }
  }
  throw lastErr
}

// Circuit Breaker (protects Python CV sidecar & external stream oEmbed calls)
export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN'

export class CircuitBreaker {
  private state: CircuitState = 'CLOSED'
  private failures = 0
  private openedAt = 0

  constructor(
    public readonly name: string,
    private readonly opts: { failureThreshold?: number; cooldownMs?: number } = {},
  ) {}

  getState(now = Date.now()): CircuitState {
    const cooldownMs = this.opts.cooldownMs ?? 30_000
    if (this.state === 'OPEN' && now - this.openedAt >= cooldownMs) {
      this.state = 'HALF_OPEN'
    }
    return this.state
  }

  async exec<T>(fn: () => Promise<T>, now = Date.now()): Promise<T> {
    const current = this.getState(now)
    if (current === 'OPEN') {
      throw new CircuitOpenError(this.name)
    }
    try {
      const res = await fn()
      this.failures = 0
      this.state = 'CLOSED'
      return res
    } catch (err) {
      this.failures++
      const threshold = this.opts.failureThreshold ?? 5
      if (this.state === 'HALF_OPEN' || this.failures >= threshold) {
        this.state = 'OPEN'
        this.openedAt = Date.now()
      }
      throw err
    }
  }
}

// Event-Driven Pub/Sub Bus (drives live "With the crew" updates + cache invalidation)
export interface DataEngineDomainEvent {
  topic: 'match.events.committed' | 'match.state.changed' | 'cv.job.updated' | 'match.promoted'
  matchId: string
  payload: Record<string, unknown>
  emittedAt: string
}

type Subscriber = (ev: DataEngineDomainEvent) => void
const subscribers = new Map<string, Set<Subscriber>>()

export function subscribeDataEngineEvents(topic: string, fn: Subscriber): () => void {
  const set = subscribers.get(topic) ?? new Set<Subscriber>()
  set.add(fn)
  subscribers.set(topic, set)
  return () => {
    set.delete(fn)
  }
}

export function publishDataEngineEvent(ev: DataEngineDomainEvent): void {
  if (ev.topic === 'match.events.committed' || ev.topic === 'match.promoted') {
    dataEngineCache.invalidatePrefix(`report:${ev.matchId}`)
  }
  const deliver = (set?: Set<Subscriber>) => {
    if (!set) return
    for (const fn of set) {
      try {
        fn(ev)
      } catch (err) {
        logDataEngine('error', 'pubsub.subscriber_failed', {
          topic: ev.topic,
          matchId: ev.matchId,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    }
  }
  deliver(subscribers.get(ev.topic))
  deliver(subscribers.get('*'))
}
