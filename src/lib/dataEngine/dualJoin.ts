import crypto from 'node:crypto'

export type DualJoinSide = 'home' | 'away'

/**
 * Resolve the HMAC secret used to sign dual-join tokens.
 *
 * SECURITY: There is deliberately NO fallback literal. A fallback secret in a
 * public repository is a known signing key — anyone can forge a token. If the
 * secret is missing we fail closed, regardless of NODE_ENV.
 */
function getSecret(): string {
  const secret = process.env.PAYLOAD_SECRET
  if (!secret || secret.trim().length === 0) {
    throw new Error(
      'PAYLOAD_SECRET is required for dual-join token signing. Set it in the environment; there is no fallback.',
    )
  }
  return secret
}

/** Boot-time assertion so a misconfigured deployment fails fast, not at first use. */
export function assertDualJoinSecretConfigured(): void {
  getSecret()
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
