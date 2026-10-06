/**
 * sms.ts
 *SMS sender, DORMANT by default. It sends nothing unless SMS_ENABLED=true
 * and AT_USERNAME and AT_API_KEY are set (use AT_USERNAME=sandbox for testing). Used for
 * phone verification codes on the quiz profile. Keep NEXT_PUBLIC_SMS_ENABLED in step with
 * SMS_ENABLED so the "Verify phone" box appears on the profile page.
 */
export const smsEnabled = () =>
  process.env.SMS_ENABLED === 'true' && !!process.env.AT_USERNAME && !!process.env.AT_API_KEY

export async function sendSms(to: string, message: string): Promise<boolean> {
  if (!smsEnabled()) return false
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
    return res.ok
  } catch {
    return false
  }
}
