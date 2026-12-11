import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  assertDualJoinSecretConfigured,
  signDualJoinToken,
  verifyDualJoinToken,
} from '@/lib/dataEngine/dualJoin'

describe('Dual-join token secret is fail-closed', () => {
  const original = process.env.PAYLOAD_SECRET
  beforeEach(() => {
    delete process.env.PAYLOAD_SECRET
  })
  afterEach(() => {
    if (original === undefined) delete process.env.PAYLOAD_SECRET
    else process.env.PAYLOAD_SECRET = original
  })

  it('throws when PAYLOAD_SECRET is missing — regardless of NODE_ENV', () => {
    expect(() => signDualJoinToken('match-1')).toThrow(/PAYLOAD_SECRET is required/)
    expect(() => assertDualJoinSecretConfigured()).toThrow(/PAYLOAD_SECRET is required/)
    expect(verifyDualJoinToken('anything.sig', 'match-1')).toBeNull()
  })

  it('rejects a token forged with the old public dev fallback secret', () => {
    process.env.PAYLOAD_SECRET = 'real-secret'
    const forgedPayload = Buffer.from(
      JSON.stringify({ m: 'match-1', s: 'away', exp: Date.now() + 3600_000 }),
    ).toString('base64url')
    // The old fallback literal must no longer verify.
    const crypto = require('node:crypto') as typeof import('node:crypto')
    const oldSig = crypto
      .createHmac('sha256', 'dev-kaskazini-data-engine-secret')
      .update(forgedPayload)
      .digest('base64url')
    expect(verifyDualJoinToken(`${forgedPayload}.${oldSig}`, 'match-1')).toBeNull()
  })

  it('round-trips a valid token when the secret is present', () => {
    process.env.PAYLOAD_SECRET = 'real-secret'
    const token = signDualJoinToken('match-42', 'home', 1)
    expect(verifyDualJoinToken(token, 'match-42')).toEqual({ side: 'home' })
    expect(verifyDualJoinToken(token, 'match-99')).toBeNull()
  })
})
