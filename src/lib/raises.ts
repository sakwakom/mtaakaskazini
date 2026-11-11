/**
 * raises.ts
 * Shared helpers for the startup raises tracker: the list of funding rounds and their
 * colours, money formatting, safe links, the RaiseRow shape used by the charts, a mapper
 * from the database record, and the parsers used by the CSV import (amounts like "10M",
 * round names like "Series A", and investor lists like "Partech:4M;Y Combinator:1M").
 * Only type imports from the app live here, because the admin config imports this file too.
 */
import type { StartupRaise } from '@/payload-types'

export const ROUNDS: { value: string; label: string; color: string }[] = [
  { value: 'pre-seed', label: 'Pre-seed', color: '#8a9a8c' },
  { value: 'seed', label: 'Seed', color: '#2a9d8f' },
  { value: 'series-a', label: 'Series A', color: '#0a7cff' },
  { value: 'series-b', label: 'Series B', color: '#6a4c93' },
  { value: 'series-c', label: 'Series C', color: '#e63946' },
  { value: 'series-d-plus', label: 'Series D+', color: '#f4a261' },
  { value: 'bridge', label: 'Bridge', color: '#00897b' },
  { value: 'debt', label: 'Debt', color: '#8d6e63' },
  { value: 'grant', label: 'Grant', color: '#c2185b' },
  { value: 'other', label: 'Other', color: '#7cb342' },
]

export const roundOf = (value: string) =>
  ROUNDS.find((r) => r.value === value) ?? ROUNDS[ROUNDS.length - 1]

export type RaiseInvestor = { name: string; amount: number | null; lead: boolean }

export type RaiseRow = {
  id: number
  startup: string
  slug?: string
  niche: string
  nicheSlug: string
  t: number // date as milliseconds
  date: string
  amount: number
  round: string
  investors: RaiseInvestor[]
  source: string | null
  sourceUrl: string | null
  country: string | null
  website: string | null
  notes: string | null
}

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

export function usdShort(n: number): string {
  if (n >= 1e9) return `$${+(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `$${+(n / 1e3).toFixed(0)}K`
  return `$${n}`
}

/** Returns the address if it is a normal http(s) link, otherwise null. */
export function safeUrl(v: unknown): string | null {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

export function toRaiseRow(d: StartupRaise): RaiseRow | null {
  const niche = typeof d.niche === 'object' && d.niche ? d.niche : null
  if (!niche) return null
  const t = new Date(d.date).getTime()
  if (Number.isNaN(t)) return null
  return {
    id: d.id,
    startup: d.startup,
    niche: niche.title,
    nicheSlug: niche.slug || String(niche.id),
    t,
    date: d.date,
    amount: d.amount,
    round: d.round,
    investors: (d.investors ?? []).map((i) => ({
      name: i.name,
      amount: i.amount ?? null,
      lead: !!i.lead,
    })),
    source: d.sourceLabel ?? null,
    sourceUrl: safeUrl(d.sourceUrl),
    country: d.country ?? null,
    website: safeUrl(d.website),
    notes: d.notes ?? null,
  }
}

/** "10M", "500K", "$1,200,000", "2.5m" become whole dollars. NaN when it is not an amount. */
export function parseAmount(raw: string): number {
  const t = raw.trim().replace(/[$,\s]|USD/gi, '')
  const m = t.match(/^(\d+(?:\.\d+)?)([kmb])?$/i)
  if (!m) return NaN
  const mult =
    ({ k: 1e3, m: 1e6, b: 1e9 } as Record<string, number>)[(m[2] ?? '').toLowerCase()] ?? 1
  return Math.round(Number(m[1]) * mult)
}

/** Accepts the stored value ("series-a") or the label ("Series A"). Returns null if unknown. */
export function matchRound(s: string): string | null {
  const k = s
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
  if (/^series-?[d-z]\+?$/.test(k)) return 'series-d-plus'
  const plain = k.replace(/-/g, ' ')
  const squash = (x: string) => x.replace(/[+\s-]/g, '')
  return (
    ROUNDS.find(
      (r) =>
        r.value === k ||
        r.label.toLowerCase() === plain ||
        squash(r.label.toLowerCase()) === squash(plain),
    )?.value ?? null
  )
}

export type InvestorsParsed =
  { ok: true; investors: { name: string; amount?: number }[] } | { ok: false; error: string }

/** "Partech:4M; Y Combinator:1M; Local Angels" (amount is optional for each investor). */
export function parseInvestors(text: string): InvestorsParsed {
  const out: { name: string; amount?: number }[] = []
  for (const part of text.split(';')) {
    const p = part.trim()
    if (!p) continue
    const i = p.lastIndexOf(':')
    if (i === -1) {
      out.push({ name: p })
      continue
    }
    const name = p.slice(0, i).trim()
    const amount = parseAmount(p.slice(i + 1))
    if (!name || Number.isNaN(amount))
      return { ok: false, error: `"${p}" should look like Name:amount (for example Partech:4M).` }
    out.push({ name, amount })
  }
  if (out.length > 20) return { ok: false, error: 'More than 20 investors in one row.' }
  return { ok: true, investors: out }
}
