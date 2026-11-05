/**
 * gateStats.ts
 * Pure maths (no database) for the Gate collection tracker, from matches of ONE competition. rowsOf()
 * keeps home, non-neutral, non-postponed matches: team, date, free entry, the regular, VIP and VVIP
 * prices, the lowest price, the gate collection (when reported) and the tickets sold (a tickets-sold
 * field if the match has one, else the tier sold figures, else total attendance, else the tier
 * attended figures). priceStats() gives highest, lowest, most common (ties go to the lower price) and
 * median for one tier, with the clubs that charged the highest and lowest. teamTiers() gives each
 * team's range for each tier (null when it has none). allLines() gives every team's price by date or
 * match by match (a free match is 0). cumulative() gives every reporting team's running collection.
 * estimated() is, for PAID matches with no reported collection, the match's LOWEST ticket price times
 * the tickets sold, a floor; estimateGaps() counts what could not be estimated and why.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .replace(/\s+/g, ' ')
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
export type Tier = 'regular' | 'vip' | 'vvip'

export type GRow = {
  team: string
  teamKey: string
  away: string
  date: string
  ms: number
  round: string
  free: boolean
  regular: number | null
  vip: number | null
  vvip: number | null
  lowest: number | null
  collection: number | null
  tickets: number | null
  played: boolean
}

function ticketsOf(m: any, tiers: any[]): number | null {
  for (const k of ['ticketsSold', 'totalTicketsSold', 'ticketsSoldTotal', 'soldTotal']) {
    const v = num(m[k])
    if (v !== null && v > 0) return v
  }
  const sold = tiers.map((t) => num(t?.sold) ?? num(t?.ticketsSold) ?? 0).reduce((a, b) => a + b, 0)
  if (sold > 0) return sold
  const att = num(m.totalAttendance)
  if (att !== null && att > 0) return att
  const attended = tiers.map((t) => num(t?.attended) ?? 0).reduce((a, b) => a + b, 0)
  return attended > 0 ? attended : null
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
    const tiers = [m.regular, m.vip, m.vvip]
    const prices = tiers.map((t) => num(t?.price)).filter((v): v is number => v !== null && v > 0)
    out.push({
      team,
      teamKey: team.toLowerCase(),
      away: clean(at?.displayName || at?.name || m.away),
      date: day(m.kickoff),
      ms: Date.parse(m.kickoff),
      round: clean(m.round),
      free: m.freeEntry === true,
      regular: num(m.regular?.price),
      vip: num(m.vip?.price),
      vvip: num(m.vvip?.price),
      lowest: prices.length ? Math.min(...prices) : null,
      collection: num(m.gateCollection),
      tickets: ticketsOf(m, tiers),
      played: m.status === 'finished',
    })
  }
  return out
}

export function priceStats(rows: GRow[], tier: Tier = 'regular') {
  const hit = rows.filter((r) => !r.free && (r[tier] ?? 0) > 0)
  const v = hit.map((r) => r[tier] as number).sort((a, b) => a - b)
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
  const at = (p: number) => [...new Set(hit.filter((r) => r[tier] === p).map((r) => r.team))]
  return {
    min: v[0],
    max: v[v.length - 1],
    mode,
    modeN: best,
    median: v.length % 2 ? v[mid] : Math.round((v[mid - 1] + v[mid]) / 2),
    n: v.length,
    freq,
    minTeams: at(v[0]),
    maxTeams: at(v[v.length - 1]),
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

const byTeam = (rows: GRow[]) => {
  const by = new Map<string, GRow[]>()
  for (const r of rows) by.set(r.teamKey, [...(by.get(r.teamKey) ?? []), r])
  return [...by.values()]
}

export function teamTiers(rows: GRow[]) {
  const one = (list: GRow[], t: Tier) => {
    const s = priceStats(list, t)
    return s ? { min: s.min, max: s.max, mode: s.mode, n: s.n } : null
  }
  return byTeam(rows)
    .map((l) => ({
      team: l[0].team,
      regular: one(l, 'regular'),
      vip: one(l, 'vip'),
      vvip: one(l, 'vvip'),
    }))
    .sort((a, b) => (b.regular?.max ?? 0) - (a.regular?.max ?? 0) || a.team.localeCompare(b.team))
}

export function teamPrices(rows: GRow[]) {
  return byTeam(rows)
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
export type Line = {
  name: string
  values: (number | null)[]
  notes: (string | undefined)[]
  score: number
}

/** Every team's regular price (a free match is 0), on one shared date axis or home match by home match. */
export function allLines(
  rows: GRow[],
  by: 'date' | 'match',
  cap = 60,
): { x: string[]; series: Line[] } {
  const teams = byTeam(rows).map((l) => [...l].sort((a, b) => a.ms - b.ms))
  const score = (l: GRow[]) => {
    const p = l.filter((r) => !r.free && r.regular)
    return p.length ? p.reduce((a, r) => a + (r.regular as number), 0) / p.length : 0
  }
  const note = (r: GRow) => `v ${r.away}${r.free ? ' · free entry' : ''}`
  if (by === 'date') {
    const x = [...new Set(rows.map((r) => r.date))].sort()
    return {
      x,
      series: teams.map((l) => {
        const values: (number | null)[] = x.map(() => null)
        const notes: (string | undefined)[] = x.map(() => undefined)
        for (const r of l) {
          const i = x.indexOf(r.date)
          values[i] = val(r)
          notes[i] = note(r)
        }
        return { name: l[0].team, values, notes, score: score(l) }
      }),
    }
  }
  const len = Math.min(cap, Math.max(0, ...teams.map((l) => l.length)))
  return {
    x: Array.from({ length: len }, (_, i) => `Home match ${i + 1}`),
    series: teams.map((l) => ({
      name: l[0].team,
      values: Array.from({ length: len }, (_, i) => (l[i] ? val(l[i]) : null)),
      notes: Array.from({ length: len }, (_, i) => (l[i] ? note(l[i]) : undefined)),
      score: score(l),
    })),
  }
}

