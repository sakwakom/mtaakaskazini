import type { Payload, Where } from 'payload'
import { buildEmail } from './newsletterTemplate'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function sendTest(payload: Payload, id: number, to: string) {
  const n = await payload.findByID({
    collection: 'newsletters',
    id,
    depth: 2,
    overrideAccess: true,
  })
  const { html, text } = buildEmail(n, `${SITE}/unsubscribe`)
  await payload.sendEmail({ to, subject: `[TEST] ${n.subject}`, html, text })
}

export async function sendNewsletter(payload: Payload, id: number) {
  const n = await payload.findByID({
    collection: 'newsletters',
    id,
    depth: 2,
    overrideAccess: true,
  })

  const where: Where =
    n.audience === 'all'
      ? { status: { equals: 'active' } }
      : { and: [{ status: { equals: 'active' } }, { frequency: { equals: n.audience } }] }

  let sent = 0
  let failed = 0
  let page = 1

  for (;;) {
    const res = await payload.find({
      collection: 'subscribers',
      where,
      limit: 100,
      page,
      depth: 0,
      overrideAccess: true,
    })

    for (const s of res.docs) {
      if (!s.token) continue
      const { html, text } = buildEmail(n, `${SITE}/unsubscribe?token=${s.token}`)
      try {
        await payload.sendEmail({ to: s.email, subject: n.subject, html, text })
        sent++
      } catch (err) {
        failed++
        payload.logger.error(`Newsletter ${id}: failed for ${s.email}: ${String(err)}`)
      }
      await sleep(600) // stay under Resend's rate limit (2 requests/second)
    }

    if (!res.hasNextPage) break
    page++
  }

  await payload.update({
    collection: 'newsletters',
    id,
    data: {
      status: sent === 0 && failed > 0 ? 'failed' : 'sent',
      sentAt: new Date().toISOString(),
      sentCount: sent,
      failedCount: failed,
    },
    overrideAccess: true,
  })
  return { sent, failed }
}
