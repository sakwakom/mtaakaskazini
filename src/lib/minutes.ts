/**
 * minutes.ts
 * Pure maths for playing minutes and substitutions, from finished matches and their line-ups. A starter
 * (goalkeeper, starting players, players 12 to 15) plays from minute 0 to the end of the match, or to the
 * minute they are subbed off or sent off (red or second yellow). A substitute plays from the minute of
 * the substitution event (playerRef comes on, offRef goes off). A bench player who never comes on is not
 * counted. Match length comes from the line-up format (football 90, rugby 15s 80, rugby 7s 14, basketball
 * 48, hockey 70) or the latest event minute if later. A goal by a player after he came on counts toward
 * his impact. A match with no line-up for a side is skipped. tinkering() counts, for each team, how many
 * players in the starting side were not in the previous match's starting side.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const idOf = (v: any): any => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const asList = (v: any): any[] =>
  Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []
const ids = (rows: any) =>
  asList(rows)
    .map((r) => idOf(r?.player))
    .filter(Boolean)
    .map(String)
const LEN: Record<string, number> = {
  'football-11': 90,
  'football-5': 40,
  'rugby-15': 80,
  'rugby-7': 14,
  basketball: 48,
  hockey: 70,
}

export type PM = {
  id: string
  minutes: number
  apps: number
  starts: number
  on: number
  off: number
  goals: number
  impact: number
}

export function playerMinutes(matches: any[], lineups: any[]) {
  const byKey = new Map<string, any>()
  for (const l of lineups) byKey.set(`${idOf(l.match)}|${l.side}`, l)
  const out = new Map<string, PM>()
  const get = (id: string) => {
    let r = out.get(id)
    if (!r) {
      r = { id, minutes: 0, apps: 0, starts: 0, on: 0, off: 0, goals: 0, impact: 0 }
      out.set(id, r)
    }
    return r
  }
  let used = 0,
    drafts = 0
  for (const m of matches) {
    if (m.status !== 'finished') continue
    const evs = asList(m.events)
    const maxMin = Math.max(0, ...evs.map((e) => (typeof e.minute === 'number' ? e.minute : 0)))
    for (const side of ['home', 'away']) {
      const l = byKey.get(`${m.id}|${side}`)
      if (!l) continue
      used++
      if (!l.complete) drafts++
      const len = Math.max(LEN[l.format] ?? 90, maxMin)
      const span = new Map<string, { s: number; e: number; onAt: number | null }>()
      for (const id of [idOf(l.goalkeeper), ...ids(l.starting), ...ids(l.startingMore)]
        .filter(Boolean)
        .map(String))
        span.set(id, { s: 0, e: len, onAt: null })
      const mine = evs
        .filter((e) => e.team === side)
        .sort((a, b) => (a.minute ?? 0) - (b.minute ?? 0))
      for (const e of mine) {
        const t = typeof e.minute === 'number' ? e.minute : len
        if (e.type === 'sub') {
          const off = String(idOf(e.offRef) ?? ''),
            on = String(idOf(e.playerRef) ?? '')
          const o = span.get(off)
          if (o && o.e === len) {
            o.e = t
            get(off).off++
          }
          if (on && !span.has(on)) {
            span.set(on, { s: t, e: len, onAt: t })
            get(on).on++
          }
        } else if (e.type === 'red' || e.type === 'second-yellow') {
          const p = span.get(String(idOf(e.playerRef)))
          if (p) p.e = Math.min(p.e, t)
        }
      }
      for (const [id, sp] of span) {
        const r = get(id)
        r.apps++
        if (sp.onAt === null && sp.s === 0) r.starts++
        r.minutes += Math.max(0, sp.e - sp.s)
        if (sp.onAt !== null) {
          const g = evs.filter(
            (e) =>
              (e.type === 'goal' || e.type === 'penalty') &&
              String(idOf(e.playerRef)) === id &&
              (e.minute ?? 0) >= (sp.onAt as number),
          ).length
          if (g > 0) {
            r.goals += g
            r.impact++
          }
        }
      }
    }
  }
  return { players: out, used, drafts }
}

export function tinkering(matches: any[], lineups: any[]) {
  const byMatch = new Map<string, any>(matches.map((m) => [String(m.id), m]))
  const teams = new Map<string, { team: string; seq: { ms: number; xi: Set<string> }[] }>()
  for (const l of lineups) {
    const m = byMatch.get(String(idOf(l.match)))
    if (!m || m.status !== 'finished') continue
    const name = String(l.side === 'away' ? m.away : m.home).trim()
    const t = teams.get(name.toLowerCase()) ?? { team: name, seq: [] }
    t.seq.push({
      ms: Date.parse(m.kickoff),
      xi: new Set(
        [idOf(l.goalkeeper), ...ids(l.starting), ...ids(l.startingMore)]
          .filter(Boolean)
          .map(String),
      ),
    })
    teams.set(name.toLowerCase(), t)
  }
  return [...teams.values()]
    .filter((t) => t.seq.length >= 2)
    .map((t) => {
      const s = [...t.seq].sort((a, b) => a.ms - b.ms)
      let total = 0,
        unchanged = 0
      for (let i = 1; i < s.length; i++) {
        const c = [...s[i].xi].filter((p) => !s[i - 1].xi.has(p)).length
        total += c
        if (c === 0) unchanged++
      }
      return {
        team: t.team,
        lineups: s.length,
        total,
        avg: Math.round((total / (s.length - 1)) * 10) / 10,
        unchanged,
      }
    })
    .sort((a, b) => b.avg - a.avg || a.team.localeCompare(b.team))
}
