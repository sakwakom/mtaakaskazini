/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getPayloadClient } from '@/lib/articles'
import { createRequestId, logRouteEvent } from '@/lib/logger'
import { getClientIp } from '@/lib/requestIp'
import { RateLimitError, enforceRateLimit } from '@/lib/rateLimit'
import { verifyTurnstile } from '@/lib/turnstile'

const LoginSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address.').max(200),
    password: z.string().min(1, 'Password is required.').max(300),
    turnstileToken: z.string().max(4096).optional().default(''),
  })
  .strict()

export async function POST(req: Request) {
  const requestId = createRequestId()
  const ip = getClientIp(req.headers)

  try {
    enforceRateLimit(`login:${ip}`, 5, 60_000)
  } catch (err) {
    if (err instanceof RateLimitError) {
      logRouteEvent('warn', 'auth.login.rate_limited', { requestId, ip })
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

  const parsed = LoginSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { errors: [{ message: parsed.error.issues[0]?.message || 'Invalid credentials format.' }] },
      { status: 400 },
    )
  }

  const { email, password, turnstileToken } = parsed.data
  const enforceTurnstile =
    process.env.NODE_ENV === 'production' || Boolean(process.env.TURNSTILE_SECRET_KEY?.trim())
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
    const result = await payload.login({
      collection: 'users',
      data: { email: email.toLowerCase(), password },
      req: {
        headers: req.headers,
        context: { loginRateChecked: true },
      } as any,
    })

    const res = NextResponse.json({
      user: result.user,
      exp: result.exp,
    })

    if (result.token) {
      const cookieName = `${payload.config?.cookiePrefix || 'payload'}-token`
      res.cookies.set(cookieName, result.token, {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 14,
      })
    }

    return res
  } catch (err: any) {
    const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 500 ? err.status : 401
    const msg =
      status === 401
        ? 'The email or password provided is incorrect, or your account is temporarily locked.'
        : err?.message || 'Login failed.'
    logRouteEvent('warn', 'auth.login.failed', {
      requestId,
      ip,
      status,
      reason: err instanceof Error ? err.message : String(err),
    })
    return NextResponse.json({ errors: [{ message: msg }] }, { status })
  }
}
