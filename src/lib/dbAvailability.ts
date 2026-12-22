import fs from 'node:fs'
import net from 'node:net'

const CACHE_TTL_MS = 3_000

const globalCache = globalThis as typeof globalThis & {
  __kaskaziniDbAvail?: { url: string; ok: boolean; expiresAt: number }
}

/**
 * Fast TCP/Unix-socket check for DATABASE_URL before loading Payload's native
 * handlers, which otherwise call process.exit(1) inside @payloadcms/db-postgres
 * when PostgreSQL is missing or unreachable.
 */
export async function isDatabaseReachable(dbUrl: string): Promise<boolean> {
  const trimmed = dbUrl.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    const socketDir = parsed.searchParams.get('host')
    if (socketDir && socketDir.startsWith('/')) {
      const port = parsed.port || '5432'
      const socketPath = `${socketDir.replace(/\/$/, '')}/.s.PGSQL.${port}`
      if (!fs.existsSync(socketPath) && !fs.existsSync(socketDir)) return false
      return await new Promise<boolean>((resolve) => {
        const sock = net.createConnection({
          path: fs.existsSync(socketPath) ? socketPath : socketDir,
        })
        const timer = setTimeout(() => {
          sock.destroy()
          resolve(false)
        }, 1500)
        sock.once('connect', () => {
          clearTimeout(timer)
          sock.destroy()
          resolve(true)
        })
        sock.once('error', () => {
          clearTimeout(timer)
          sock.destroy()
          resolve(false)
        })
      })
    }

    const host = parsed.hostname || '127.0.0.1'
    const port = Number(parsed.port) || 5432
    return await new Promise<boolean>((resolve) => {
      const sock = net.createConnection({ host, port })
      const timer = setTimeout(() => {
        sock.destroy()
        resolve(false)
      }, 1500)
      sock.once('connect', () => {
        clearTimeout(timer)
        sock.destroy()
        resolve(true)
      })
      sock.once('error', () => {
        clearTimeout(timer)
        sock.destroy()
        resolve(false)
      })
    })
  } catch {
    return false
  }
}

export async function isPayloadDbAvailable(): Promise<boolean> {
  const dbUrl = (process.env.DATABASE_URL || '').trim()
  if (!dbUrl) return false

  const now = Date.now()
  const cached = globalCache.__kaskaziniDbAvail
  if (cached && cached.url === dbUrl && cached.expiresAt > now) {
    return cached.ok
  }

  const ok = await isDatabaseReachable(dbUrl)
  globalCache.__kaskaziniDbAvail = { url: dbUrl, ok, expiresAt: now + CACHE_TTL_MS }
  return ok
}
