import crypto from 'node:crypto'

const ID_RE = /^[\w-]{16,64}$/

function signingSecret(): string {
  const envSecret = (process.env.PAYLOAD_SECRET || '').trim()
  if (envSecret.length >= 16) return envSecret
  const g = globalThis as { __kaskaziniCookieSecret?: string }
  if (!g.__kaskaziniCookieSecret) {
    g.__kaskaziniCookieSecret = crypto.randomBytes(32).toString('hex')
  }
  return g.__kaskaziniCookieSecret
}

function hmacFor(value: string): string {
  return crypto.createHmac('sha256', signingSecret()).update(value).digest('base64url')
}

export function signSessionValue(sessionId: string): string {
  return `${sessionId}.${hmacFor(sessionId)}`
}

export function verifySignedSessionValue(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null
  const dot = raw.lastIndexOf('.')
  if (dot <= 0) return null
  const value = raw.slice(0, dot)
  const sig = raw.slice(dot + 1)
  if (!ID_RE.test(value) || !sig) return null

  const expected = hmacFor(value)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length) return null
  return crypto.timingSafeEqual(a, b) ? value : null
}

export function extractCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const k = part.slice(0, idx).trim()
    if (k === name) {
      const v = part.slice(idx + 1).trim()
      try {
        return decodeURIComponent(v)
      } catch {
        return v
      }
    }
  }
  return null
}
