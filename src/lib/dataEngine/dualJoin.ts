import crypto from 'node:crypto'

export type DualJoinSide = 'home' | 'away'

function getSecret(): string {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('PAYLOAD_SECRET must be set in production for dual-join token signing.')
    }
    return 'dev-kaskazini-data-engine-secret'
  }
  return secret
}

export function signDualJoinToken(
  matchId: string | number,
  side: DualJoinSide = 'away',
  ttlHours = 72,
): string {
  const payload = Buffer.from(
    JSON.stringify({
      m: String(matchId),
      s: side,
      exp: Date.now() + ttlHours * 3600_000,
    }),
  ).toString('base64url')

  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifyDualJoinToken(
  token: string,
  expectedMatchId: string | number,
): { side: DualJoinSide } | null {
  try {
    const parts = String(token || '').split('.')
    if (parts.length !== 2) return null
    const [payload, sig] = parts
    const expectedSig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url')
    const a = Buffer.from(sig)
    const b = Buffer.from(expectedSig)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (String(parsed?.m) !== String(expectedMatchId)) return null
    if (parsed?.s !== 'home' && parsed?.s !== 'away') return null
    if (typeof parsed?.exp !== 'number' || parsed.exp <= Date.now()) return null
    return { side: parsed.s }
  } catch {
    return null
  }
}
