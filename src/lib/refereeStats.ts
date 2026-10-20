/**
 * refereeStats.ts
 * Pure referee tracking maths (no database). refereeStats() totals, per referee, the matches
 * officiated (once per match, any role), the matches as centre referee, and, for those centre
 * matches, the yellow cards, red cards (red or second yellow) and penalties (scored or missed).
 * monthlyCards() gives one referee's cards per month over the matches they took as centre referee.
 * Cards and penalties come from the match events entered by staff.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type RefRow = {
  id: number
  name: string
  matches: number
  centre: number
  yellow: number
  red: number
  penalties: number
}

const count = (events: any[], types: string[]) =>
  events.filter((e) => types.includes(e.type)).length

export function refereeStats(matches: any[]): RefRow[] {
  const map = new Map<number, RefRow>()
  for (const m of matches) {
    const ev: any[] = m.events ?? []
    const yellow = count(ev, ['yellow'])
    const red = count(ev, ['red', 'second-yellow'])
    const penalties = count(ev, ['penalty', 'penalty-missed'])
    const seen = new Set<number>()
    for (const o of m.officials ?? []) {
      const p = o.person
      if (!p || typeof p !== 'object') continue
      const r = map.get(p.id) ?? {
        id: p.id,
        name: p.name,
        matches: 0,
        centre: 0,
        yellow: 0,
        red: 0,
        penalties: 0,
      }
      if (!seen.has(p.id)) {
        r.matches++
        seen.add(p.id)
      }
      if (o.role === 'cr') {
        r.centre++
        r.yellow += yellow
        r.red += red
        r.penalties += penalties
      }
      map.set(p.id, r)
    }
  }
  return [...map.values()].sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name))
}

export function monthlyCards(
  matches: any[],
  refereeId: number,
): { month: string; cards: number }[] {
  const months = new Map<string, number>()
  for (const m of matches) {
    if (!(m.officials ?? []).some((o: any) => o.role === 'cr' && o.person?.id === refereeId))
      continue
    const month = new Date(m.kickoff)
      .toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
      .slice(0, 7)
    months.set(
      month,
      (months.get(month) ?? 0) + count(m.events ?? [], ['yellow', 'red', 'second-yellow']),
    )
  }
  return [...months.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, cards]) => ({ month, cards }))
}
