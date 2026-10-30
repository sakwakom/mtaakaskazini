/**
 * coachStats.ts
 * Pure coach tracking maths (no database), so pages, charts and a later CSV export all use the
 * same functions. Dates are day-only, read in Nairobi time (the same way the Coach stints
 * collection checks them), and every length of time is a difference between two calendar days, so
 * it is exact and never affected by clock changes.
 * - A stint occupies the days from its start day up to, but not including, its end day. Days
 *   served = end - start (or today - start while in post), so a same-day handover counts that day
 *   once, for the new coach, and a stint is never shorter than one day.
 * - Months and days are calendar months counted from the start day (a start on the 31st ends the
 *   month on its last day), plus the days left after the last whole month.
 * - A CHANGE is a stint that ended, except a caretaker spell that ended because a permanent coach
 *   arrived ("Interim spell ended"), which is not counted a second time. Dismissed = the changes
 *   whose reason is "dismissed".
 * - A season runs 1 July to 30 June. With a season chosen, changes and dismissals are those dated
 *   in the season, "coaches used" are those in post at some time in it, and "in post" lists coaches
 *   appointed by the end of the season who are still in post today.
 * - Teams, sports and genders come from the team record of each stint; a team with no sport set is
 *   left out when a sport is chosen.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { HEAD_ROLES } from './coachLists'

const FAR = '9999-12-31' // "still in post" when comparing days
const pad = (n: number) => String(n).padStart(2, '0')
const fmt = (y: number, m: number, d: number) => `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`
const utc = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10))
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export const nairobiToday = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })

/** A stored date as a Nairobi day "YYYY-MM-DD", or null. */
export function toDay(v: unknown): string | null {
  if (!v) return null
  const d = new Date(String(v))
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
}

/** Whole days from a to b (b - a). Both are "YYYY-MM-DD". */
export const daysBetween = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 86400000)

