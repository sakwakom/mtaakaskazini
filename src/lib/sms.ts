/**
 * sms.ts
 * SMS sender, DORMANT by default. It sends nothing unless SMS_ENABLED=true
 * and AT_USERNAME and AT_API_KEY are set (use AT_USERNAME=sandbox for testing). Used for
 * phone verification codes on the quiz profile. Keep NEXT_PUBLIC_SMS_ENABLED in step with
 * SMS_ENABLED so the "Verify phone" box appears on the profile page.
 */
import { createRequestId, logRouteEvent } from './logger'

export const smsEnabled = () =>
  process.env.SMS_ENABLED === 'true' && !!process.env.AT_USERNAME && !!process.env.AT_API_KEY

export function maskPhoneNumber(phone: string): string {
  const clean = phone.replace(/\s+/g, '')
  if (clean.length <= 4) return '****'
  return `${clean.slice(0, 3)}***${clean.slice(-3)}`
}

export type SmsResult = {
  ok: boolean
  requestId: string
  status?: number
  error?: string
}

export async function sendSmsDetailed(to: string, message: string): Promise<SmsResult> {
  const requestId = createRequestId()
  if (!smsEnabled()) {
    logRouteEvent('warn', 'sms.disabled', { requestId, to: maskPhoneNumber(to) })
    return { ok: false, requestId, error: 'SMS service is disabled' }
  }

  const base =
    process.env.AT_USERNAME === 'sandbox'
      ? 'https://api.sandbox.africastalking.com'
      : 'https://api.africastalking.com'
  const body = new URLSearchParams({ username: process.env.AT_USERNAME!, to, message })
  if (process.env.AT_SENDER_ID) body.set('from', process.env.AT_SENDER_ID)

  try {
    const res = await fetch(`${base}/version1/messaging`, {
      method: 'POST',
      headers: {
        apiKey: process.env.AT_API_KEY!,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    })
    if (!res.ok) {
      const responseText = await res.text().catch(() => '')
      logRouteEvent('error', 'sms.gateway_error', {
        requestId,
        to: maskPhoneNumber(to),
        status: res.status,
        body: responseText.slice(0, 300),
      })
      return {
        ok: false,
        requestId,
        status: res.status,
        error: `SMS gateway returned ${res.status}`,
      }
    }
    return { ok: true, requestId, status: res.status }
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err)
    logRouteEvent('error', 'sms.network_error', {
      requestId,
      to: maskPhoneNumber(to),
      error,
    })
    return { ok: false, requestId, error }
  }
}

export async function sendSms(to: string, message: string): Promise<boolean> {
  const res = await sendSmsDetailed(to, message)
  return res.ok
}
