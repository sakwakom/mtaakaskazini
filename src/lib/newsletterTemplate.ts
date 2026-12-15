import type { Article, Newsletter, Visual } from '@/payload-types'
import { chartImageUrl } from './chartImage'
import { getSiteUrl } from './site'

const SITE = getSiteUrl()
const INK = '#111111'
const ACCENT = '#0a7cff'
const RULE = '#d9d9d9'
const SOFT = '#f4f4f4'
const DISPLAY = "Impact,'Arial Narrow',Arial,sans-serif"
const SERIF = "Georgia,'Times New Roman',serif"
const MONO = "'Courier New',Courier,monospace"

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
const abs = (u: string) => (u.startsWith('http') ? u : `${SITE}${u}`)
// only http(s) links are allowed, so nobody can slip in a javascript: link
const link = (u?: string | null) => (u && /^https?:\/\//i.test(u) ? esc(u) : null)
const img = (m: unknown) =>
  typeof m === 'object' && m && 'url' in m && (m as { url?: string | null }).url
    ? abs((m as { url: string }).url)
    : null
const isLive = (a: unknown): a is Article =>
  typeof a === 'object' && a !== null && (a as Article).status === 'published'
const cat = (a: Article) => (typeof a.category === 'object' && a.category ? a.category.title : '')
const url = (a: Article) => `${SITE}/article/${a.slug}`

const tab = (text: string, bg = INK, color = '#fff') =>
  `<span style="display:inline-block;background:${bg};color:${color};font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;padding:4px 8px">${esc(text)}</span>`

const button = (href: string, text: string) =>
  `<a href="${href}" style="display:inline-block;background:${INK};color:#fff;font-family:${MONO};font-size:12px;letter-spacing:1.5px;text-transform:uppercase;text-decoration:none;padding:10px 16px">${esc(text)}</a>`

const block = (inner: string, bg = '#fff') =>
  `<tr><td style="padding:22px 24px;background:${bg};border-top:1px solid ${RULE}">${inner}</td></tr>`

const banner = (src: string | null, href: string | null, alt: string) =>
  src
    ? `<div style="text-align:center">${href ? `<a href="${href}">` : ''}<img src="${src}" alt="${esc(alt)}" width="552" style="width:100%;max-width:552px;height:auto;display:block;margin:0 auto" border="0">${href ? '</a>' : ''}</div>`
    : ''

export function renderBody(n: Newsletter, unsubscribeUrl: string | null) {
  const big = isLive(n.bigStory) ? n.bigStory : null
  const more = (n.articles ?? []).filter(isLive)
  const sponsored = isLive(n.sponsoredStory) ? n.sponsoredStory : null
  const data = isLive(n.dataStory) ? n.dataStory : null
  const date = new Date(n.scheduledFor ?? n.sentAt ?? Date.now()).toLocaleDateString('en-KE', {
    dateStyle: 'long',
  })
  const parts: string[] = []

  // ── Header ──
  const headerImg = img(n.headerImage)
  const sponsorLogo = img(n.sponsorLogo)
  const sponsorHref = link(n.sponsorUrl)
  parts.push(`<tr><td style="padding:24px 24px 8px;text-align:center;background:#fff">
${
  headerImg
    ? `<a href="${SITE}"><img src="${headerImg}" alt="Kaskazini Intel" width="552" style="width:100%;max-width:552px;height:auto;display:block;margin:0 auto" border="0"></a>`
    : `<a href="${SITE}" style="font-family:${DISPLAY};font-size:38px;color:${INK};text-decoration:none"><span style="color:${ACCENT}">KASKAZINI</span></a>`
}
${
  sponsorLogo
    ? `<p style="font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#777;margin:16px 0 6px">In partnership with${n.sponsorName ? ` ${esc(n.sponsorName)}` : ''}</p>
${sponsorHref ? `<a href="${sponsorHref}">` : ''}<img src="${sponsorLogo}" alt="${esc(n.sponsorName ?? 'Sponsor')}" height="44" style="height:44px;width:auto" border="0">${sponsorHref ? '</a>' : ''}`
    : ''
}
<p style="font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#777;margin:16px 0 0;padding-top:12px;border-top:3px solid ${INK}">${esc(date)}${n.subject ? ` · ${esc(n.subject)}` : ''}</p>
</td></tr>`)

  // ── Intro ──
  if (n.intro) {
    parts.push(
      `<tr><td style="padding:8px 24px 20px;background:#fff;font-family:${SERIF};font-size:17px;line-height:1.55;color:${INK}">${esc(n.intro).replace(/\n/g, '<br>')}</td></tr>`,
    )
  }

  // ── In today's edition ──
  const edition = [big, ...more, sponsored, data].filter((a): a is Article => !!a)
  if (edition.length > 1) {
    parts.push(
      block(
        `${tab("In today's edition")}<ul style="margin:12px 0 0;padding-left:20px;font-family:${SERIF};font-size:16px;line-height:1.7">${edition
          .map((a) => `<li><a href="${url(a)}" style="color:${INK}">${esc(a.title)}</a></li>`)
          .join('')}</ul>`,
        SOFT,
      ),
    )
  }

  // ── Big story ──
  if (big) {
    const hero = img(big.heroImage)
    parts.push(
      block(`${tab('Big story')}
${hero ? `<a href="${url(big)}"><img src="${hero}" alt="" width="552" style="width:100%;height:auto;display:block;margin:14px 0 0" border="0"></a>` : ''}
<p style="font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#777;margin:14px 0 4px">${esc(cat(big))}</p>
<a href="${url(big)}" style="font-family:${DISPLAY};font-size:34px;line-height:1.05;color:${INK};text-decoration:none">${esc(big.title)}</a>
${big.excerpt ? `<p style="font-family:${SERIF};font-size:17px;line-height:1.55;color:#333;margin:10px 0 16px">${esc(big.excerpt)}</p>` : ''}
${button(url(big), 'Read the story')}`),
    )
  }

  // ── Image under the big story (sponsor slot) ──
  const mid = banner(img(n.midBannerImage), link(n.midBannerUrl), 'Sponsor')
  if (mid) parts.push(`<tr><td style="padding:16px 24px;background:#fff">${mid}</td></tr>`)

  // ── More stories ──
  if (more.length) {
    parts.push(
      block(
        `${tab('More stories')}${more
          .map(
            (a) => `<div style="padding:14px 0;border-bottom:1px solid ${RULE}">
<span style="font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#777">${esc(cat(a))}</span><br>
<a href="${url(a)}" style="font-family:${DISPLAY};font-size:22px;line-height:1.15;color:${INK};text-decoration:none">${esc(a.title)}</a></div>`,
          )
          .join('')}`,
      ),
    )
  }

  // ── Sponsored (our partner) ──
  if (sponsored) {
    const hero = img(sponsored.heroImage)
    parts.push(
      block(
        `${tab('Our partner', ACCENT)}
<p style="font-family:${MONO};font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#777;margin:10px 0 0">Sponsored${sponsored.sponsor?.name ? ` by ${esc(sponsored.sponsor.name)}` : ''}</p>
${hero ? `<a href="${url(sponsored)}"><img src="${hero}" alt="" width="552" style="width:100%;height:auto;display:block;margin:12px 0 0" border="0"></a>` : ''}
<a href="${url(sponsored)}" style="display:block;font-family:${DISPLAY};font-size:26px;line-height:1.1;color:${INK};text-decoration:none;margin-top:12px">${esc(sponsored.title)}</a>
${sponsored.excerpt ? `<p style="font-family:${SERIF};font-size:16px;line-height:1.5;color:#333;margin:8px 0 14px">${esc(sponsored.excerpt)}</p>` : ''}
${button(url(sponsored), 'Read more')}`,
        '#eef5ff',
      ),
    )
  }

  // ── Data story ──
  if (data) {
    const firstVisual = (data.visuals ?? []).find(
      (v): v is Visual => typeof v === 'object' && v !== null,
    )
    const chart =
      img(n.dataChartImage) ??
      (firstVisual ? chartImageUrl(firstVisual) : null) ??
      img(data.heroImage)

    parts.push(
      block(`${tab('Data story')}
${chart ? `<a href="${url(data)}"><img src="${chart}" alt="Chart: ${esc(data.title)}" width="552" style="width:100%;height:auto;display:block;margin:14px 0 0;border:1px solid ${RULE}" border="0"></a>` : ''}
<a href="${url(data)}" style="display:block;font-family:${DISPLAY};font-size:26px;line-height:1.1;color:${INK};text-decoration:none;margin-top:12px">${esc(data.title)}</a>
${data.excerpt ? `<p style="font-family:${SERIF};font-size:16px;line-height:1.5;color:#333;margin:8px 0 14px">${esc(data.excerpt)}</p>` : ''}
${button(url(data), 'Explore the data')}`),
    )
  }

  // ── Events and jobs ──
  const list = (label: string, rows: { text: string; href: string | null }[]) =>
    rows.length
      ? block(
          `${tab(label)}<ul style="margin:12px 0 0;padding-left:20px;font-family:${SERIF};font-size:16px;line-height:1.7">${rows
            .map(
              (r) =>
                `<li>${r.href ? `<a href="${r.href}" style="color:${INK}">${esc(r.text)}</a>` : esc(r.text)}</li>`,
            )
            .join('')}</ul>`,
        )
      : ''
  parts.push(
    list(
      'Events',
      (n.events ?? []).map((e) => ({
        text: `${e.date ? `${e.date}: ` : ''}${e.title}`,
        href: link(e.url),
      })),
    ),
  )
  parts.push(
    list(
      'Job openings',
      (n.jobs ?? []).map((j) => ({
        text: `${j.title}${j.company ? `, ${j.company}` : ''}`,
        href: link(j.url),
      })),
    ),
  )

  // ── Bottom banners ──
  const banners = (n.bottomBanners ?? [])
    .map((b) => banner(img(b.image), link(b.url), b.alt ?? 'Advertisement'))
    .filter(Boolean)
  if (banners.length) {
    parts.push(`<tr><td style="padding:20px 24px;background:#fff;border-top:1px solid ${RULE}">
<p style="font-family:${MONO};font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:#aaa;text-align:center;margin:0 0 8px">Advertisement</p>
${banners.join('<div style="height:12px"></div>')}</td></tr>`)
  }

  // ── Footer ──
  parts.push(`<tr><td style="padding:20px 24px;background:${INK};font-family:${MONO};font-size:11px;letter-spacing:1px;color:#aaa;text-align:center;line-height:1.8">
<a href="${SITE}" style="color:#fff;text-decoration:none">KASKAZINI</a> · Sports, tech and people<br>
${
  unsubscribeUrl
    ? `You are receiving this because you subscribed.<br><a href="${esc(unsubscribeUrl)}" style="color:#aaa">Unsubscribe</a>`
    : `<a href="${SITE}/newsletter" style="color:#aaa">Subscribe to the newsletter</a>`
}
${n.id ? `<br><a href="${SITE}/newsletter/${n.id}" style="color:#aaa">View in browser</a>` : ''}
</td></tr>`)

  return `<table width="100%" cellpadding="0" cellspacing="0" style="background:${SOFT}"><tr><td align="center" style="padding:16px 8px">
<table width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff">${parts.join('')}</table>
</td></tr></table>`
}

export function buildEmail(n: Newsletter, unsubscribeUrl: string) {
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:${SOFT}">
<span style="display:none;max-height:0;overflow:hidden">${esc(n.preheader ?? '')}</span>
${renderBody(n, unsubscribeUrl)}</body></html>`

  const stories = [n.bigStory, ...(n.articles ?? []), n.sponsoredStory, n.dataStory].filter(isLive)
  const text = [
    n.intro ?? '',
    ...stories.map((a) => `${a.title}\n${url(a)}`),
    `Unsubscribe: ${unsubscribeUrl}`,
  ].join('\n\n')
  return { html, text }
}
