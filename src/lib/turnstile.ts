import { logRouteEvent } from './logger'

let prodChecked = false

export function isTurnstileConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() &&
      process.env.TURNSTILE_SECRET_KEY?.trim(),
  )
}

export function assertTurnstileConfiguredInProd(): void {
  if (prodChecked) return
  prodChecked = true
  const isBuild = process.env.NEXT_PHASE === 'phase-production-build'
  if (process.env.NODE_ENV === 'production' && !isBuild) {
    if (!process.env.TURNSTILE_SECRET_KEY?.trim() || !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
      throw new Error(
        'TURNSTILE_SECRET_KEY and NEXT_PUBLIC_TURNSTILE_SITE_KEY must both be set in production.',
      )
    }
  }
}

export async function verifyTurnstile(token: string): Promise<boolean> {
  assertTurnstileConfiguredInProd()

  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()
  if (!secret) {
    logRouteEvent('warn', 'turnstile.missing_secret', {
      reason: 'TURNSTILE_SECRET_KEY is not configured; failing verification closed.',
    })
    return false
  }
  if (!token) return false

  try {
    const body = new URLSearchParams({
      secret,
      response: token,
    })
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    })
    const data = await res.json().catch(() => ({}))
    return !!data.success
  } catch (err) {
    logRouteEvent('error', 'turnstile.verify_failed', {
      error: err instanceof Error ? err.message : String(err),
    })
    return false
  }
}
