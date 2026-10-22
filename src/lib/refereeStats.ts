/**
 * refereeStats.ts
 * Pure referee tracking maths (no database), so pages, charts and a later CSV export can all use
 * the same functions. refereeStats() totals, per referee: matches officiated (once per match, any
 * role), matches per role, matches in men's and women's games, and, for matches as centre referee,
 * yellow cards, second yellows, straight reds, penalties awarded (scored or missed), goals and the
 * home win / draw / away win split. genderSummary() groups referees by gender. roleByGender()
 * counts, for each role, how many appointments went to male, female and gender-not-set referees.
 * crewMatches() / crewCounts() classify GAMES by the gender of their officials (female centre
 * referee, at least one female official, all-female crew, mixed crew...) and count them.
 * teamsOfReferee() lists the teams one referee has officiated with their record and cards in those
 * matches. stadiumsOfReferee() lists the grounds they worked at. monthlyCards() gives one
 * referee's cards per month. A match's gender is its home team's gender, else its competition's
 * gender. Cards and penalties come from the match events entered by staff and count for the centre
 * referee only. Referee gender is entered by hand.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
export type RefGender = 'male' | 'female'
export type MatchGender = 'men' | 'women' | 'mixed'

export type RefRow = {
  id: number
  name: string
  gender: RefGender | null
  county: string
  matches: number // once per match, any role
  centre: number // matches as centre referee
  roles: Record<string, number> // matches per role (cr, ar1, ar2, mc, rr, fourth, var, avar)
  menMatches: number
  womenMatches: number
  otherMatches: number // mixed, or gender not set
  yellow: number
  secondYellow: number
  red: number // straight red cards
  penalties: number // awarded: scored + missed
  penaltiesMissed: number
  scoredCentre: number // centre matches that have a score
  goals: number // goals in those matches
  homeWins: number
  draws: number
  awayWins: number
}

const count = (events: any[], types: string[]) =>
  events.filter((e) => types.includes(e.type)).length

export const teamKey = (name: unknown) =>
  String(name ?? '')
    .trim()
    .toLowerCase()
export const involvesTeam = (m: any, key: string) =>
  teamKey(m.home) === key || teamKey(m.away) === key
export const cardsOf = (r: { yellow: number; secondYellow: number; red: number }) =>
  r.yellow + r.secondYellow + r.red

/** Home team's gender first, then the competition's. Null when neither is set. */
export function matchGender(m: any): MatchGender | null {
  const t = m.homeTeam && typeof m.homeTeam === 'object' ? m.homeTeam.gender : null
  if (t === 'men' || t === 'women') return t
  const c = m.competition && typeof m.competition === 'object' ? m.competition.gender : null
  return c === 'men' || c === 'women' || c === 'mixed' ? c : null
}

const blank = (p: any): RefRow => ({
  id: p.id,
  name: p.name,
  gender: p.gender === 'male' || p.gender === 'female' ? p.gender : null,
  county: String(p.county ?? '').trim(),
  matches: 0,
  centre: 0,
  roles: {},
  menMatches: 0,
  womenMatches: 0,
  otherMatches: 0,
  yellow: 0,
  secondYellow: 0,
  red: 0,
  penalties: 0,
  penaltiesMissed: 0,
  scoredCentre: 0,
  goals: 0,
  homeWins: 0,
  draws: 0,
  awayWins: 0,
})

