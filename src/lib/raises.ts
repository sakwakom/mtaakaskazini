/**
 * raises.ts
 * Shared helpers for the startup raises tracker: funding rounds, capital instruments,
 * hidden/undisclosed amounts, money formatting, safe links, RaiseRow mapping, and CSV parsers.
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
  { value: 'debt-financing', label: 'Debt financing', color: '#8d6e63' },
  { value: 'non-equity-assistance', label: 'Non-equity assistance', color: '#0288d1' },
  { value: 'debt', label: 'Debt', color: '#8d6e63' },
  { value: 'grant', label: 'Grant', color: '#c2185b' },
  { value: 'other', label: 'Other', color: '#7cb342' },
]

export type CapitalInstrument = 'equity' | 'debt' | 'grant'

export const INSTRUMENTS: { value: CapitalInstrument; label: string; color: string }[] = [
  { value: 'equity', label: 'Equity', color: '#83c68e' },
  { value: 'debt', label: 'Debt', color: '#4aa8ff' },
  { value: 'grant', label: 'Grant', color: '#ffc247' },
]

export const instrumentOf = (value?: string | null) =>
  INSTRUMENTS.find((i) => i.value === value) ?? INSTRUMENTS[0]

export const inferInstrument = (
  round: string,
  rawInstrument?: string | null,
): CapitalInstrument => {
  if (rawInstrument === 'equity' || rawInstrument === 'debt' || rawInstrument === 'grant') {
    return rawInstrument
  }
  const r = String(round ?? '').toLowerCase()
  if (r.includes('debt')) return 'debt'
  if (r.includes('grant') || r.includes('non-equity')) return 'grant'
  return 'equity'
}

export const roundOf = (value: string) =>
  ROUNDS.find((r) => r.value === value) ?? ROUNDS[ROUNDS.length - 1]

export type RaiseInvestor = {
  name: string
  amount: number | null
  lead: boolean
  role?: string | null
}

export type RaiseRow = {
  id: number
  startup: string
  startupId?: number | null
  slug?: string
  niche: string
  nicheSlug: string
  t: number
  date: string
  amount: number
  hideAmount: boolean
  instrument: CapitalInstrument
  dealStructure?: string | null
  fxProtected?: boolean
  round: string
  investors: RaiseInvestor[]
  source: string | null
  sourceUrl: string | null
  country: string | null
  website: string | null
  useOfFunds?: string | null
  notes: string | null
}

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

export function usdShort(n: number): string {
  if (n >= 1e9) return `$${+(n / 1e9).toFixed(2)}B`
  if (n >= 1e6) return `$${+(n / 1e6).toFixed(1)}M`
  if (n >= 1e3) return `$${+(n / 1e3).toFixed(0)}K`
  return `$${n}`
}

export function formatRaiseAmount(amount: number, hideAmount?: boolean): string {
  if (hideAmount) return 'Amount undisclosed'
  return usdShort(amount)
}

export function safeUrl(v: unknown): string | null {
  try {
    const u = new URL(String(v ?? '').trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

export function toRaiseRow(d: StartupRaise & Record<string, any>): RaiseRow | null {
  const niche = typeof d.niche === 'object' && d.niche ? d.niche : null
  if (!niche) return null
  const t = new Date(d.date).getTime()
  if (Number.isNaN(t)) return null
  const profileObj =
    d.startupProfile && typeof d.startupProfile === 'object' ? d.startupProfile : null
  const hideAmount = Boolean(d.hideAmount)
  const amount = hideAmount ? 0 : Number(d.amount) || 0
  return {
    id: d.id,
    startup: String(d.startup ?? '').trim(),
    startupId: profileObj
      ? Number(profileObj.id)
      : typeof d.startupProfile === 'number'
        ? d.startupProfile
        : null,
    slug: profileObj?.slug ? String(profileObj.slug) : undefined,
    niche: niche.title,
    nicheSlug: niche.slug || String(niche.id),
    t,
    date: d.date,
    amount,
    hideAmount,
    instrument: inferInstrument(String(d.round ?? ''), d.instrument),
    dealStructure: d.dealStructure ?? null,
    fxProtected: Boolean(d.fxProtected),
    round: d.round,
    investors: (d.investors ?? []).map((i: any) => ({
      name: i.name,
      amount: hideAmount ? null : (i.amount ?? null),
      lead: !!i.lead,
      role: i.role ?? null,
    })),
    source: d.sourceLabel ?? null,
    sourceUrl: safeUrl(d.sourceUrl),
    country: d.country ?? null,
    website: safeUrl(d.website),
    useOfFunds: d.useOfFunds ?? null,
    notes: d.notes ?? null,
  }
}

/** Parses "10M", "500K", "1,000,000", "$1,200,000", "2.5m" into whole dollars. */
export function parseAmount(raw: string): number {
  const t = String(raw ?? '')
    .trim()
    .replace(/[$,\s]|USD/gi, '')
  const m = t.match(/^(\d+(?:\.\d+)?)([kmb])?$/i)
  if (!m) return NaN
  const mult =
    ({ k: 1e3, m: 1e6, b: 1e9 } as Record<string, number>)[(m[2] ?? '').toLowerCase()] ?? 1
  return Math.round(Number(m[1]) * mult)
}

export function matchRound(s: string): string | null {
  const k = s
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
  if (k === 'non-equity-assistance' || k === 'non-equity') return 'non-equity-assistance'
  if (k === 'debt-financing') return 'debt-financing'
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
  | { ok: true; investors: { name: string; amount?: number }[] }
  | { ok: false; error: string }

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
