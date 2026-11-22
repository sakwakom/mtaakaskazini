/**
 * seedNationwide.ts - KRU Nationwide League 2026/27 (7 regions, 409 league fixtures from the season PDF).
 *   Dry run : npx payload run scripts/seedNationwide.ts
 *   Apply   : $env:APPLY = '1' ; npx payload run scripts/seedNationwide.ts ; Remove-Item Env:APPLY
 * Needs scripts/nationwideData.json next to this file's folder (run from the project root).
 * Safe to re-run: existing teams, competitions and matches are skipped, and matches that sit on the
 * placeholder ground move to the home team's real ground once you have set it (Stadiums > Home teams).
 *
 * Does, in order:
 *  1. creates missing men's rugby teams (every name is matched exactly, then fuzzily, first; fuzzy matches are printed)
 *  2. creates the placeholder ground "Ground to be confirmed" (inactive) if missing
 *  3. Week 1 poster venues: a home team's poster venue becomes its home ground when a stadium with that name
 *     exists; venues that do not exist are listed at the end for you to add under Stadiums
 *  4. creates the parent "KRU Nationwide League" (inactive) and one competition per region, copied from KRU Championship
 *  5. creates the fixtures: round "Gameweek N" (N = PDF week), 15:00 unless a poster gives a time, ground = the home
 *     team's only home ground, else the placeholder (poster venue text is kept on the match)
 *  6. moves matches off the placeholder where the home team now has one home ground
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from 'node:fs'
import { getPayloadClient } from '../src/lib/articles'

const APPLY = process.env.APPLY === '1'
const SEASON = '2026/27'
const DEFAULT_TIME = '15:00'
const PLACEHOLDER = 'Ground to be confirmed'
const PARENT = 'KRU Nationwide League'

type Fx = { w: number; d: string; h: string; a: string }
const DATA: Record<string, { teams: string[]; fixtures: Fx[] }> = JSON.parse(
  fs.readFileSync('scripts/nationwideData.json', 'utf8'),
)

// Week 1 posters: home team -> [venue, kickoff time]. Kabarak University and Kibabii University are left out
// on purpose (their poster venues look wrong): their matches use the placeholder until you confirm.
const POSTER: Record<string, [string, string?]> = {
  'Sigalagala NP': ['Sigalagala NP', '12:00'],
  'Vihiga Granites': ['Demesi Primary'],
  'Kaimosi RFC': ['Kaimosi National Polytechnic'],
  'Mbale RFC': ['Eregi TTC'],
  'Chuka University': ['Chuka University'],
  'Embu RFC': ['Kangaru Girls'],
  'Meru University': ['Meru University'],
  'MKU Thika': ['MKU Pavillion, Thika'],
  'Meru RFC': ['Meru National Polytechnic'],
  'Tharaka University': ['Tharaka University, Main Campus'],
  'EldoPoly Community': ['Eldoret National Polytechnic'],
  'Egerton Wasps': ['Egerton University'],
  'UoE Trojans': ['University of Eldoret'],
  'Molo RFC': ['Molo Senior School'],
  'Moi University': ['Moi University, Main Campus'],
  'Kisii Polytechnic': ['Kisii National Polytechnic'],
  'Siaya RFC': ['KMTC Siaya'],
  'Kisii Kifaru': ['Sameta Grounds'],
  'Rongo RFC': ['Rongo University'],
  'Olive Rugby': ['Chania Boys High School'],
  'Masaku Rugby': ['ASK Showground, Machakos'],
  'Stormers RFC': ['Whitestar School, Sabaki'],
  'Kaya Rugby': ['Seacrest Ground Diani', '12:00'],
  'Malindi Turtles': ['Town Secondary School, Malindi'],
  'KCNP': ['Khamis High School'],
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
const STOP = new Set([
  'rfc',
  'rugby',
  'club',
  'fc',
  'the',
  'of',
  'women',
  'womens',
  'woman',
  'ladies',
])
const toks = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w))
const compact = (s: string) => toks(s).join('')
const jaccard = (a: string[], b: string[]) => {
  const A = new Set(a),
    B = new Set(b)
  const inter = [...A].filter((x) => B.has(x)).length
  return inter / (A.size + B.size - inter || 1)
}

async function main() {
  console.log(APPLY ? '*** APPLY MODE ***' : '*** DRY RUN (nothing is saved) ***')
  const payload: any = await getPayloadClient()
  const problems: string[] = []

  try {
    await payload.find({ collection: 'competitions', limit: 1, depth: 0, overrideAccess: true })
    await payload.find({ collection: 'stream-platforms', limit: 1, depth: 0, overrideAccess: true })
  } catch (e) {
    console.error(
      'STOP: the database is missing newer columns or tables. Run "npx payload migrate" first.\n' +
        String(e).slice(0, 200),
    )
    return
  }

  // ---- sport and teams
  const sports = await payload.find({
    collection: 'sports',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })
  const rugby = sports.docs.find((s: any) => /^rugby/i.test(String(s.name)))
  if (!rugby) throw new Error('No Rugby sport found')
  const teamsRes = await payload.find({
    collection: 'teams',
    limit: 10000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const pool: any[] = (teamsRes.docs as any[]).filter(
    (t) => !t.sport || String(idOf(t.sport)) === String(rugby.id),
  )

  const fuzzyLogged = new Set<string>()
  const resolve = (name: string): any | undefined => {
    const mine = pool.filter((t) => (t.gender || 'men') === 'men')
    const ck = compact(name)
    const exact = mine.filter((t) => compact(t.name) === ck)
    if (exact.length) return exact[0]
    const want = toks(name)
    const wantII = want.includes('ii')
    const scored = mine
      .filter((t) => toks(t.name).includes('ii') === wantII)
      .map((t) => ({ t, s: jaccard(want, toks(t.name)) }))
      .filter((x) => x.s >= 0.6)
      .sort((a, b) => b.s - a.s)
    if (!scored.length) return undefined
    if (scored.length > 1 && scored[1].s === scored[0].s) {
      const msg = `Ambiguous name "${name}": ${scored.map((x) => x.t.name).join(' / ')}`
      if (!problems.includes(msg)) problems.push(msg)
      return undefined
    }
    const k = `${name}->${scored[0].t.name}`
    if (!fuzzyLogged.has(k)) {
      fuzzyLogged.add(k)
      console.log(`fuzzy: "${name}" -> "${scored[0].t.name}"`)
    }
    return scored[0].t
  }

  const allNames = [...new Set(Object.values(DATA).flatMap((r) => r.teams))].sort()
  let madeTeams = 0
  for (const name of allNames) {
    if (resolve(name)) continue
    console.log(`new team: ${name}`)
    const made = APPLY
      ? await payload.create({
          collection: 'teams',
          data: { name, gender: 'men', sport: rugby.id } as any,
          overrideAccess: true,
        })
      : { id: null, name, gender: 'men', virtual: true }
    pool.push(made)
    madeTeams++
  }
  const idsOf = (names: string[]) => names.map((n) => resolve(n)?.id).filter((x) => x != null)

  // ---- stadiums: placeholder, poster venues, home grounds
  const stRes = await payload.find({
    collection: 'stadiums',
    limit: 5000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const stadiums: any[] = stRes.docs as any[]
  let ph: any = stadiums.find((s) => key(String(s.name)) === key(PLACEHOLDER))
  if (!ph) {
    const model = stadiums.find((s) => s.country === 'Kenya' && s.county)
    if (!model)
      problems.push(
        'Cannot create the placeholder ground: no existing Kenyan stadium to copy a county from. Create "Ground to be confirmed" by hand.',
      )
    else {
      console.log(`new stadium: ${PLACEHOLDER} (inactive)`)
      ph = APPLY
        ? await payload.create({
            collection: 'stadiums',
            data: {
              name: PLACEHOLDER,
              country: 'Kenya',
              location: 'To be confirmed',
              county: model.county,
              ownership: 'public',
              authorityType: 'government-body',
              managingAuthority: 'To be confirmed',
              active: false,
            } as any,
            overrideAccess: true,
          })
        : { id: 'new:placeholder', name: PLACEHOLDER }
    }
  }

  const grounds = new Map<string, Set<string>>()
  for (const s of stadiums)
    if (s.active !== false && !(ph && String(s.id) === String(ph.id)))
      for (const t of s.homeTeams ?? []) {
        const tid = String(idOf(t))
        grounds.set(tid, (grounds.get(tid) ?? new Set()).add(String(s.id)))
      }

  const venuesToAdd = new Map<string, string[]>()
  for (const [team, [venue]] of Object.entries(POSTER)) {
    const t = resolve(team)
    if (!t) continue
    const hit = stadiums.filter((s) => {
      const a = flat(String(s.name)),
        b = flat(venue)
      return a === b || a.includes(b) || b.includes(a)
    })
    if (hit.length === 1) {
      const sid = String(hit[0].id)
      const have = (hit[0].homeTeams ?? []).map((x: any) => String(idOf(x)))
      if (t.id != null && !have.includes(String(t.id))) {
        console.log(`home ground: ${team} -> ${hit[0].name}`)
        if (APPLY)
          await payload.update({
            collection: 'stadiums',
            id: hit[0].id,
            data: { homeTeams: [...have, t.id] } as any,
            overrideAccess: true,
          })
        hit[0].homeTeams = [...(hit[0].homeTeams ?? []), t.id]
      }
      if (t.id != null) grounds.set(String(t.id), (grounds.get(String(t.id)) ?? new Set()).add(sid))
    } else if (hit.length > 1)
      problems.push(
        `Poster venue "${venue}" (${team}) matches ${hit.length} stadiums: ${hit.map((s) => s.name).join(' | ')}`,
      )
    else venuesToAdd.set(venue, [...(venuesToAdd.get(venue) ?? []), team])
  }
  const groundOf = (team: any): { id?: string; multi?: boolean } => {
    const set = team?.id != null ? grounds.get(String(team.id)) : undefined
    if (set && set.size === 1) return { id: [...set][0] }
    if (set && set.size > 1) return { multi: true }
    return {}
  }

  // ---- competitions
  const compsRes = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const compBy = new Map<string, any>((compsRes.docs as any[]).map((c) => [key(c.name), c]))
  const model = compBy.get(key('KRU Championship'))
  const base = (() => {
    if (!model) return null
    const { id, createdAt, updatedAt, parent, apiLeagueId, apiSeason, slug, ...rest } = model
    void id
    void createdAt
    void updatedAt
    void parent
    void apiLeagueId
    void apiSeason
    void slug
    return rest
  })()
  const ensureComp = async (name: string, extra: any) => {
    const have = compBy.get(key(name))
    if (have) {
      console.log(`competition exists: ${name}`)
      return have
    }
    if (!base) {
      problems.push(`Cannot create ${name}: KRU Championship record not found`)
      return null
    }
    console.log(`new competition: ${name}`)
    const made = APPLY
      ? await payload.create({
          collection: 'competitions',
          data: { ...base, entries: [], season: SEASON, ...extra, name } as any,
          overrideAccess: true,
        })
      : { id: `new:${name}`, name }
    compBy.set(key(name), made)
    return made
  }
  const parent = await ensureComp(PARENT, {
    series: 'KRU Nationwide League',
    tier: 3,
    active: false,
    displayOrder: 70,
    eliminationRule: 'none',
    qualifyPlaces: null,
    extraQualifiers: null,
    relegatedPositions: null,
    promotedPositions: null,
    entryTeams: [],
  })
  const regionComp = new Map<string, any>()
  for (const [region, v] of Object.entries(DATA)) {
    const c = await ensureComp(`${PARENT} \u2013 ${region}`, {
      series: 'KRU Nationwide League',
      tier: 3,
      active: true,
      displayOrder: 70,
      eliminationRule: 'none',
      qualifyPlaces: null,
      extraQualifiers: null,
      relegatedPositions: null,
      promotedPositions: null,
      ...(parent && !String(parent.id).startsWith('new:') ? { parent: parent.id } : {}),
      entryTeams: idsOf(v.teams),
    })
    if (c) regionComp.set(region, c)
  }

  // ---- fixtures
  const matchField = payload.config?.collections
    ?.find((c: any) => c.slug === 'matches')
    ?.fields?.find((f: any) => f?.name === 'round')
  const allowed = new Set<string>(
    (matchField?.options ?? []).map((o: any) => (typeof o === 'string' ? o : o.value)),
  )
  const existing = await payload.find({
    collection: 'matches',
    select: { competition: true, home: true, away: true, kickoff: true, stadium: true },
    limit: 30000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const pairKey = (c: any, h: string, a: string) =>
    `${c}|${[compact(h), compact(a)].sort().join('~')}`
  const seen = new Set<string>()
  const taken = new Set<string>()
  for (const m of existing.docs as any[]) {
    seen.add(pairKey(idOf(m.competition), String(m.home ?? ''), String(m.away ?? '')))
    if (m.stadium && m.kickoff && !(ph && String(idOf(m.stadium)) === String(ph.id)))
      taken.add(`${idOf(m.stadium)}|${Math.floor(new Date(m.kickoff).getTime() / 60000)}`)
  }

  let created = 0,
    dups = 0,
    atPlaceholder = 0
  for (const [region, v] of Object.entries(DATA)) {
    const comp = regionComp.get(region)
    for (const f of v.fixtures) {
      const round = `Gameweek ${f.w}`
      const label = `${region} ${round}: ${f.h} v ${f.a}`
      if (!comp) {
        problems.push(`${label}: competition missing`)
        continue
      }
      const h = resolve(f.h),
        a = resolve(f.a)
      if (!h || !a) {
        problems.push(`${label}: team missing`)
        continue
      }
      if (allowed.size && !allowed.has(round)) {
        problems.push(`${label}: "${round}" is not an allowed Round value`)
        continue
      }
      const pk = pairKey(comp.id, h.name, a.name)
      if (seen.has(pk)) {
        dups++
        continue
      }
      const poster = f.w === 1 ? POSTER[f.h] : undefined
      const time = poster?.[1] ?? DEFAULT_TIME
      const kickoff = new Date(`${f.d}T${time}:00+03:00`)
      const g = groundOf(h)
      let stadium = g.id
      let usePlaceholder = false
      if (stadium) {
        const slot = `${stadium}|${Math.floor(kickoff.getTime() / 60000)}`
        if (taken.has(slot)) {
          problems.push(
            `${label}: ground already has a match at ${f.d} ${time}; used the placeholder`,
          )
          stadium = undefined
        } else taken.add(slot)
      }
      if (!stadium) {
        if (!ph) {
          problems.push(`${label}: no ground and no placeholder`)
          continue
        }
        stadium = String(ph.id)
        usePlaceholder = true
        atPlaceholder++
      }
      if (APPLY) {
        try {
          await payload.create({
            collection: 'matches',
            data: {
              competition: comp.id,
              homeTeam: h.id,
              awayTeam: a.id,
              home: h.name,
              away: a.name,
              kickoff: kickoff.toISOString(),
              status: 'scheduled',
              stadium,
              round,
              freeEntry: false,
              ...(usePlaceholder && poster ? { venue: poster[0] } : {}),
            } as any,
            overrideAccess: true,
            context: usePlaceholder ? { skipClashCheck: true } : undefined,
          })
        } catch (err) {
          problems.push(`${label}: could not save (${String(err).slice(0, 140)})`)
          continue
        }
      }
      seen.add(pk)
      created++
    }
  }

  // ---- move matches off the placeholder where the home team now has a real ground
  let moved = 0
  if (ph && !String(ph.id).startsWith('new:')) {
    const onPh = await payload.find({
      collection: 'matches',
      where: { stadium: { equals: ph.id } } as any,
      limit: 5000,
      depth: 0,
      pagination: false,
      overrideAccess: true,
    })
    for (const m of onPh.docs as any[]) {
      const g = groundOf(pool.find((t) => String(t.id) === String(idOf(m.homeTeam))))
      if (!g.id) continue
      if (APPLY) {
        try {
          await payload.update({
            collection: 'matches',
            id: m.id,
            data: { stadium: g.id } as any,
            overrideAccess: true,
          })
        } catch (err) {
          problems.push(`Could not move ${m.label} to its ground (${String(err).slice(0, 120)})`)
          continue
        }
      }
      moved++
    }
  }

  console.log(
    `\n${APPLY ? 'Created' : 'Would create'} ${created} match(es) (${atPlaceholder} on the placeholder), ${dups} already existed, ${madeTeams} new team(s), ${moved} ${APPLY ? 'moved' : 'to move'} off the placeholder.`,
  )
  if (venuesToAdd.size) {
    console.log(
      '\nPoster venues not found under Stadiums. Add each one (with its home team under Home teams), then re-run this script:',
    )
    for (const [venue, teams] of venuesToAdd)
      console.log(` - ${venue}  (home team: ${teams.join(', ')})`)
  }
  if (problems.length) {
    console.log('\nProblems:')
    for (const p of problems.slice(0, 60)) console.log(' - ' + p)
    if (problems.length > 60) console.log(` ...and ${problems.length - 60} more`)
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
