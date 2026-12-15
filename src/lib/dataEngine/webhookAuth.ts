/* eslint-disable @typescript-eslint/no-explicit-any */
import crypto from 'node:crypto'
import type { Payload } from 'payload'

const NONCE_TTL_MS = 2 * 3600_000

function getWebhookSecret(): string {
  const secret = process.env.AI_CV_WEBHOOK_SECRET
  if (!secret || secret.trim().length === 0) {
    throw new Error(
      'AI_CV_WEBHOOK_SECRET is required for CV sidecar job signing. Set it in the environment; there is no fallback.',
    )
  }
  return secret
}

export function assertCvWebhookSecretConfigured(): void {
  getWebhookSecret()
}

export interface CvJobTokenClaims {
  m: string
  nonce: string
  actorId?: string
  exp: number
}

/**
 * Issue a match-scoped, nonce-bound HMAC token when dispatching a video job to
 * the CV sidecar. Callbacks must present this token so a leaked credential cannot
 * forge detections into arbitrary matches.
 */
export function signCvJobToken(params: {
  agentMatchId: string | number
  actorId?: string | number
  nonce?: string
  ttlMs?: number
}): { token: string; nonce: string; expiresAt: number } {
  const nonce = params.nonce || crypto.randomBytes(16).toString('hex')
  const expiresAt = Date.now() + (params.ttlMs ?? NONCE_TTL_MS)
  const claims: CvJobTokenClaims = {
    m: String(params.agentMatchId),
    nonce,
    ...(params.actorId != null ? { actorId: String(params.actorId) } : {}),
    exp: expiresAt,
  }
  const body = Buffer.from(JSON.stringify(claims)).toString('base64url')
  const sig = crypto.createHmac('sha256', getWebhookSecret()).update(body).digest('base64url')
  return { token: `${body}.${sig}`, nonce, expiresAt }
}

export function verifyCvJobTokenSignature(
  token: string,
  expectedMatchId: string | number,
): CvJobTokenClaims | null {
  try {
    const parts = String(token || '').split('.')
    if (parts.length !== 2) return null
    const [body, sig] = parts
    const expectedSig = crypto.createHmac('sha256', getWebhookSecret()).update(body).digest('base64url')
    const a = Buffer.from(sig)
    const b = Buffer.from(expectedSig)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null

    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as CvJobTokenClaims
    if (!parsed?.m || !parsed?.nonce || typeof parsed?.exp !== 'number') return null
    if (String(parsed.m) !== String(expectedMatchId)) return null
    if (parsed.exp <= Date.now()) return null
    return parsed
  } catch {
    return null
  }
}

/**
 * Records and enforces single-use nonce consumption in the persistent `outbox-events`
 * collection using its unique `idempotencyKey` constraint so replays are rejected
 * even across pods.
 */
export async function consumeCvJobNonce(
  payload: Payload,
  claims: CvJobTokenClaims,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const key = `cv-webhook-nonce:${claims.m}:${claims.nonce}`
  try {
    const existing = await payload.find({
      collection: 'outbox-events' as any,
      where: { idempotencyKey: { equals: key } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    if (existing?.docs?.length) {
      return { ok: false, reason: 'CV job token nonce has already been consumed.' }
    }
    await payload.create({
      collection: 'outbox-events' as any,
      data: {
        idempotencyKey: key,
        eventType: 'CvWebhookNonceConsumed',
        topic: 'cv.job.nonce',
        aggregateId: claims.m,
        payload: { nonce: claims.nonce, exp: claims.exp },
        status: 'dispatched',
        attempts: 1,
        dispatchedAt: new Date().toISOString(),
      } as any,
      overrideAccess: true,
    })
    return { ok: true }
  } catch (err: any) {
    const code = String(err?.code ?? err?.cause?.code ?? '')
    if (code === '23505' || /duplicate key|unique/i.test(String(err?.message ?? ''))) {
      return { ok: false, reason: 'CV job token nonce has already been consumed.' }
    }
    throw err
  }
}
