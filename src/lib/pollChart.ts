/**
 * pollChart.ts
 * Builds a poll result chart as a standalone SVG string: a brand-green header with the poll
 * title, the question, the winner line, one horizontal bar per answer (winner in blue, the
 * rest brand green) with votes and percentages, and a footer with the MtaaKaskazini wordmark
 * and site address. All colours are fixed (not theme variables) so the same image works on the
 * page, in dark mode, and when downloaded or shared. Every piece of text is escaped.
 */
import type { Row } from './polls'

const GREEN = '#002d04'
const BLUE = '#0a7cff'
const MUTED = '#5b6b5d'
const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s)

function wrap(s: string, n: number, maxLines: number): string[] {
  const out: string[] = []
  let cur = ''
  for (const w of s.split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > n && cur) {
      out.push(cur)
      cur = w
    } else cur = (cur + ' ' + w).trim()
  }
  if (cur) out.push(cur)
  if (out.length > maxLines) {
    const kept = out.slice(0, maxLines)
    kept[maxLines - 1] = cut(`${kept[maxLines - 1]} ${out.slice(maxLines).join(' ')}`, n)
    return kept
  }
  return out
}

export function pollChartSvg(o: {
  pollTitle: string
  question: string
  rows: Row[]
  respondents: number
  winnerKeys: string[]
  host: string
  more?: number
}): string {
  const W = 720
  const PAD = 24
  const barMax = W - PAD * 2 - 130
  const qLines = wrap(o.question, 50, 2)
  const winners = o.rows.filter((r) => o.winnerKeys.includes(r.key))
  const winLine =
    winners.length === 0
      ? 'No votes yet'
      : winners.length === 1
        ? `Winner: ${cut(winners[0].label, 55)}`
        : `Joint winners: ${cut(winners.map((w) => w.label).join(', '), 48)}`
  const top = 64 + 34 + qLines.length * 28
  const rowsY = top + 40
  const rowH = 48
  const max = Math.max(1, ...o.rows.map((r) => r.count))
  const H = rowsY + o.rows.length * rowH + (o.more ? 24 : 0) + 64

  const bars = o.rows
    .map((r, i) => {
      const y = rowsY + i * rowH
      const win = o.winnerKeys.includes(r.key)
      const w = r.count > 0 ? Math.max(3, Math.round((r.count / max) * barMax)) : 0
      return `<text x="${PAD}" y="${y}" font-family="Arial, sans-serif" font-size="14" font-weight="${win ? 700 : 400}" fill="#111">${esc(cut(r.label, 60))}</text>
<rect x="${PAD}" y="${y + 8}" width="${barMax}" height="18" fill="#eef2ee"/>
<rect x="${PAD}" y="${y + 8}" width="${w}" height="18" fill="${win ? BLUE : GREEN}"/>
<text x="${PAD + barMax + 10}" y="${y + 22}" font-family="Arial, sans-serif" font-size="13" fill="#111">${r.count} (${r.pct}%)</text>`
    })
    .join('\n')

  const footY = H - 36
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(`${o.question}. ${winLine}`)}" style="max-width:100%;height:auto;display:block">
<title>${esc(o.question)}</title>
<rect width="${W}" height="${H}" fill="#ffffff"/>
<rect width="${W}" height="64" fill="${GREEN}"/>
<text x="${PAD}" y="28" font-family="Arial, sans-serif" font-size="11" letter-spacing="2" fill="#9fd0a3">POLL RESULTS</text>
<text x="${PAD}" y="50" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#ffffff">${esc(cut(o.pollTitle, 70))}</text>
${qLines.map((l, i) => `<text x="${PAD}" y="${64 + 38 + i * 28}" font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-size="24" fill="#111">${esc(l)}</text>`).join('\n')}
<text x="${PAD}" y="${top + 20}" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="${BLUE}">${esc(winLine)}</text>
${bars}
${o.more ? `<text x="${PAD}" y="${rowsY + o.rows.length * rowH + 4}" font-family="Arial, sans-serif" font-size="12" fill="${MUTED}">+ ${o.more} more answers</text>` : ''}
<line x1="${PAD}" x2="${W - PAD}" y1="${footY - 20}" y2="${footY - 20}" stroke="#d9d9d9"/>
<text x="${PAD}" y="${footY + 8}" font-family="Impact, 'Arial Narrow', Arial, sans-serif" font-size="24"><tspan fill="${GREEN}">MTAA</tspan><tspan fill="${BLUE}">KASKAZINI</tspan></text>
<text x="${W - PAD}" y="${footY + 6}" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="${MUTED}">${o.respondents} voter${o.respondents === 1 ? '' : 's'} · ${esc(o.host)}</text>
</svg>`
}