export function addDays(day: string, n: number): string {
  const d = new Date(utc(day) + n * 86400000)
  return fmt(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
}

/** Add whole calendar months; the day is clamped to the last day of a shorter month. */
export function addMonths(day: string, n: number): string {
  const y = +day.slice(0, 4)
  const m = +day.slice(5, 7) - 1
  const d = +day.slice(8, 10)
  const t = m + n
  const yy = y + Math.floor(t / 12)
  const mm = ((t % 12) + 12) % 12
  const last = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate()
  return fmt(yy, mm + 1, Math.min(d, last))
}

/** Whole calendar months from start, then the days left to end. 0 and 0 when end is not after start. */
export function span(start: string, end: string): { months: number; days: number } {
  if (end <= start) return { months: 0, days: 0 }
  let months =
    (+end.slice(0, 4) - +start.slice(0, 4)) * 12 + (+end.slice(5, 7) - +start.slice(5, 7))
  if (addMonths(start, months) > end) months--
  return { months, days: daysBetween(addMonths(start, months), end) }
}

export function spanText(start: string, end: string): string {
  const { months, days } = span(start, end)
  const parts: string[] = []
  if (months) parts.push(`${months} month${months === 1 ? '' : 's'}`)
  if (days || !months) parts.push(`${days} day${days === 1 ? '' : 's'}`)
  return parts.join(' ')
}

// ---- seasons: 1 July to 30 June ----
export type Window = { start: string; end: string }

export function seasonOfDay(day: string): string {
  const y = +day.slice(0, 4)
  const start = +day.slice(5, 7) >= 7 ? y : y - 1
  return `${start}/${String((start + 1) % 100).padStart(2, '0')}`
}

export function seasonWindow(label: string): Window | null {
  const m = /^(\d{4})\/(\d{2})$/.exec(label)
  if (!m) return null
  const y = Number(m[1])
  if (Number(m[2]) !== (y + 1) % 100) return null
  return { start: `${y}-07-01`, end: `${y + 1}-06-30` }
}

// ---- stints ----
export type Stint = {
  id: number
  teamId: number
  team: string
  teamGender: 'men' | 'women' | null
  sportId: string | null
  sport: string
  coachId: number
  coach: string
  role: string
  start: string
  end: string | null
  reason: string | null
  note: string
}

export const ROLE_VIEWS = [
  { value: 'head', label: 'Head coaches and caretakers', roles: ['head-coach', 'caretaker'] },
  { value: 'head-coach', label: 'Permanent head coaches only', roles: ['head-coach'] },
  { value: 'assistant', label: 'Assistant coaches', roles: ['assistant'] },
]

export type Scope = {
  roles: string[]
  sportId?: string
  gender?: 'men' | 'women'
  season?: Window
}

const base = (s: Stint, sc: Scope) =>
  sc.roles.includes(s.role) &&
  (!sc.sportId || s.sportId === sc.sportId) &&
  (!sc.gender || s.teamGender === sc.gender)

const countsAsChange = (s: Stint) => s.end !== null && s.reason !== 'interim-ended'
const servesIn = (s: Stint, w: Window) => s.start <= w.end && (s.end ?? FAR) > w.start
const endsIn = (s: Stint, w: Window) => s.end !== null && s.end >= w.start && s.end <= w.end

/** Head coach and caretaker stints at one team must not overlap. Returns a message for each overlap. */
function overlaps(stints: Stint[]): string[] {
  const out: string[] = []
  const byTeam = new Map<number, Stint[]>()
  for (const s of stints)
    if (HEAD_ROLES.includes(s.role)) byTeam.set(s.teamId, [...(byTeam.get(s.teamId) ?? []), s])
  for (const list of byTeam.values()) {
    list.sort(
      (a, b) => a.start.localeCompare(b.start) || (a.end ?? FAR).localeCompare(b.end ?? FAR),
    )
    let prev: Stint | null = null
    for (const s of list) {
      if (prev && s.start < (prev.end ?? FAR))
        out.push(
          `${s.team}: ${prev.coach} (${prev.start} to ${prev.end ?? 'now'}) overlaps ${s.coach} (from ${s.start}).`,
        )
      if (!prev || (s.end ?? FAR) > (prev.end ?? FAR)) prev = s
    }
  }
  return out
}

/** Turns coach-stints documents (read at depth 2) into clean stints, and reports anything wrong. */
export function toStints(docs: any[]): { stints: Stint[]; problems: string[] } {
  const stints: Stint[] = []
  const problems: string[] = []
  for (const d of docs) {
    const t = d.team && typeof d.team === 'object' ? d.team : null
    const c = d.coach && typeof d.coach === 'object' ? d.coach : null
    if (!t || !c) {
      problems.push(`Stint #${d.id} has no team or no coach, so it is left out.`)
      continue
    }
    const start = toDay(d.startDate)
    const end = toDay(d.endDate)
    if (!start) {
      problems.push(`${c.name} at ${t.name}: no start date, so it is left out.`)
      continue
    }
    if (end && end <= start) {
      problems.push(
        `${c.name} at ${t.name}: the end date (${end}) is not after the start date (${start}), so it is left out.`,
      )
      continue
    }
    const sid = idOf(t.sport)
    stints.push({
      id: d.id,
      teamId: t.id,
      team: String(t.name),
      teamGender: t.gender === 'men' || t.gender === 'women' ? t.gender : null,
      sportId: sid != null ? String(sid) : null,
      sport: t.sport && typeof t.sport === 'object' ? String(t.sport.name ?? '') : '',
      coachId: c.id,
      coach: String(c.name),
      role: String(d.role ?? ''),
      start,
      end,
      reason: end ? (d.endReason ?? null) : null,
      note: String(d.note ?? '').trim(),
    })
  }
  problems.push(...overlaps(stints))
  return { stints, problems }
}

/** The seasons from the earliest stint to the current one, newest first. */
export function seasonsOf(stints: Stint[], asOf: string): string[] {
  if (!stints.length) return []
  const first = stints.reduce((m, s) => (s.start < m ? s.start : m), stints[0].start)
  const startYear = (day: string) => +seasonOfDay(day).slice(0, 4)
  const out: string[] = []
  for (let y = startYear(asOf); y >= startYear(first); y--)
    out.push(`${y}/${String((y + 1) % 100).padStart(2, '0')}`)
  return out
}

// ---- tenure rows ----
export type TenureRow = {
  id: number
  teamId: number
  team: string
  sport: string
  coachId: number
  coach: string
  role: string
  start: string
  end: string | null
  reason: string | null
  days: number // days served (to today while in post)
  span: string // the same, in calendar months and days
  inSeason: number | null // days of the stint that fall in the chosen season (up to today)
}

function tenureRow(s: Stint, asOf: string, win?: Window): TenureRow {
  const stop = s.end ?? asOf
  let inSeason: number | null = null
  if (win) {
    const from = s.start > win.start ? s.start : win.start
    const winEnd = addDays(win.end, 1)
    const to = stop < winEnd ? stop : winEnd
    inSeason = Math.max(0, daysBetween(from, to))
  }
  return {
    id: s.id,
    teamId: s.teamId,
    team: s.team,
    sport: s.sport,
    coachId: s.coachId,
    coach: s.coach,
    role: s.role,
    start: s.start,
    end: s.end,
    reason: s.reason,
    days: Math.max(0, daysBetween(s.start, stop)),
    span: spanText(s.start, stop),
    inSeason,
  }
}

export function sortTenure(rows: TenureRow[], order: 'long' | 'short'): TenureRow[] {
  return [...rows].sort(
    (a, b) =>
      (order === 'short' ? a.days - b.days : b.days - a.days) ||
      a.team.localeCompare(b.team) ||
      a.coach.localeCompare(b.coach),
  )
}

/** Coaches in post today. With a season: those appointed by the end of that season. */
export function ongoing(stints: Stint[], sc: Scope, asOf: string): TenureRow[] {
  return stints
    .filter((s) => base(s, sc) && s.end === null && (!sc.season || s.start <= sc.season.end))
    .map((s) => tenureRow(s, asOf, sc.season))
}

/** Dismissed coaches. With a season: those dismissed in that season. */
export function fired(stints: Stint[], sc: Scope, asOf: string): TenureRow[] {
  return stints
    .filter(
      (s) =>
        base(s, sc) &&
        s.end !== null &&
        s.reason === 'dismissed' &&
        (!sc.season || endsIn(s, sc.season)),
    )
    .map((s) => tenureRow(s, asOf, sc.season))
}

/** Every stint of one team, any role, oldest first. */
export function teamHistory(stints: Stint[], teamId: number, asOf: string): TenureRow[] {
  return stints
    .filter((s) => s.teamId === teamId)
    .sort((a, b) => a.start.localeCompare(b.start) || (a.end ?? FAR).localeCompare(b.end ?? FAR))
    .map((s) => tenureRow(s, asOf))
}

// ---- frequency of changes ----
export type ChangeRow = {
  teamId: number
  team: string
  sport: string
  changes: number
  dismissed: number
  coaches: number // distinct coaches in post at some time (in the season, if one is chosen)
  avgDays: number | null // mean days served by the coaches who left
  last: string | null // day of the latest change
}

export function changesByTeam(stints: Stint[], sc: Scope): ChangeRow[] {
  type Acc = {
    teamId: number
    team: string
    sport: string
    changes: number
    dismissed: number
    coaches: Set<number>
    days: number[]
    last: string | null
  }
  const map = new Map<number, Acc>()
  for (const s of stints) {
    if (!base(s, sc)) continue
    const serves = !sc.season || servesIn(s, sc.season)
    const change = countsAsChange(s) && (!sc.season || endsIn(s, sc.season))
    if (!serves && !change) continue
    const a = map.get(s.teamId) ?? {
      teamId: s.teamId,
      team: s.team,
      sport: s.sport,
      changes: 0,
      dismissed: 0,
      coaches: new Set<number>(),
      days: [],
      last: null,
    }
    if (serves) a.coaches.add(s.coachId)
    if (change) {
      const end = s.end as string
      a.changes++
      if (s.reason === 'dismissed') a.dismissed++
      a.days.push(daysBetween(s.start, end))
      if (!a.last || end > a.last) a.last = end
    }
    map.set(s.teamId, a)
  }
  return [...map.values()]
    .filter((a) => a.changes > 0)
    .map((a) => ({
      teamId: a.teamId,
      team: a.team,
      sport: a.sport,
      changes: a.changes,
      dismissed: a.dismissed,
      coaches: a.coaches.size,
      avgDays: a.days.length ? a.days.reduce((p, c) => p + c, 0) / a.days.length : null,
      last: a.last,
    }))
    .sort(
      (a, b) => b.changes - a.changes || b.dismissed - a.dismissed || a.team.localeCompare(b.team),
    )
}

export function scopeSummary(stints: Stint[], sc: Scope) {
  const teams = new Set<number>()
  let inPost = 0
  for (const s of stints) {
    if (!base(s, sc)) continue
    const serves = !sc.season || servesIn(s, sc.season)
    const change = countsAsChange(s) && (!sc.season || endsIn(s, sc.season))
    if (serves || change) teams.add(s.teamId)
    if (s.end === null && (!sc.season || s.start <= sc.season.end)) inPost++
  }
  const rows = changesByTeam(stints, sc)
  return {
    teamsTracked: teams.size,
    teamsChanged: rows.length,
    teamsNoChange: teams.size - rows.length,
    changes: rows.reduce((n, r) => n + r.changes, 0),
    dismissed: rows.reduce((n, r) => n + r.dismissed, 0),
    inPost,
  }
}

/** Why coaches left: every ended stint (interim endings included), by reason. */
export function departuresByReason(stints: Stint[], sc: Scope): { reason: string; n: number }[] {
  const map = new Map<string, number>()
  for (const s of stints) {
    if (!base(s, sc) || s.end === null) continue
    if (sc.season && !endsIn(s, sc.season)) continue
    const k = s.reason ?? 'unknown'
    map.set(k, (map.get(k) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([reason, n]) => ({ reason, n }))
    .sort((a, b) => b.n - a.n || a.reason.localeCompare(b.reason))
}

/** Changes and dismissals per season, oldest first. A season filter is ignored so the trend shows. */
export function changesPerSeason(
  stints: Stint[],
  sc: Scope,
): { season: string; changes: number; dismissed: number }[] {
  const map = new Map<string, { changes: number; dismissed: number }>()
  for (const s of stints) {
    if (!base(s, sc) || !countsAsChange(s)) continue
    const k = seasonOfDay(s.end as string)
    const e = map.get(k) ?? { changes: 0, dismissed: 0 }
    e.changes++
    if (s.reason === 'dismissed') e.dismissed++
    map.set(k, e)
  }
  return [...map.entries()]
    .map(([season, v]) => ({ season, ...v }))
    .sort((a, b) => a.season.localeCompare(b.season))
}

export function stats(days: number[]) {
  if (!days.length) return null
  const a = [...days].sort((x, y) => x - y)
  const n = a.length
  const mid = Math.floor(n / 2)
  return {
    n,
    mean: a.reduce((p, c) => p + c, 0) / n,
    median: n % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2,
    min: a[0],
    max: a[n - 1],
  }
}
