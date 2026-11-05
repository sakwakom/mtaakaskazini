/**
 * injuryStats.ts
 * Pure maths for the injuries pages, from squad players that carry an injuries list. rowsOf() makes one
 * row per injury: player, team, sport, type, date reported, date returned (null while out), days out
 * (to the return date, or to today while still out) and whether it is open. Dates are day-only. The
 * data is what clubs report, so it is not complete. tally(), avgDays() (returned injuries only, from
 * min cases), bins() (how long returned injuries took) and perMonth() (reports per month).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { daysBetween } from './coachStats'

const day = (v: unknown) => String(v ?? '').slice(0, 10)
export type Inj = {
  id: string
  player: string
  team: string
  sport: string
  sportSlug: string
  type: string
  reported: string
  returned: string | null
  days: number
  open: boolean
}

export function rowsOf(players: any[], today: string): Inj[] {
  const out: Inj[] = []
  for (const p of players) {
    const t = p.team && typeof p.team === 'object' ? p.team : null
    if (!t) continue
    const s = t.sport && typeof t.sport === 'object' ? t.sport : null
    for (const [n, i] of (p.injuries ?? []).entries()) {
      const rep = day(i.reportedOn)
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rep)) continue
      const ret = i.returnedOn ? day(i.returnedOn) : null
      out.push({
        id: `${p.id}-${n}`,
        player: String(p.name),
        team: String(t.displayName || t.name),
        sport: String(s?.name ?? ''),
        sportSlug: String(s?.slug ?? ''),
        type: i.type && typeof i.type === 'object' ? String(i.type.name) : 'Type not set',
        reported: rep,
        returned: ret,
        days: Math.max(0, daysBetween(rep, ret ?? today)),
        open: !ret,
      })
    }
  }
  return out
}

export function tally(rows: Inj[], key: (r: Inj) => string) {
  const m = new Map<string, number>()
  for (const r of rows) m.set(key(r), (m.get(key(r)) ?? 0) + 1)
  return [...m.entries()]
    .map(([label, n]) => ({ label, n }))
    .sort((a, b) => b.n - a.n || a.label.localeCompare(b.label))
}

export function avgDays(rows: Inj[], min = 2) {
  const by = new Map<string, number[]>()
  for (const r of rows.filter((x) => !x.open)) by.set(r.type, [...(by.get(r.type) ?? []), r.days])
  return [...by.entries()]
    .filter(([, d]) => d.length >= min)
    .map(([label, d]) => ({
      label,
      avg: Math.round(d.reduce((a, b) => a + b, 0) / d.length),
      n: d.length,
    }))
    .sort((a, b) => b.avg - a.avg)
}

const BINS: [string, number, number][] = [
  ['Up to a week', 0, 7],
  ['8 to 14 days', 8, 14],
  ['15 to 30 days', 15, 30],
  ['1 to 2 months', 31, 60],
  ['2 to 3 months', 61, 90],
  ['Over 3 months', 91, 99999],
]
export const bins = (rows: Inj[]) =>
  BINS.map(([label, a, b]) => ({
    label,
    value: rows.filter((r) => !r.open && r.days >= a && r.days <= b).length,
  }))
export const perMonth = (rows: Inj[]) =>
  tally(rows, (r) => r.reported.slice(0, 7)).sort((a, b) => a.label.localeCompare(b.label))