export function refereeStats(matches: any[]): RefRow[] {
  const map = new Map<number, RefRow>()
  for (const m of matches) {
    const ev: any[] = m.events ?? []
    const yellow = count(ev, ['yellow'])
    const second = count(ev, ['second-yellow'])
    const red = count(ev, ['red'])
    const pens = count(ev, ['penalty', 'penalty-missed'])
    const missed = count(ev, ['penalty-missed'])
    const mg = matchGender(m)
    const h = m.homeScore
    const a = m.awayScore
    const scored = typeof h === 'number' && typeof a === 'number'
    const seen = new Set<number>()
    const seenCentre = new Set<number>()
    const seenRole = new Set<string>()
    for (const o of m.officials ?? []) {
      const p = o.person
      if (!p || typeof p !== 'object') continue
      const r = map.get(p.id) ?? blank(p)
      if (!seen.has(p.id)) {
        seen.add(p.id)
        r.matches++
        if (mg === 'men') r.menMatches++
        else if (mg === 'women') r.womenMatches++
        else r.otherMatches++
      }
      const roleKey = `${p.id}:${o.role}`
      if (o.role && !seenRole.has(roleKey)) {
        seenRole.add(roleKey)
        r.roles[o.role] = (r.roles[o.role] ?? 0) + 1
      }
      if (o.role === 'cr' && !seenCentre.has(p.id)) {
        seenCentre.add(p.id)
        r.centre++
        r.yellow += yellow
        r.secondYellow += second
        r.red += red
        r.penalties += pens
        r.penaltiesMissed += missed
        if (scored) {
          r.scoredCentre++
          r.goals += h + a
          if (h > a) r.homeWins++
          else if (h < a) r.awayWins++
          else r.draws++
        }
      }
      map.set(p.id, r)
    }
  }
  return [...map.values()].sort((x, y) => y.matches - x.matches || x.name.localeCompare(y.name))
}

export type GenderRow = {
  gender: RefGender | null
  referees: number
  appointments: number // each referee counted once per match, so a match counts for every official
  men: number
  women: number
  other: number
  centre: number
  yellow: number
  secondYellow: number
  red: number
  penalties: number
}

export function genderSummary(rows: RefRow[]): GenderRow[] {
  const map = new Map<string, GenderRow>()
  for (const r of rows) {
    const k = r.gender ?? 'unset'
    const g = map.get(k) ?? {
      gender: r.gender,
      referees: 0,
      appointments: 0,
      men: 0,
      women: 0,
      other: 0,
      centre: 0,
      yellow: 0,
      secondYellow: 0,
      red: 0,
      penalties: 0,
    }
    g.referees++
    g.appointments += r.matches
    g.men += r.menMatches
    g.women += r.womenMatches
    g.other += r.otherMatches
    g.centre += r.centre
    g.yellow += r.yellow
    g.secondYellow += r.secondYellow
    g.red += r.red
    g.penalties += r.penalties
    map.set(k, g)
  }
  return ['male', 'female', 'unset'].flatMap((k) => (map.has(k) ? [map.get(k)!] : []))
}

export type RoleGenderRow = {
  role: string // official role code: cr, ar1, ar2, mc, rr, fourth, var, avar
  male: number
  female: number
  unset: number // referees whose gender has not been entered
  total: number
}

/**
 * For each role, how many appointments went to male, female and gender-not-set referees. The order
 * is not fixed: the page sorts it.
 */
export function roleByGender(rows: RefRow[]): RoleGenderRow[] {
  const map = new Map<string, RoleGenderRow>()
  for (const r of rows) {
    for (const [role, n] of Object.entries(r.roles)) {
      const x = map.get(role) ?? { role, male: 0, female: 0, unset: 0, total: 0 }
      if (r.gender === 'male') x.male += n
      else if (r.gender === 'female') x.female += n
      else x.unset += n
      x.total += n
      map.set(role, x)
    }
  }
  return [...map.values()]
}

// ---- games classified by the gender of their officials ----

export type CrewKind =
  | 'female-cr'
  | 'male-cr'
  | 'any-female'
  | 'any-male'
  | 'all-female'
  | 'all-male'
  | 'mixed'

export const CREW_FILTERS: { value: CrewKind; label: string }[] = [
  { value: 'female-cr', label: 'Female centre referee' },
  { value: 'male-cr', label: 'Male centre referee' },
  { value: 'any-female', label: 'At least one female official' },
  { value: 'any-male', label: 'At least one male official' },
  { value: 'all-female', label: 'All officials female' },
  { value: 'all-male', label: 'All officials male' },
  { value: 'mixed', label: 'Mixed crew (male and female)' },
]

const genderOf = (p: any): RefGender | null =>
  p?.gender === 'male' || p?.gender === 'female' ? p.gender : null

/** The officials of one match, counted by gender. Only people who were picked are counted. */
export function crewFacts(m: any) {
  const offs = (m.officials ?? []).filter((o: any) => o.person && typeof o.person === 'object')
  const genders: (RefGender | null)[] = offs.map((o: any) => genderOf(o.person))
  const cr = offs.find((o: any) => o.role === 'cr')
  return {
    count: offs.length,
    hasCr: Boolean(cr),
    crGender: cr ? genderOf(cr.person) : null,
    female: genders.filter((g) => g === 'female').length,
    male: genders.filter((g) => g === 'male').length,
    unset: genders.filter((g) => g === null).length,
  }
}