export function freeBoard(rows: GRow[]) {
  return byTeam(rows)
    .map((list) => {
      const s = [...list].sort((a, b) => a.ms - b.ms)
      return {
        team: s[0].team,
        free: s.filter((r) => r.free).length,
        dots: s.map((r) => ({
          free: r.free,
          label: `${r.date} v ${r.away}${r.free ? ' · free entry' : r.regular ? ` · regular KES ${r.regular.toLocaleString('en-US')}` : ''}`,
        })),
      }
    })
    .sort((a, b) => b.free - a.free || a.team.localeCompare(b.team))
}

export function reported(rows: GRow[]) {
  return byTeam(rows.filter((x) => x.played && x.collection !== null))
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

/** Running total of reported collections for EVERY reporting team, match by match (a line stops after its last match). */
export function cumulative(rows: GRow[], cap = 60): { x: string[]; series: Line[] } {
  const rep = reported(rows)
  const len = Math.min(cap, Math.max(0, ...rep.map((t) => t.list.length)))
  return {
    x: Array.from({ length: len }, (_, i) => `Match ${i + 1}`),
    series: rep.map((t) => {
      let run = 0
      const s = [...t.list].sort((a, b) => a.ms - b.ms)
      return {
        name: t.team,
        score: t.total,
        values: Array.from({ length: len }, (_, i) =>
          s[i] ? (run += s[i].collection as number) : null,
        ),
        notes: Array.from({ length: len }, (_, i) =>
          s[i] ? `v ${s[i].away} · ${s[i].collection!.toLocaleString('en-US')}` : undefined,
        ),
      }
    }),
  }
}

const paidNoCollection = (rows: GRow[]) => rows.filter((r) => !r.free && r.collection === null)

/** Paid matches with no reported collection: the match's LOWEST ticket price times the tickets sold. */
export function estimated(rows: GRow[]) {
  return byTeam(paidNoCollection(rows).filter((r) => (r.tickets ?? 0) > 0 && (r.lowest ?? 0) > 0))
    .map((list) => ({
      team: list[0].team,
      n: list.length,
      tickets: list.reduce((a, r) => a + (r.tickets as number), 0),
      lowest: Math.min(...list.map((r) => r.lowest as number)),
      total: list.reduce((a, r) => a + (r.tickets as number) * (r.lowest as number), 0),
    }))
    .sort((a, b) => b.total - a.total || a.team.localeCompare(b.team))
}

export function estimateGaps(rows: GRow[]) {
  const p = paidNoCollection(rows)
  return {
    paid: p.length,
    noTickets: p.filter((r) => !(r.tickets ?? 0)).length,
    noPrice: p.filter((r) => !(r.lowest ?? 0)).length,
  }
}
