/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayloadClient } from '@/lib/articles'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { FORGOT_PASSWORD_CONFIRMATION_MESSAGE, ForgotPasswordSchema } from '@/lib/passwordReset'
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'
import { getClientIp } from '@/lib/requestIp'
import { isTurnstileConfigured, verifyTurnstile } from '@/lib/turnstile'

export async function POST(req: Request) {
  const requestId = createRequestId()
  const ip = getClientIp(req.headers)

  try {
    enforceRateLimit(`forgot-password:${ip}`, 5, 60_000)
  } catch (err) {
    if (err instanceof RateLimitError) {
      logRouteEvent('warn', 'auth.forgot_password.rate_limited', { requestId, ip })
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

  const parsed = ForgotPasswordSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { errors: [{ message: parsed.error.issues[0]?.message || 'Enter a valid email address.' }] },
      { status: 400 },
    )
  }

  const { email, turnstileToken } = parsed.data

  try {
    enforceRateLimit(`forgot-password-email:${email}`, 3, 15 * 60_000)
  } catch (err) {
    if (err instanceof RateLimitError) {
      logRouteEvent('warn', 'auth.forgot_password.email_rate_limited', { requestId, ip })
      return NextResponse.json(
        { errors: [{ message: err.message }] },
        { status: 429, headers: { 'Retry-After': String(err.retryAfterSeconds) } },
      )
    }
    throw err
  }

  const enforceTurnstile = process.env.NODE_ENV === 'production' || isTurnstileConfigured()
  if (enforceTurnstile) {
    const ok = await verifyTurnstile(turnstileToken)
    if (!ok) {
      return NextResponse.json(
        { errors: [{ message: 'Security check failed. Please complete the challenge and try again.' }] },
        { status: 400 },
      )
    }
  }

  try {
    const payload: any = await getPayloadClient()
    await payload.forgotPassword({
      collection: 'users',
      data: { email },
      req: { headers: req.headers } as any,
    })
  } catch (err) {
    // Log server-side only; return identical 200 response to avoid account enumeration.
    logRouteEvent('warn', 'auth.forgot_password.failed', {
      requestId,
      ip,
      reason: err instanceof Error ? err.message : String(err),
    })
  }

  return NextResponse.json({
    ok: true,
    message: FORGOT_PASSWORD_CONFIRMATION_MESSAGE,
  })
}
