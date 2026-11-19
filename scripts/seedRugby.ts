/**
 * seedRugby.ts  (run AFTER the entry-teams migration is applied)
 *   Dry run : npx payload run scripts/seedRugby.ts
 *   Apply   : $env:APPLY = '1' ; npx payload run scripts/seedRugby.ts ; Remove-Item Env:APPLY
 *
 * Does, in order:
 *  1. renames "Makueni Ravens RFC" -> "Makueni Ravens"
 *  2. creates missing men's rugby teams (5 for the Mwamba Cup + 12 "II" reserve sides)
 *  3. sets rugby points, knock-out rule and entered teams on Kenya Cup, Kenya Cup Women, KRU Championship
 *  4. creates Eric Shirley Shield, Enterprise Cup, Mwamba Cup (copied from the Kenya Cup record)
 *  5. creates the league fixtures read from the KRU 2026/27 fixtures PDF. Existing matches are skipped
 *     (same competition + same two teams + same round, either way round).
 * Stadium = the ground whose "Home teams" contains the home team (II sides use the main side's ground,
 * women's sides the men's club ground). No ground, or more than one = listed as a problem, never guessed.
 * Cup fixtures are NOT created: the draw is not final. Nationwide is not included.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '../src/lib/articles'

const APPLY = process.env.APPLY === '1'
const SEASON = '2026/27'
const TIMES = { kc: '15:00', champ: '15:00', ess: '13:00', women: '11:00' } // EDIT if KRU gives times

const key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

// short code -> team name as saved in the app
const N: Record<string, string> = {
  JKU: 'JKUAT Cougars',
  NAK: 'Nakuru RFC',
  DAY: 'Daystar Falcons',
  MEN: 'Menengai Oilers',
  HAR: 'Kenya Harlequins',
  STR: 'Strathmore Leos',
  IMP: 'Impala RFC',
  NON: 'Nondescripts RFC',
  MWA: 'Mwamba RFC',
  KUB: 'KU Blakblad',
  KAB: 'Kabras RFC',
  KCB: 'KCB RFC',
  KIS: 'Kisumu RFC',
  PRI: 'Kenya Prisons RFC',
  MMU: 'MMUST RFC',
  APW: 'AP Warriors',
  MON: 'CUEA Monks',
  ZET: 'Zetech Oaks',
  HOM: 'Homeboyz RFC',
  MEA: 'Mean Machine',
  NYS: 'NYS Spades',
  KRF: 'Kisii RFC',
  SCP: 'South Coast Pirates',
  MOM: 'Mombasa RFC',
  MWL: 'Mwamba Ladies',
  HAW: 'Kenya Harlequins (Women)',
  IMR: 'Impala Roans',
  NSW: 'Northern Suburbs Women',
  NYL: 'NYS Ladies',
  KIL: 'Kiambaa Ladies',
  JKW: 'Jackals Women',
  NKL: 'Nakuru Ladies RFC',
}
const KC_TEAMS = 'JKU NAK DAY MEN HAR STR IMP NON MWA KUB KAB KCB'.split(' ').map((c) => N[c])
const CH_TEAMS = 'KIS PRI MMU APW MON ZET HOM MEA NYS KRF SCP MOM'.split(' ').map((c) => N[c])
const W_TEAMS = 'MWL HAW IMR NSW NYL KIL JKW NKL'.split(' ').map((c) => N[c])
const ENT_CUP = [
  'Kabras RFC',
  'JKUAT Cougars',
  'Daystar Falcons',
  'Homeboyz RFC',
  'KU Blakblad',
  'Mwamba RFC',
  'Nakuru RFC',
  'Kisumu RFC',
  'KCB RFC',
  'Impala RFC',
  'Strathmore Leos',
  'MMUST RFC',
  'Nondescripts RFC',
  'Kenya Harlequins',
  'Menengai Oilers',
  'CUEA Monks',
]
const MWA_CUP = [
  'NYS Spades',
  'Western Bulls',
  'AP Warriors',
  'Kisii Polytechnic',
  'Kisii RFC',
  'USIU Martials',
  'Kenya Prisons RFC',
  'Makueni Ravens',
  'South Coast Pirates',
  'Sigalagala NP',
  'Mean Machine',
  'Kilifi Titans',
  'Mombasa RFC',
  'Kabarak University',
  'Zetech Oaks',
  'EldoPoly Community',
]
const MISSING_TEAMS = [
  'Western Bulls',
  'USIU Martials',
  'Sigalagala NP',
  'Kilifi Titans',
  'Kisii Polytechnic',
  ...KC_TEAMS.map((n) => `${n} II`),
]

// women's clubs use the men's club ground when they have none of their own
const GROUND_ALIAS: Record<string, string> = {
  'Mwamba Ladies': 'Mwamba RFC',
  'Kenya Harlequins (Women)': 'Kenya Harlequins',
  'Impala Roans': 'Impala RFC',
  'Northern Suburbs Women': 'Northern Suburbs',
  'NYS Ladies': 'NYS Spades',
  'Nakuru Ladies RFC': 'Nakuru RFC',
}

// [gameweek, date, Kenya Cup pairs (home-away), Championship pairs]. ESS repeats the Kenya Cup pairs with " II".
const LEAGUE: [number, string, string, string][] = [
  [
    1,
    '2026-11-21',
    'JKU-NAK DAY-MEN HAR-STR IMP-NON MWA-KUB KAB-KCB',
    'KIS-PRI MMU-APW MON-ZET HOM-MEA NYS-KRF SCP-MOM',
  ],
  [
    2,
    '2026-11-28',
    'KCB-JKU KUB-KAB NON-MWA STR-IMP MEN-HAR NAK-DAY',
    'APW-KIS ZET-PRI MEA-MMU KRF-MON MOM-HOM SCP-NYS',
  ],
  [
    3,
    '2026-12-05',
    'JKU-DAY HAR-NAK IMP-MEN MWA-STR KAB-NON KCB-KUB',
    'KIS-ZET APW-MEA PRI-KRF MMU-MOM MON-SCP HOM-NYS',
  ],
  [
    4,
    '2027-01-09',
    'KUB-JKU NON-KCB STR-KAB MEN-MWA NAK-IMP DAY-HAR',
    'MEA-KIS KRF-ZET MOM-APW SCP-PRI NYS-MMU HOM-MON',
  ],
  [
    5,
    '2027-01-16',
    'KAB-JKU KCB-MWA KUB-IMP NON-HAR STR-DAY MEN-NAK',
    'KIS-KRF MEA-MOM ZET-SCP APW-NYS PRI-HOM MMU-MON',
  ],
  [
    6,
    '2027-01-30',
    'MEN-JKU NAK-STR DAY-NON HAR-KUB IMP-KCB MWA-KAB',
    'MOM-KIS SCP-KRF NYS-MEA HOM-ZET MON-APW PRI-MMU',
  ],
  [
    7,
    '2027-02-06',
    'JKU-MWA KAB-IMP KCB-HAR KUB-DAY NON-NAK STR-MEN',
    'KIS-SCP MOM-NYS KRF-HOM MEA-MON MMU-ZET APW-PRI',
  ],
  [
    8,
    '2027-02-20',
    'STR-JKU MEN-NON NAK-KUB DAY-KCB HAR-KAB IMP-MWA',
    'NYS-KIS HOM-SCP MON-MOM MMU-KRF PRI-MEA ZET-APW',
  ],
  [
    9,
    '2027-02-27',
    'JKU-IMP MWA-HAR KAB-DAY KCB-NAK KUB-MEN NON-STR',
    'KIS-HOM NYS-MON SCP-MMU MOM-PRI KRF-APW ZET-MEA',
  ],
  [
    10,
    '2027-03-06',
    'NON-JKU STR-KUB MEN-KCB NAK-KAB DAY-MWA HAR-IMP',
    'MON-KIS MMU-HOM PRI-NYS APW-SCP ZET-MOM MEA-KRF',
  ],
  [
    11,
    '2027-03-13',
    'JKU-HAR IMP-DAY MWA-NAK KAB-MEN KCB-STR KUB-NON',
    'KIS-MMU MON-PRI HOM-APW NYS-ZET SCP-MEA KRF-MOM',
  ],
]
// Women's Kenya Cup: gameweek 5 (13 Feb) is the block of four women's matches printed under "ENT CUP 13-Feb"
const WOMEN: [number, string, string][] = [
  [1, '2026-11-21', 'MWL-NKL JKW-HAW IMR-KIL NYL-NSW'],
  [2, '2026-12-05', 'KIL-MWL JKW-NYL NSW-NKL HAW-IMR'],
  [3, '2027-01-16', 'MWL-NSW IMR-NYL HAW-KIL NKL-JKW'],
  [4, '2027-01-30', 'MWL-NYL NSW-KIL IMR-JKW NKL-HAW'],
  [5, '2027-02-13', 'IMR-MWL HAW-NSW NYL-NKL JKW-KIL'],
  [6, '2027-02-27', 'HAW-MWL NKL-IMR NSW-JKW KIL-NYL'],
  [7, '2027-03-13', 'MWL-JKW KIL-NKL NYL-HAW NSW-IMR'],
]

type Fx = { comp: string; round: string; date: string; time: string; home: string; away: string }
const fixtures: Fx[] = []
const add = (
  comp: string,
  round: string,
  date: string,
  time: string,
  pairs: string,
  suffix = '',
) => {
  for (const p of pairs.trim().split(/\s+/)) {
    const [h, a] = p.split('-')
    if (!N[h] || !N[a]) throw new Error(`Bad pair code: ${p}`)
    fixtures.push({ comp, round, date, time, home: N[h] + suffix, away: N[a] + suffix })
  }
}
for (const [gw, date, kc, ch] of LEAGUE) {
  const r = `Gameweek ${gw}`
  add('Kenya Cup', r, date, TIMES.kc, kc)
  add('Eric Shirley Shield', r, date, TIMES.ess, kc, ' II')
  add('KRU Championship', r, date, TIMES.champ, ch)
}
for (const [gw, date, w] of WOMEN) add('Kenya Cup Women', `Gameweek ${gw}`, date, TIMES.women, w)

const RUGBY = {
  pointsWin: 4,
  pointsDraw: 2,
  rugbyPoints: {
    enabled: true,
    bonusTries: 4,
    bonusTryPoints: 1,
    bonusLossMargin: 7,
    bonusLossPoints: 1,
  },
}

async function main() {
  console.log(APPLY ? '*** APPLY MODE ***' : '*** DRY RUN (nothing is saved) ***')
  const payload: any = await getPayloadClient()
  const problems: string[] = []

  // ---- sport, teams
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
  const teamBy = new Map<string, any>(teamsRes.docs.map((t: any) => [key(t.name), t]))

  const mk = teamBy.get(key('Makueni Ravens RFC'))
  if (mk && !teamBy.has(key('Makueni Ravens'))) {
    console.log('rename: Makueni Ravens RFC -> Makueni Ravens')
    if (APPLY)
      await payload.update({
        collection: 'teams',
        id: mk.id,
        data: { name: 'Makueni Ravens' },
        overrideAccess: true,
      })
    teamBy.delete(key('Makueni Ravens RFC'))
    teamBy.set(key('Makueni Ravens'), { ...mk, name: 'Makueni Ravens' })
  }

  for (const name of MISSING_TEAMS) {
    if (teamBy.has(key(name))) continue
    console.log(`new team: ${name}`)
    const made = APPLY
      ? await payload.create({
          collection: 'teams',
          data: { name, gender: 'men', sport: rugby.id } as any,
          overrideAccess: true,
        })
      : { id: null, name, virtual: true }
    teamBy.set(key(name), made)
  }
  const teamIds = (names: string[]) =>
    names
      .map((n) => {
        const t = teamBy.get(key(n))
        if (!t) {
          problems.push(`Team not found: ${n}`)
          return null
        }
        return t.id
      })
      .filter((x) => x != null)

  // ---- competitions
  const compsRes = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const compBy = new Map<string, any>(compsRes.docs.map((c: any) => [key(c.name), c]))

  const setups = [
    {
      name: 'Kenya Cup',
      data: {
        ...RUGBY,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 6,
        stageMeetings: 1,
        relegatedPositions: '2',
        entryTeams: teamIds(KC_TEAMS),
      },
    },
    {
      name: 'Kenya Cup Women',
      data: {
        ...RUGBY,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 8,
        stageMeetings: 1,
        entryTeams: teamIds(W_TEAMS),
      },
    },
    {
      name: 'KRU Championship',
      data: {
        ...RUGBY,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 6,
        stageMeetings: 1,
        relegatedPositions: '2',
        entryTeams: teamIds(CH_TEAMS),
      },
    },
  ]
  for (const s of setups) {
    const c = compBy.get(key(s.name))
    if (!c) {
      problems.push(`Competition not found: ${s.name}`)
      continue
    }
    console.log(`update competition: ${s.name}`)
    if (APPLY)
      await payload.update({
        collection: 'competitions',
        id: c.id,
        data: s.data as any,
        overrideAccess: true,
      })
  }

  const kc = compBy.get(key('Kenya Cup'))
  const clones = [
    {
      name: 'Eric Shirley Shield',
      order: 40,
      data: {
        ...RUGBY,
        series: 'Eric Shirley Shield',
        tier: null,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 6,
        stageMeetings: 1,
        relegatedPositions: null,
        entryTeams: teamIds(KC_TEAMS.map((n) => `${n} II`)),
      },
    },
    {
      name: 'Enterprise Cup',
      order: 50,
      data: {
        series: 'Enterprise Cup',
        tier: null,
        eliminationRule: 'single-elimination',
        qualifyPlaces: null,
        relegatedPositions: null,
        entryTeams: teamIds(ENT_CUP),
      },
    },
    {
      name: 'Mwamba Cup',
      order: 60,
      data: {
        series: 'Mwamba Cup',
        tier: null,
        eliminationRule: 'single-elimination',
        qualifyPlaces: null,
        relegatedPositions: null,
        entryTeams: teamIds(MWA_CUP),
      },
    },
  ]
  for (const cl of clones) {
    if (compBy.has(key(cl.name))) {
      console.log(`competition exists: ${cl.name}`)
      continue
    }
    if (!kc) {
      problems.push(`Cannot create ${cl.name}: Kenya Cup record not found`)
      continue
    }
    console.log(`new competition: ${cl.name} (copied from Kenya Cup)`)
    if (APPLY) {
      const { id, createdAt, updatedAt, parent, apiLeagueId, apiSeason, slug, ...rest } = kc
      void id
      void createdAt
      void updatedAt
      void parent
      void apiLeagueId
      void apiSeason
      void slug
      const made = await payload.create({
        collection: 'competitions',
        data: {
          ...rest,
          entries: [],
          name: cl.name,
          season: SEASON,
          displayOrder: cl.order,
          ...cl.data,
        } as any,
        overrideAccess: true,
      })
      compBy.set(key(cl.name), made)
    } else {
      compBy.set(key(cl.name), { id: `new:${cl.name}`, name: cl.name })
    }
  }

  // ---- grounds
  const stadiums = await payload.find({
    collection: 'stadiums',
    limit: 5000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const grounds = new Map<string, Set<string>>()
  for (const s of stadiums.docs as any[])
    for (const t of s.homeTeams ?? []) {
      const tid = String(idOf(t))
      grounds.set(tid, (grounds.get(tid) ?? new Set()).add(String(s.id)))
    }
  const groundOf = (name: string): { id?: string; err?: string } => {
    const cands = [name, GROUND_ALIAS[name], name.replace(/ II$/, '')].filter(Boolean) as string[]
    for (const c of cands) {
      const t = teamBy.get(key(c))
      const set = t?.id != null ? grounds.get(String(t.id)) : undefined
      if (set && set.size === 1) return { id: [...set][0] }
      if (set && set.size > 1) return { err: `${c} has ${set.size} home grounds` }
    }
    return { err: `no home ground for ${name}` }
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
    select: {
      competition: true,
      home: true,
      away: true,
      round: true,
      kickoff: true,
      stadium: true,
    },
    limit: 20000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const pair = (c: any, h: string, a: string, r: string) =>
    `${c}|${[key(h), key(a)].sort().join('~')}|${r}`
  const seen = new Set<string>()
  const taken = new Set<string>()
  for (const m of existing.docs as any[]) {
    seen.add(
      pair(idOf(m.competition), String(m.home ?? ''), String(m.away ?? ''), String(m.round ?? '')),
    )
    if (m.stadium && m.kickoff)
      taken.add(`${idOf(m.stadium)}|${Math.floor(new Date(m.kickoff).getTime() / 60000)}`)
  }

  let created = 0,
    dups = 0
  for (const f of fixtures) {
    const label = `${f.comp} ${f.round}: ${f.home} v ${f.away}`
    const comp = compBy.get(key(f.comp))
    const h = teamBy.get(key(f.home)),
      a = teamBy.get(key(f.away))
    if (!comp) {
      problems.push(`${label}: competition missing`)
      continue
    }
    if (!h || !a) {
      problems.push(`${label}: team missing`)
      continue
    }
    if (allowed.size && !allowed.has(f.round)) {
      problems.push(`${label}: round "${f.round}" is not an allowed Round value`)
      continue
    }
    const pk = pair(comp.id, f.home, f.away, f.round)
    if (seen.has(pk)) {
      dups++
      continue
    }
    const g = groundOf(f.home)
    if (!g.id) {
      problems.push(`${label}: ${g.err}`)
      continue
    }
    const kickoff = new Date(`${f.date}T${f.time}:00+03:00`)
    const slot = `${g.id}|${Math.floor(kickoff.getTime() / 60000)}`
    if (taken.has(slot)) {
      problems.push(`${label}: ground already has a match at ${f.date} ${f.time}`)
      continue
    }
    if (APPLY) {
      try {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            homeTeam: h.id,
            awayTeam: a.id,
            home: f.home,
            away: f.away,
            kickoff: kickoff.toISOString(),
            status: 'scheduled',
            stadium: g.id,
            round: f.round,
            freeEntry: false,
          } as any,
          overrideAccess: true,
        })
      } catch (err) {
        problems.push(`${label}: could not save (${String(err).slice(0, 140)})`)
        continue
      }
    }
    seen.add(pk)
    taken.add(slot)
    created++
  }

  console.log(
    `\n${APPLY ? 'Created' : 'Would create'} ${created} match(es), ${dups} already existed, ${problems.length} problem(s).`,
  )
  for (const p of problems.slice(0, 80)) console.log(' - ' + p)
  if (problems.length > 80) console.log(` ...and ${problems.length - 80} more`)
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
