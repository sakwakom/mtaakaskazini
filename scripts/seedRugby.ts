/**
 * seedRugby.ts (v3). Copy over scripts/seedRugby.ts.
 *   Dry run : npx payload run scripts/seedRugby.ts
 *   Apply   : $env:APPLY = '1' ; npx payload run scripts/seedRugby.ts ; Remove-Item Env:APPLY
 * Safe to re-run. A match is skipped when the same two teams already meet in that competition
 * (any round label), so existing fixtures are never duplicated.
 * Gameweek numbers follow the PDF weeks (1,2,3,5,6...12) for Kenya Cup, ESS and Championship.
 * Women's Kenya Cup uses its own 1 to 7.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '../src/lib/articles'

const APPLY = process.env.APPLY === '1'
const SEASON = '2026/27'
const TIMES = { kc: '15:00', champ: '15:00', ess: '13:00', women: '11:00' } // EDIT if KRU gives times

// Team name -> part of the stadium name to use. Fill the blanks, then re-run.
// (A team with exactly one ground under Stadiums > Home teams needs no entry.)
const GROUND_CHOICE: Record<string, string> = {
  'Mombasa RFC': 'Mombasa Sports Club',
  // 'KCB RFC': 'part of the stadium name',
  // 'AP Warriors': '',
  // 'Zetech Oaks': '',
  // 'Mean Machine': '',
  // 'Kisii RFC': '',
  // 'Kenya Prisons RFC': '',
  // 'MMUST RFC': '',
  // 'CUEA Monks': '',
  // 'Kiambaa Ladies': '',
}

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const key = (s: string) => s.trim().replace(/\s+/g, ' ').toLowerCase()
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
const codes = (s: string) => s.split(' ').map((c) => N[c])
const KC_TEAMS = codes('JKU NAK DAY MEN HAR STR IMP NON MWA KUB KAB KCB')
const CH_TEAMS = codes('KIS PRI MMU APW MON ZET HOM MEA NYS KRF SCP MOM')
const W_TEAMS = codes('MWL HAW IMR NSW NYL KIL JKW NKL')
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

const GROUND_ALIAS: Record<string, string> = {
  'Mwamba Ladies': 'Mwamba RFC',
  'Kenya Harlequins (Women)': 'Kenya Harlequins',
  'Impala Roans': 'Impala RFC',
  'Northern Suburbs Women': 'Northern Suburbs',
  'NYS Ladies': 'NYS Spades',
  'Nakuru Ladies RFC': 'Nakuru RFC',
}

// [PDF week = gameweek number, date, Kenya Cup pairs (home-away), Championship pairs]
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
    5,
    '2027-01-09',
    'KUB-JKU NON-KCB STR-KAB MEN-MWA NAK-IMP DAY-HAR',
    'MEA-KIS KRF-ZET MOM-APW SCP-PRI NYS-MMU HOM-MON',
  ],
  [
    6,
    '2027-01-16',
    'KAB-JKU KCB-MWA KUB-IMP NON-HAR STR-DAY MEN-NAK',
    'KIS-KRF MEA-MOM ZET-SCP APW-NYS PRI-HOM MMU-MON',
  ],
  [
    7,
    '2027-01-30',
    'MEN-JKU NAK-STR DAY-NON HAR-KUB IMP-KCB MWA-KAB',
    'MOM-KIS SCP-KRF NYS-MEA HOM-ZET MON-APW PRI-MMU',
  ],
  [
    8,
    '2027-02-06',
    'JKU-MWA KAB-IMP KCB-HAR KUB-DAY NON-NAK STR-MEN',
    'KIS-SCP MOM-NYS KRF-HOM MEA-MON MMU-ZET APW-PRI',
  ],
  [
    9,
    '2027-02-20',
    'STR-JKU MEN-NON NAK-KUB DAY-KCB HAR-KAB IMP-MWA',
    'NYS-KIS HOM-SCP MON-MOM MMU-KRF PRI-MEA ZET-APW',
  ],
  [
    10,
    '2027-02-27',
    'JKU-IMP MWA-HAR KAB-DAY KCB-NAK KUB-MEN NON-STR',
    'KIS-HOM NYS-MON SCP-MMU MOM-PRI KRF-APW ZET-MEA',
  ],
  [
    11,
    '2027-03-06',
    'NON-JKU STR-KUB MEN-KCB NAK-KAB DAY-MWA HAR-IMP',
    'MON-KIS MMU-HOM PRI-NYS APW-SCP ZET-MOM MEA-KRF',
  ],
  [
    12,
    '2027-03-13',
    'JKU-HAR IMP-DAY MWA-NAK KAB-MEN KCB-STR KUB-NON',
    'KIS-MMU MON-PRI HOM-APW NYS-ZET SCP-MEA KRF-MOM',
  ],
]
const WOMEN: [number, string, string][] = [
  [1, '2026-11-21', 'MWL-NKL JKW-HAW IMR-KIL NYL-NSW'],
  [2, '2026-12-05', 'KIL-MWL JKW-NYL NSW-NKL HAW-IMR'],
  [3, '2027-01-16', 'MWL-NSW IMR-NYL HAW-KIL NKL-JKW'],
  [4, '2027-01-30', 'MWL-NYL NSW-KIL IMR-JKW NKL-HAW'],
  [5, '2027-02-13', 'IMR-MWL HAW-NSW NYL-NKL JKW-KIL'],
  [6, '2027-02-27', 'HAW-MWL NKL-IMR NSW-JKW KIL-NYL'],
  [7, '2027-03-13', 'MWL-JKW KIL-NKL NYL-HAW NSW-IMR'],
]

type G = 'men' | 'women'
type Fx = {
  comp: string
  gender: G
  round: string
  date: string
  time: string
  home: string
  away: string
}
const fixtures: Fx[] = []
const add = (
  comp: string,
  gender: G,
  round: string,
  date: string,
  time: string,
  pairs: string,
  suffix = '',
) => {
  for (const p of pairs.trim().split(/\s+/)) {
    const [h, a] = p.split('-')
    if (!N[h] || !N[a]) throw new Error(`Bad pair code: ${p}`)
    fixtures.push({ comp, gender, round, date, time, home: N[h] + suffix, away: N[a] + suffix })
  }
}
for (const [gw, date, kc, ch] of LEAGUE) {
  const r = `Gameweek ${gw}`
  add('Kenya Cup', 'men', r, date, TIMES.kc, kc)
  add('Eric Shirley Shield', 'men', r, date, TIMES.ess, kc, ' II')
  add('KRU Championship', 'men', r, date, TIMES.champ, ch)
}
for (const [gw, date, w] of WOMEN)
  add('Kenya Cup Women', 'women', `Gameweek ${gw}`, date, TIMES.women, w)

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
  const needGround = new Map<string, string[]>()

  try {
    await payload.find({ collection: 'competitions', limit: 1, depth: 0, overrideAccess: true })
    await payload.find({ collection: 'matches', limit: 1, depth: 0, overrideAccess: true })
  } catch (e) {
    console.error(
      'STOP: the database is missing the new columns. Run "npx payload migrate" first.\n' +
        String(e).slice(0, 200),
    )
    return
  }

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
  const resolve = (name: string, gender: G): any | undefined => {
    const mine = pool.filter((t) => (t.gender || 'men') === gender)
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

  for (const name of MISSING_TEAMS) {
    if (resolve(name, 'men')) continue
    console.log(`new team: ${name}`)
    const made = APPLY
      ? await payload.create({
          collection: 'teams',
          data: { name, gender: 'men', sport: rugby.id } as any,
          overrideAccess: true,
        })
      : { id: null, name, gender: 'men', virtual: true }
    pool.push(made)
  }
  const teamIds = (names: string[], g: G) =>
    names
      .map((n) => {
        const t = resolve(n, g)
        if (!t) {
          problems.push(`Team not found: ${n} (${g})`)
          return null
        }
        return t.id
      })
      .filter((x) => x != null)

  const compsRes = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const compBy = new Map<string, any>((compsRes.docs as any[]).map((c) => [key(c.name), c]))

  const setups = [
    {
      name: 'Kenya Cup',
      data: {
        ...RUGBY,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 6,
        stageMeetings: 1,
        relegatedPositions: '2',
        entryTeams: teamIds(KC_TEAMS, 'men'),
      },
    },
    {
      name: 'Kenya Cup Women',
      data: {
        ...RUGBY,
        eliminationRule: 'stage-then-knockout',
        qualifyPlaces: 8,
        stageMeetings: 1,
        entryTeams: teamIds(W_TEAMS, 'women'),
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
        entryTeams: teamIds(CH_TEAMS, 'men'),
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
        entryTeams: teamIds(
          KC_TEAMS.map((n) => `${n} II`),
          'men',
        ),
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
        entryTeams: teamIds(ENT_CUP, 'men'),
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
        entryTeams: teamIds(MWA_CUP, 'men'),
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
  const stadName = new Map<string, string>(
    (stadiums.docs as any[]).map((s) => [String(s.id), String(s.name)]),
  )
  const grounds = new Map<string, Set<string>>()
  for (const s of stadiums.docs as any[])
    for (const t of s.homeTeams ?? []) {
      const tid = String(idOf(t))
      grounds.set(tid, (grounds.get(tid) ?? new Set()).add(String(s.id)))
    }
  const groundOf = (name: string, g: G): { id?: string; err?: string } => {
    const cands: [string, G][] = [[name, g]]
    if (GROUND_ALIAS[name]) cands.push([GROUND_ALIAS[name], 'men'])
    if (/ II$/.test(name)) cands.push([name.replace(/ II$/, ''), 'men'])
    for (const [c, cg] of cands) {
      const pick = GROUND_CHOICE[c]
      if (pick) {
        const hit = (stadiums.docs as any[]).filter((s) =>
          String(s.name).toLowerCase().includes(pick.toLowerCase()),
        )
        if (hit.length === 1) return { id: String(hit[0].id) }
        return { err: `ground "${pick}" for ${c} matches ${hit.length} stadiums` }
      }
      const t = resolve(c, cg)
      const set = t?.id != null ? grounds.get(String(t.id)) : undefined
      if (set && set.size === 1) return { id: [...set][0] }
      if (set && set.size > 1) {
        needGround.set(
          c,
          [...set].map((id) => stadName.get(id) ?? id),
        )
        return { err: `${c} has ${set.size} home grounds` }
      }
    }
    const base = cands[cands.length - 1][0]
    if (!needGround.has(base)) needGround.set(base, [])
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
  const pairKey = (c: any, h: string, a: string) =>
    `${c}|${[compact(h), compact(a)].sort().join('~')}`
  const seen = new Set<string>()
  const taken = new Set<string>()
  for (const m of existing.docs as any[]) {
    seen.add(pairKey(idOf(m.competition), String(m.home ?? ''), String(m.away ?? '')))
    if (m.stadium && m.kickoff)
      taken.add(`${idOf(m.stadium)}|${Math.floor(new Date(m.kickoff).getTime() / 60000)}`)
  }

  let created = 0,
    dups = 0
  for (const f of fixtures) {
    const label = `${f.comp} ${f.round}: ${f.home} v ${f.away}`
    const comp = compBy.get(key(f.comp))
    const h = resolve(f.home, f.gender),
      a = resolve(f.away, f.gender)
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
    const pk = pairKey(comp.id, h.name, a.name)
    if (seen.has(pk)) {
      dups++
      continue
    }
    const g = groundOf(f.home, f.gender)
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
            home: h.name,
            away: a.name,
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
    `\n${APPLY ? 'Created' : 'Would create'} ${created} match(es), ${dups} already existed (any round), ${problems.length} problem(s).`,
  )
  if (needGround.size) {
    console.log(
      '\nTeams that need a ground (set Stadiums > Home teams, or fill GROUND_CHOICE at the top of this file):',
    )
    for (const [t, opts] of needGround)
      console.log(` - ${t}: ${opts.length ? 'options: ' + opts.join(' | ') : 'no ground set'}`)
  }
  const rest = problems.filter((p) => !/home ground/.test(p))
  if (rest.length) {
    console.log('\nOther problems:')
    for (const p of rest.slice(0, 60)) console.log(' - ' + p)
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
