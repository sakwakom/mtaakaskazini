/**
 * gateStats.ts
 * Pure maths (no database) for the Gate collection tracker, from matches of ONE competition. rowsOf()
 * keeps home, non-neutral, non-postponed matches: team, date, whether entry was free, the regular,
 * VIP and VVIP prices, the lowest price, the gate collection (when the club reported it) and the
 * tickets recorded (total attendance, else the sum of the tier "attended" figures). priceStats() gives
 * the highest, lowest, most common (ties go to the lower price) and median regular price; free-entry
 * matches are left out of prices. teamPrices() gives each team's range. teamLine() and topLines() give
 * regular price over a season (a free match is 0). freeBoard() lists each team's home matches as
 * free or paid, most free first. reported() totals collections teams reported; estimated() is the
 * LOWEST ticket price times the tickets recorded, for finished matches with no reported collection.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })

export type GRow = {
  team: string
  teamKey: string
  away: string
  date: string
  ms: number
  round: string
  free: boolean
  regular: number | null
  lowest: number | null
  collection: number | null
  tickets: number | null
  played: boolean
}

export function rowsOf(matches: any[]): GRow[] {
  const out: GRow[] = []
  for (const m of matches) {
    if (m.hidden === true || m.status === 'postponed' || m.isNeutral === true || !m.kickoff)
      continue
    const ht = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam : null
    const at = m.awayTeam && typeof m.awayTeam === 'object' ? m.awayTeam : null
    const team = clean(ht?.displayName || ht?.name || m.home)
    if (!team) continue
    const tiers = ['regular', 'vip', 'vvip'].map((k) => m[k])
    const prices = tiers.map((t) => num(t?.price)).filter((v): v is number => v !== null && v > 0)
    const attended = tiers.map((t) => num(t?.attended) ?? 0).reduce((a, b) => a + b, 0)
    out.push({
      team,
      teamKey: team.toLowerCase(),
      away: clean(at?.displayName || at?.name || m.away),
      date: day(m.kickoff),
      ms: Date.parse(m.kickoff),
      round: clean(m.round),
      free: m.freeEntry === true,
      regular: num(m.regular?.price),
      lowest: prices.length ? Math.min(...prices) : null,
      collection: num(m.gateCollection),
      tickets: num(m.totalAttendance) ?? (attended > 0 ? attended : null),
      played: m.status === 'finished',
    })
  }
  return out
}

export function priceStats(rows: GRow[]) {
  const v = rows
    .filter((r) => !r.free && r.regular !== null && r.regular > 0)
    .map((r) => r.regular as number)
    .sort((a, b) => a - b)
  if (!v.length) return null
  const freq = new Map<number, number>()
  for (const p of v) freq.set(p, (freq.get(p) ?? 0) + 1)
  let mode = v[0],
    best = 0
  for (const [p, n] of freq)
    if (n > best || (n === best && p < mode)) {
      mode = p
      best = n
    }
  const mid = Math.floor(v.length / 2)
  return {
    min: v[0],
    max: v[v.length - 1],
    mode,
    modeN: best,
    median: v.length % 2 ? v[mid] : Math.round((v[mid - 1] + v[mid]) / 2),
    n: v.length,
    freq,
  }
}

export function priceDonut(rows: GRow[], top = 6) {
  const s = priceStats(rows)
  if (!s) return []
  const all = [...s.freq.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])
  const head = all
    .slice(0, top)
    .map(([p, n]) => ({ label: `KES ${p.toLocaleString('en-US')}`, value: n }))
  const rest = all.slice(top).reduce((n, [, c]) => n + c, 0)
  return rest ? [...head, { label: 'Other prices', value: rest }] : head
}

export function teamPrices(rows: GRow[]) {
  const by = new Map<string, GRow[]>()
  for (const r of rows) by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const paid = list.filter((r) => !r.free && r.regular !== null && r.regular > 0)
      const s = priceStats(list)
      return {
        team: list[0].team,
        n: list.length,
        free: list.filter((r) => r.free).length,
        min: s?.min ?? null,
        max: s?.max ?? null,
        mode: s?.mode ?? null,
        avg: paid.length
          ? Math.round(paid.reduce((a, r) => a + (r.regular as number), 0) / paid.length)
          : null,
      }
    })
    .sort((a, b) => (b.max ?? 0) - (a.max ?? 0) || a.team.localeCompare(b.team))
}

const val = (r: GRow) => (r.free ? 0 : r.regular)
export function teamLine(rows: GRow[], key: string) {
  const list = rows.filter((r) => r.teamKey === key).sort((a, b) => a.ms - b.ms)
  return {
    x: list.map((r) => r.date),
    values: list.map(val),
    notes: list.map((r) => `v ${r.away}${r.free ? ' \u00B7 Free entry' : ''}`),
  }
}
export function topLines(rows: GRow[], n = 5, cap = 30) {
  const by = new Map<string, GRow[]>()
  for (const r of rows) by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  const teams = [...by.values()]
    .sort((a, b) => b.length - a.length || a[0].team.localeCompare(b[0].team))
    .slice(0, n)
  const len = Math.min(cap, Math.max(0, ...teams.map((t) => t.length)))
  return {
    x: Array.from({ length: len }, (_, i) => `Match ${i + 1}`),
    series: teams.map((t) => {
      const s = [...t].sort((a, b) => a.ms - b.ms)
      return {
        name: s[0].team,
        values: Array.from({ length: len }, (_, i) => (s[i] ? val(s[i]) : null)),
      }
    }),
  }
}

export function freeBoard(rows: GRow[]) {
  const by = new Map<string, GRow[]>()
  for (const r of rows) by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const s = [...list].sort((a, b) => a.ms - b.ms)
      return {
        team: s[0].team,
        free: s.filter((r) => r.free).length,
        dots: s.map((r) => ({
          free: r.free,
          label: `${r.date} v ${r.away}${r.free ? ' \u00B7 free entry' : r.regular ? ` \u00B7 regular KES ${r.regular.toLocaleString('en-US')}` : ''}`,
        })),
      }
    })
    .sort((a, b) => b.free - a.free || a.team.localeCompare(b.team))
}

export function reported(rows: GRow[]) {
  const by = new Map<string, GRow[]>()
  for (const r of rows.filter((x) => x.played && x.collection !== null))
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  return [...by.values()]
    .map((list) => {
      const total = list.reduce((a, r) => a + (r.collection as number), 0)
      return {
        team: list[0].team,
        n: list.length,
        total,
        avg: Math.round(total / list.length),
        max: Math.max(...list.map((r) => r.collection as number)),
        list,
      }
    })
    .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team))
}

export function estimated(rows: GRow[]) {
  const by = new Map<string, GRow[]>()
  for (const r of rows.filter(
    (x) =>
      x.played &&
      !x.free &&
      x.collection === null &&
      x.tickets !== null &&
      x.tickets > 0 &&
      x.lowest !== null,
  ))
    by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  return [...by.values()]
    .map((list) => ({
      team: list[0].team,
      n: list.length,
      tickets: list.reduce((a, r) => a + (r.tickets as number), 0),
      lowest: Math.min(...list.map((r) => r.lowest as number)),
      total: list.reduce((a, r) => a + (r.tickets as number) * (r.lowest as number), 0),
    }))
    .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team))
}

export function cumulative(rows: GRow[], n = 5, cap = 30) {
  const top = reported(rows).slice(0, n)
  const len = Math.min(cap, Math.max(0, ...top.map((t) => t.list.length)))
  return {
    x: Array.from({ length: len }, (_, i) => `Match ${i + 1}`),
    series: top.map((t) => {
      let run = 0
      const s = [...t.list].sort((a, b) => a.ms - b.ms)
      return {
        name: t.team,
        values: Array.from({ length: len }, (_, i) =>
          s[i] ? (run += s[i].collection as number) : null,
        ),
      }
    }),
  }
}