export function crewMatches(m: any, kind: CrewKind): boolean {
  const f = crewFacts(m)
  if (!f.count) return false
  switch (kind) {
    case 'female-cr':
      return f.crGender === 'female'
    case 'male-cr':
      return f.crGender === 'male'
    case 'any-female':
      return f.female > 0
    case 'any-male':
      return f.male > 0
    case 'all-female':
      return f.female === f.count
    case 'all-male':
      return f.male === f.count
    case 'mixed':
      return f.female > 0 && f.male > 0
  }
}

/** How many of these games fall in each crew type, plus the data gaps that limit the counts. */
export function crewCounts(matches: any[]) {
  const facts = matches.map(crewFacts)
  return {
    rows: CREW_FILTERS.map((c) => ({
      ...c,
      games: matches.filter((m) => crewMatches(m, c.value)).length,
    })),
    total: facts.filter((f) => f.count > 0).length, // games with any official entered
    unsetGames: facts.filter((f) => f.unset > 0).length, // an official has no gender set
    noCrGames: facts.filter((f) => f.count > 0 && !f.hasCr).length, // no centre referee entered
  }
}

export type TeamRow = {
  key: string
  name: string
  matches: number // any role
  home: number
  away: number
  centre: number // matches as centre referee
  won: number // record and cards below: centre referee matches only
  drawn: number
  lost: number
  yellow: number
  secondYellow: number
  red: number
}

/** Every team one referee has officiated (home or away), most often first. */
export function teamsOfReferee(matches: any[], refereeId: number): TeamRow[] {
  const map = new Map<string, TeamRow>()
  for (const m of matches) {
    const mineOff = (m.officials ?? []).filter(
      (o: any) => o.person && typeof o.person === 'object' && o.person.id === refereeId,
    )
    if (!mineOff.length) continue
    const isCentre = mineOff.some((o: any) => o.role === 'cr')
    const ev: any[] = m.events ?? []
    const h = m.homeScore
    const a = m.awayScore
    const scored = typeof h === 'number' && typeof a === 'number'
    for (const side of ['home', 'away'] as const) {
      const name = String(m[side] ?? '').trim()
      const key = teamKey(name)
      if (!key) continue
      const t = map.get(key) ?? {
        key,
        name,
        matches: 0,
        home: 0,
        away: 0,
        centre: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        yellow: 0,
        secondYellow: 0,
        red: 0,
      }
      t.matches++
      if (side === 'home') t.home++
      else t.away++
      if (isCentre) {
        t.centre++
        if (scored) {
          const diff = side === 'home' ? h - a : a - h
          if (diff > 0) t.won++
          else if (diff < 0) t.lost++
          else t.drawn++
        }
        const own = ev.filter((e) => e.team === side)
        t.yellow += count(own, ['yellow'])
        t.secondYellow += count(own, ['second-yellow'])
        t.red += count(own, ['red'])
      }
      map.set(key, t)
    }
  }
  return [...map.values()].sort((x, y) => y.matches - x.matches || x.name.localeCompare(y.name))
}

/** The grounds one referee has worked at (any role), most often first. */
export function stadiumsOfReferee(
  matches: any[],
  refereeId: number,
): { name: string; matches: number }[] {
  const map = new Map<string, number>()
  for (const m of matches) {
    const worked = (m.officials ?? []).some(
      (o: any) => o.person && typeof o.person === 'object' && o.person.id === refereeId,
    )
    if (!worked) continue
    const name =
      m.stadium && typeof m.stadium === 'object'
        ? String(m.stadium.name ?? '').trim()
        : String(m.venue ?? '').trim()
    if (!name) continue
    map.set(name, (map.get(name) ?? 0) + 1)
  }
  return [...map.entries()]
    .map(([name, n]) => ({ name, matches: n }))
    .sort((x, y) => y.matches - x.matches || x.name.localeCompare(y.name))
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
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([month, cards]) => ({ month, cards }))
}
