/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import {
  ResetPasswordSchema,
  isValidResetToken,
  mapResetPasswordError,
} from '@/lib/passwordReset'
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'
import { getClientIp } from '@/lib/requestIp'

export async function POST(req: Request) {
  const requestId = createRequestId()
  const ip = getClientIp(req.headers)

  try {
    enforceRateLimit(`reset-password:${ip}`, 5, 60_000)
  } catch (err) {
    if (err instanceof RateLimitError) {
      logRouteEvent('warn', 'auth.reset_password.rate_limited', { requestId, ip })
      return NextResponse.json(
        { errors: [{ message: err.message }] },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    throw err
  }

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ errors: [{ message: 'Invalid JSON request body.' }] }, { status: 400 })
  }

  const parsed = ResetPasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      {
        errors: [
          {
            message:
              parsed.error.issues[0]?.message || 'Check your password details and try again.',
          },
        ],
      },
      { status: 400 },
    )
  }

  const { token, password } = parsed.data
  if (!isValidResetToken(token)) {
    return NextResponse.json(
      { errors: [{ message: 'This reset link is invalid or has expired. Please request a new one.' }] },
      { status: 400 },
    )
  }

  try {
    const payload: any = await getPayloadClient()
    const result = await payload.resetPassword({
      collection: 'users',
      data: { token, password },
      overrideAccess: true,
      req: { headers: req.headers } as any,
    })

    // Also clear any brute-force lockout counters so locked-out users can log in immediately.
    if (result?.user?.id != null) {
      await payload
        .update({
          collection: 'users',
          id: result.user.id,
          data: { loginAttempts: 0, lockUntil: null },
          overrideAccess: true,
        })
        .catch((unlockErr: unknown) => {
          logRouteEvent('warn', 'auth.reset_password.unlock_failed', {
            requestId,
            userId: String(result.user.id),
            reason: unlockErr instanceof Error ? unlockErr.message : String(unlockErr),
          })
        })
    }

    return NextResponse.json({
      ok: true,
      message: 'Your password has been updated. You can now log in.',
    })
  } catch (err) {
    const mapped = mapResetPasswordError(err)
    logRouteEvent('warn', 'auth.reset_password.failed', {
      requestId,
      ip,
      status: mapped.status,
      reason: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ errors: [{ message: mapped.message }] }, { status: mapped.status })
  }
}
