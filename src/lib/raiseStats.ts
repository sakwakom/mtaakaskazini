/**
 * raiseStats.ts
 * Pure maths (no database) for the startup raises analysis, from raw startup-raises documents.
 * toRaises() makes clean rows (hidden and zero raises skipped). candles() groups raises by month into
 * candlesticks: OPEN is the first raise of the month and CLOSE the last (oldest to newest), HIGH and
 * LOW the largest and smallest, with the number of deals as volume; months with no raise are left out.
 * funnel() counts the startups that raised at each stage, pre-seed to series D+. sectors() totals
 * capital by niche. investors() ranks investors by disclosed capital with deals per quarter. A raise
 * counts once per investor. Amounts are US dollars.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type Raise = {
  id: number
  startup: string
  niche: string
  nicheSlug: string
  t: number
  amount: number
  round: string
  country: string
  investors: { name: string; amount: number | null; lead: boolean }[]
}
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const ym = (t: number) => new Date(t).toISOString().slice(0, 7)

export function toRaises(docs: any[]): Raise[] {
  const out: Raise[] = []
  for (const d of docs) {
    const t = Date.parse(d.date)
    const amount = num(d.amount)
    if (Number.isNaN(t) || !amount || amount <= 0) continue
    const n = d.niche && typeof d.niche === 'object' ? d.niche : null
    out.push({
      id: d.id,
      startup: String(d.startup ?? '').trim(),
      niche: String(n?.title ?? 'Niche not set'),
      nicheSlug: String(n?.slug ?? n?.id ?? 'none'),
      t,
      amount,
      round: String(d.round ?? ''),
      country: String(d.country ?? '').trim(),
      investors: (d.investors ?? [])
        .map((i: any) => ({
          name: String(i.name ?? '').trim(),
          amount: num(i.amount),
          lead: i.lead === true,
        }))
        .filter((i: any) => i.name),
    })
  }
  return out.sort((a, b) => a.t - b.t)
}

export type Candle = {
  month: string
  open: number
  close: number
  high: number
  low: number
  deals: number
  total: number
}
export function candles(rows: Raise[], cap = 24): Candle[] {
  const by = new Map<string, Raise[]>()
  for (const r of rows) by.set(ym(r.t), [...(by.get(ym(r.t)) ?? []), r])
  return [...by.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-cap)
    .map(([month, list]) => {
      const v = list.map((r) => r.amount)
      return {
        month,
        open: list[0].amount,
        close: list[list.length - 1].amount,
        high: Math.max(...v),
        low: Math.min(...v),
        deals: list.length,
        total: v.reduce((a, b) => a + b, 0),
      }
    })
}

export const STAGES = ['pre-seed', 'seed', 'series-a', 'series-b', 'series-c', 'series-d-plus']
export function funnel(rows: Raise[]) {
  return STAGES.map((s) => ({
    stage: s,
    n: new Set(rows.filter((r) => r.round === s).map((r) => r.startup.toLowerCase())).size,
  }))
}

export function sectors(rows: Raise[]) {
  const m = new Map<string, { label: string; value: number; deals: number }>()
  for (const r of rows) {
    const e = m.get(r.nicheSlug) ?? { label: r.niche, value: 0, deals: 0 }
    e.value += r.amount
    e.deals++
    m.set(r.nicheSlug, e)
  }
  return [...m.values()].sort((a, b) => b.value - a.value)
}

export function monthsBack(rows: Raise[], n = 12): string[] {
  if (!rows.length) return []
  const d = new Date(Math.max(...rows.map((r) => r.t)))
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - (n - 1 - i), 1))
      .toISOString()
      .slice(0, 7),
  )
}

export function investors(rows: Raise[], n = 15, q = 8) {
  const key = (t: number) => {
    const d = new Date(t)
    return d.getUTCFullYear() * 4 + Math.floor(d.getUTCMonth() / 3)
  }
  const last = rows.length ? key(Math.max(...rows.map((r) => r.t))) : 0
  const idx = Array.from({ length: q }, (_, i) => last - (q - 1 - i))
  const label = (k: number) => `${Math.floor(k / 4)} Q${(k % 4) + 1}`
  const m = new Map<
    string,
    { name: string; total: number; deals: number; leads: number; q: number[] }
  >()
  for (const r of rows) {
    const seen = new Set<string>()
    for (const i of r.investors) {
      const k = i.name.toLowerCase()
      if (seen.has(k)) continue
      seen.add(k)
      const e = m.get(k) ?? { name: i.name, total: 0, deals: 0, leads: 0, q: idx.map(() => 0) }
      e.total += i.amount ?? 0
      e.deals++
      if (i.lead) e.leads++
      const at = idx.indexOf(key(r.t))
      if (at >= 0) e.q[at]++
      m.set(k, e)
    }
  }
  return {
    quarters: idx.map(label),
    rows: [...m.values()]
      .sort((a, b) => b.total - a.total || b.deals - a.deals || a.name.localeCompare(b.name))
      .slice(0, n),
  }
}
