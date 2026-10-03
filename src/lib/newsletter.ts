import type { Payload, Where } from 'payload'
import type { Article, Newsletter } from '@/payload-types'

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const abs = (u: string) => (u.startsWith('http') ? u : `${SITE}${u}`)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function liveArticles(n: Newsletter) {
  return (n.articles ?? []).filter(
    (a): a is Article => typeof a === 'object' && a !== null && a.status === 'published',
  )
}

function buildEmail(n: Newsletter, unsubscribeUrl: string) {
  const articles = liveArticles(n)

  const items = articles
    .map((a) => {
      const img = typeof a.heroImage === 'object' && a.heroImage?.url ? abs(a.heroImage.url) : null
      const url = `${SITE}/article/${a.slug}`
      return `<tr><td style="padding:20px 0;border-top:1px solid #d9d9d9">
${img ? `<a href="${url}"><img src="${img}" alt="" width="560" style="width:100%;height:auto;display:block;margin-bottom:12px"></a>` : ''}
<a href="${url}" style="font-family:Impact,Arial,sans-serif;font-size:26px;line-height:1.1;color:#111;text-decoration:none">${esc(a.title)}</a>
${a.excerpt ? `<p style="font-family:Georgia,serif;font-size:16px;line-height:1.5;color:#444;margin:8px 0 0">${esc(a.excerpt)}</p>` : ''}
</td></tr>`
    })
    .join('')

  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f4">
<span style="display:none;max-height:0;overflow:hidden">${esc(n.preheader ?? '')}</span>
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;padding:24px;max-width:600px">
<tr><td style="font-family:Impact,Arial,sans-serif;font-size:32px;padding-bottom:12px">MTAA<span style="color:#0a7cff">KASKAZINI</span></td></tr>
${n.intro ? `<tr><td style="font-family:Georgia,serif;font-size:17px;line-height:1.5;padding-bottom:16px">${esc(n.intro).replace(/\n/g, '<br>')}</td></tr>` : ''}
${items}
<tr><td style="border-top:1px solid #111;padding-top:16px;font-family:Arial,sans-serif;font-size:12px;color:#777">
You are receiving this because you subscribed to MtaaKaskazini.<br>
<a href="${unsubscribeUrl}" style="color:#777">Unsubscribe</a>
</td></tr>
</table></td></tr></table></body></html>`

  const text = [
    n.intro ?? '',
    ...articles.map((a) => `${a.title}\n${SITE}/article/${a.slug}`),
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join('\n\n')

  return { html, text }
}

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
