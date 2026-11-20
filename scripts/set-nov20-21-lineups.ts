import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

type SquadItem = { name: string; shirtNumber: number | null; isGk?: boolean }

type FixtureJob = {
  key: string
  date: string
  sport: 'rugby-15' | 'football'
  strictShirt?: boolean
  teams: string[]
  opps: string[]
  compHint?: string
  gk?: SquadItem
  starters: SquadItem[] // Rugby 15s: 15 items (10 starting + 5 startingMore) | Football: 10 outfield starters
  subs: SquadItem[]
}

const JOBS: FixtureJob[] = [
  // 1. Kiambaa Ladies vs Impala Roans (Kenya Cup Women, Sat 21 Nov 2026)
  {
    key: 'Kiambaa Ladies (Kenya Cup Women)',
    date: '2026-11-21',
    sport: 'rugby-15',
    teams: ['Kiambaa Ladies', 'Kiambaa RFC Ladies', 'Kiambaa'],
    opps: ['Impala Roans', 'Impala Saracens', 'Impala'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Hellen Wanjiru', shirtNumber: 1 },
      { name: 'Bridgit Wairimu', shirtNumber: 2 },
      { name: 'Everlyne Barongo', shirtNumber: 3 },
      { name: 'Julie Olga', shirtNumber: 4 },
      { name: 'Valentine Kerubo', shirtNumber: 5 },
      { name: 'Elizabeth Naliaka', shirtNumber: 6 },
      { name: 'Zain Mohammed', shirtNumber: 7 },
      { name: 'Millicent Akinyi', shirtNumber: 8 },
      { name: 'Effey Akinyi', shirtNumber: 9 },
      { name: 'Esther Moraa', shirtNumber: 10 },
      { name: 'Natashaa Nyambura', shirtNumber: 11 },
      { name: 'Daisy Vallary', shirtNumber: 1 },
      { name: 'Diana Wanjiku', shirtNumber: 2 },
      { name: 'Sheldon Njeri', shirtNumber: 3 },
      { name: 'Milan Gatonye', shirtNumber: 4 },
    ],
    subs: [
      { name: 'Ann Kemunta', shirtNumber: 5 },
      { name: 'Diana Nyambura', shirtNumber: 6 },
      { name: 'Rose Waithera', shirtNumber: 7 },
      { name: 'Janet Oyare', shirtNumber: 8 },
      { name: 'Joyce Kamau', shirtNumber: 9 },
      { name: 'Abigael Blessings', shirtNumber: 10 },
    ],
  },

  // 2. Mwamba II ESS vs Blak Blad II (Sat 21 Nov 2026)
  {
    key: 'Mwamba II (ESS)',
    date: '2026-11-21',
    sport: 'rugby-15',
    teams: ['Mwamba II', 'Mwamba RFC II', 'Mwamba ESS', 'Mwamba'],
    opps: ['Blak Blad II', 'Blak Blad', 'Kenyatta University'],
    compHint: 'eric-shirley',
    starters: [
      { name: 'Deus Mudaki', shirtNumber: 1 },
      { name: 'Juniour Rayan Munene', shirtNumber: 2 },
      { name: 'Desmond Otieno', shirtNumber: 3 },
      { name: 'Grorge Mola', shirtNumber: 4 },
      { name: 'Makwakwa Glintone', shirtNumber: 5 },
      { name: 'Grifin Hongo', shirtNumber: 6 },
      { name: 'Jared Amusengeri', shirtNumber: 7 },
      { name: 'Gashiri Alexander', shirtNumber: 8 },
      { name: 'Brian Kiprotich', shirtNumber: 9 },
      { name: 'Mark Gitonga', shirtNumber: 10 },
      { name: 'Hannington Wabwire', shirtNumber: 11 },
      { name: 'Wanyoike Kennedy', shirtNumber: 12 },
      { name: 'Laban Chege', shirtNumber: 13 },
      { name: 'Erick Lubutsu', shirtNumber: 14 },
      { name: 'Gideon Makumi', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Ian Indimuli', shirtNumber: 16 },
      { name: 'Kelly Omari', shirtNumber: 17 },
      { name: 'Akwiri Oguno', shirtNumber: 18 },
      { name: 'Branon Chesoli', shirtNumber: 19 },
      { name: 'Emmanuel Piccaso', shirtNumber: 20 },
      { name: 'Adrian Musieba', shirtNumber: 21 },
      { name: 'Joseph Kanyunju', shirtNumber: 22 },
      { name: 'Gerald Ogutu', shirtNumber: 23 },
    ],
  },

  // 3. Kabras RFC vs KCB RFC (Kenya Cup, Sat 21 Nov 2026)
  {
    key: 'Kabras RFC (Kenya Cup)',
    date: '2026-11-21',
    sport: 'rugby-15',
    teams: ['Kabras RFC', 'Kabras Sugar', 'Kabras'],
    opps: ['KCB RFC', 'KCB Rugby', 'KCB'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Asuman Mugerwa', shirtNumber: 1 },
      { name: 'Eugene Sifuna', shirtNumber: 2 },
      { name: 'Ephrahim Oduor', shirtNumber: 3 },
      { name: 'Hillary Odhiambo', shirtNumber: 4 },
      { name: 'David Bunduki', shirtNumber: 5 },
      { name: 'Collins Indeche', shirtNumber: 6 },
      { name: 'Patrick Sabatia', shirtNumber: 7 },
      { name: 'Jeanson Misoga', shirtNumber: 8 },
      { name: 'Roy Maruti', shirtNumber: 9 },
      { name: 'Jackson Sketta', shirtNumber: 10 },
      { name: 'Rayvon Ambale', shirtNumber: 11 },
      { name: 'Walter Okoth', shirtNumber: 12 },
      { name: 'Derrick Ashiundu', shirtNumber: 13 },
      { name: 'Brian Mutua', shirtNumber: 14 },
      { name: 'Samuel Omollo', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Teddy Akala', shirtNumber: 16 },
      { name: 'Emmanuel Otieno', shirtNumber: 17 },
      { name: 'Edward Mwaura', shirtNumber: 18 },
      { name: 'Kevin Wekesa', shirtNumber: 19 },
      { name: 'Alfred Orege', shirtNumber: 20 },
      { name: 'Michael Lukusi', shirtNumber: 21 },
      { name: 'Bryceson Adaka', shirtNumber: 22 },
      { name: 'Jone Kubu', shirtNumber: 23 },
    ],
  },

  // 4. Murang'a Seal vs Bandari (FKF Premier League, Fri 20 Nov 2026) - strict shirtNumber check
  {
    key: "Murang'a Seal (FKF PL)",
    date: '2026-11-20',
    sport: 'football',
    strictShirt: true,
    teams: ["Murang'a Seal", 'Muranga Seal', 'Seal'],
    opps: ['Bandari FC', 'Bandari'],
    gk: { name: 'Austine Omondi', shirtNumber: 31, isGk: true },
    starters: [
      { name: 'Joseph Omulama', shirtNumber: 3 },
      { name: 'Micheal Otieno', shirtNumber: 58 },
      { name: 'Dennis Munyovi', shirtNumber: 33 },
      { name: 'Nashon Nanyendo', shirtNumber: 22 },
      { name: 'Telvin Maina', shirtNumber: 88 },
      { name: 'Majaliwa Charo', shirtNumber: 10 },
      { name: 'Micheal Owen', shirtNumber: 5 },
      { name: 'Josphat Lopaga', shirtNumber: 21 },
      { name: 'Lucas Maina', shirtNumber: 24 },
      { name: 'Elvin Barasa', shirtNumber: 23 },
    ],
    subs: [
      { name: 'Malvin Nderitu', shirtNumber: 41 },
      { name: 'Paul Ngugi', shirtNumber: 13 },
      { name: 'Steven Silvestry', shirtNumber: 4 },
      { name: 'Ally Yusuf', shirtNumber: 6 },
      { name: 'Levis Omondi', shirtNumber: 14 },
      { name: 'Mwinyi Shami', shirtNumber: 2 },
      { name: 'Micheal Macharia', shirtNumber: 8 },
      { name: 'Hadues Pkiach', shirtNumber: 30 },
      { name: 'Mark Mwaniki', shirtNumber: 36 },
    ],
  },

  // 5. Mathare United vs Kakamega Homeboyz (FKF Premier League) - strict shirtNumber check
  {
    key: 'Mathare United (FKF PL)',
    date: '2026-11-20',
    sport: 'football',
    strictShirt: true,
    teams: ['Mathare United', 'Mathare'],
    opps: ['Kakamega Homeboyz', 'Homeboyz'],
    starters: [
      { name: 'Masaka', shirtNumber: 1, isGk: true },
      { name: 'Sifuna', shirtNumber: 27 },
      { name: 'Mukok', shirtNumber: 6 },
      { name: 'Oruchum', shirtNumber: 24 },
      { name: 'Nyawir', shirtNumber: 7 },
      { name: 'Omune', shirtNumber: 33 },
      { name: 'Joshua', shirtNumber: 2 },
      { name: 'M. Oduor', shirtNumber: 29 },
      { name: 'Asieche', shirtNumber: 17 },
      { name: 'Maliachi', shirtNumber: 12 },
      { name: 'Makwata', shirtNumber: 22 },
    ],
    subs: [
      { name: 'Ouru', shirtNumber: 16 },
      { name: 'Amalemba', shirtNumber: 9 },
      { name: 'Mutinda', shirtNumber: 8 },
      { name: 'Musa', shirtNumber: 18 },
      { name: 'Mutu', shirtNumber: 4 },
      { name: 'Kahiro', shirtNumber: 19 },
      { name: 'Kiprotich', shirtNumber: 20 },
      { name: 'Omweri', shirtNumber: 3 },
      { name: 'Kilume', shirtNumber: 14 },
      { name: 'Simiyu', shirtNumber: 21 },
    ],
  },

  // 6. Kakamega Homeboyz vs Mathare United (FKF Premier League) - strict shirtNumber check
  {
    key: 'Kakamega Homeboyz (FKF PL)',
    date: '2026-11-20',
    sport: 'football',
    strictShirt: true,
    teams: ['Kakamega Homeboyz', 'Homeboyz'],
    opps: ['Mathare United', 'Mathare'],
    starters: [
      { name: 'Ibrahim Wanzala', shirtNumber: 18, isGk: true },
      { name: 'Collins Odhiambo', shirtNumber: 12 },
      { name: 'John Omondi', shirtNumber: 20 },
      { name: 'Charlse Momanyi', shirtNumber: 27 },
      { name: 'Maurice Ojwang', shirtNumber: 30 },
      { name: 'Dennis Iguma', shirtNumber: 26 },
      { name: 'Glen Otunga', shirtNumber: 3 },
      { name: 'Lennox Kimani', shirtNumber: 5 },
      { name: 'Joshua Ibrahim', shirtNumber: 40 },
      { name: 'Timonthy Ndayala', shirtNumber: 7 },
      { name: 'Boniface Omondi', shirtNumber: 11 },
    ],
    subs: [
      { name: 'Brian Oyande', shirtNumber: 39 },
      { name: 'Samuel Odaro', shirtNumber: 16 },
      { name: 'Thomas Omolle', shirtNumber: 22 },
      { name: 'Boniface Nyabuto', shirtNumber: 25 },
      { name: 'Rodgers Ouma', shirtNumber: 23 },
      { name: 'Geoffrey Ochieng', shirtNumber: 3 },
      { name: 'Joseph Kuloba', shirtNumber: 32 },
      { name: 'David Majak', shirtNumber: 90 },
    ],
  },
]

const idOf = (v: any) => (v && typeof v === 'object' ? (v.id ?? v.value) : v)
const clean = (s: unknown) =>
  String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')

async function findMatch(job: FixtureJob) {
  const datesToTry = job.sport === 'football' ? [job.date, '2026-11-21', '2026-11-19'] : [job.date]
  for (const d of datesToTry) {
    const res = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { kickoff: { greater_than_equal: `${d}T00:00:00+03:00` } },
          { kickoff: { less_than_equal: `${d}T23:59:59.999+03:00` } },
        ],
      },
      sort: 'kickoff',
      limit: 80,
      depth: 2,
      overrideAccess: true,
    })

    const has = (lbl: unknown, list: string[]) =>
      list.some((x) => (clean(lbl).includes(clean(x)) ? true : clean(x).includes(clean(lbl))))

    const scored = (res.docs as any[])
      .map((m) => {
        const hT = has(m.home, job.teams)
        const aT = has(m.away, job.teams)
        const hO = has(m.home, job.opps)
        const aO = has(m.away, job.opps)
        let score = 0
        let side: 'home' | 'away' | null = null
        if (hT && aO) { score = 10; side = 'home' }
        else if (aT && hO) { score = 10; side = 'away' }
        else if (hT) { score = 4; side = 'home' }
        else if (aT) { score = 4; side = 'away' }

        const comp = typeof m.competition === 'object' && m.competition ? m.competition : {}
        const cStr = clean([comp.slug, comp.name, comp.shortName].filter(Boolean).join(' '))
        if (job.compHint && cStr.includes(clean(job.compHint))) score += 5
        return { m, side, score }
      })
      .filter((x) => x.score > 0 && x.side)

    scored.sort((a, b) => b.score - a.score)
    if (scored[0]) return scored[0]
  }
  return null
}

async function runJob(job: FixtureJob) {
  console.log(`\n--- ${job.key} ---`)
  const found = await findMatch(job)
  if (!found) {
    console.error(`❌ Fixture not found around ${job.date} for ${job.key}`)
    return
  }

  const { m, side } = found
  let teamId = idOf(side === 'home' ? m.homeTeam : m.awayTeam)
  if (!teamId) {
    for (const c of job.teams) {
      const r = await payload.find({
        collection: 'teams',
        where: { or: [{ name: { like: c } }, { displayName: { like: c } }] },
        limit: 5,
        depth: 0,
        overrideAccess: true,
      })
      if (r.docs[0]) { teamId = r.docs[0].id; break }
    }
  }
  if (!teamId) {
    console.error(`❌ Could not resolve team ID for ${job.key}`)
    return
  }

  console.log(`Match: ${m.label ?? `${m.home} vs ${m.away}`} | Side: ${side} | Team: ${teamId}`)

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]
  const shirts = new Set<number>(squad.map((p) => p.shirtNumber).filter((n) => typeof n === 'number'))
  const usedIds = new Set<string>()

  const ensurePlayer = async (item: SquadItem): Promise<string | null> => {
    let hit: any = null

    if (job.strictShirt) {
      if (typeof item.shirtNumber === 'number') {
        hit = squad.find(
          (p) => !usedIds.has(String(p.id)) && Number(p.shirtNumber) === Number(item.shirtNumber),
        )
      }
    } else {
      const c = clean(item.name)
      const rev = c.split(' ').reverse().join(' ')
      hit = squad.find(
        (p) => !usedIds.has(String(p.id)) && (clean(p.name) === c || clean(p.name) === rev),
      )
    }

    if (hit) {
      usedIds.add(String(hit.id))
      if (item.isGk && hit.position !== 'GK') {
        if (APPLY) {
          await payload.update({
            collection: 'squad-players',
            id: hit.id,
            data: { position: 'GK' },
            overrideAccess: true,
          })
        }
        console.log(`  [MATCH #${hit.shirtNumber ?? '?'}] ${item.name} -> ${hit.name} (${hit.id}) [set GK]`)
      } else {
        console.log(`  [MATCH #${hit.shirtNumber ?? '?'}] ${item.name} -> ${hit.name} (${hit.id})`)
      }
      return hit.id
    }

    const canSetShirt = typeof item.shirtNumber === 'number' && !shirts.has(item.shirtNumber)
    const shirtToSet = canSetShirt ? item.shirtNumber : undefined
    if (typeof shirtToSet === 'number') shirts.add(shirtToSet)

    const shirtDesc =
      typeof item.shirtNumber === 'number'
        ? canSetShirt
          ? `#${item.shirtNumber}`
          : `#${item.shirtNumber} already taken in squad, omitting shirt`
        : 'no shirt'

    if (!APPLY) {
      console.log(`  [DRY CREATE] ${item.name} (${shirtDesc}${item.isGk ? ', GK' : ''})`)
      return null
    }

    const made: any = await payload.create({
      collection: 'squad-players',
      data: {
        name: item.name,
        team: teamId,
        ...(typeof shirtToSet === 'number' ? { shirtNumber: shirtToSet } : {}),
        ...(item.isGk ? { position: 'GK' } : {}),
      } as any,
      overrideAccess: true,
    })
    squad.push(made)
    usedIds.add(String(made.id))
    console.log(`  [CREATED] ${made.name} (${made.id}, ${shirtDesc}${item.isGk ? ', GK' : ''})`)
    return made.id
  }

  // Football: if first entry in starters has isGk, extract it as goalkeeper
  let gkEntry = job.gk
  let outfieldStarters = [...job.starters]
  if (job.sport === 'football' && !gkEntry && outfieldStarters[0]?.isGk) {
    gkEntry = outfieldStarters[0]
    outfieldStarters = outfieldStarters.slice(1)
  }

  const gkId = gkEntry ? await ensurePlayer(gkEntry) : null
  const sIds: string[] = []
  for (const p of outfieldStarters) {
    const id = await ensurePlayer(p)
    if (id) sIds.push(id)
  }
  const bIds: string[] = []
  for (const p of job.subs) {
    const id = await ensurePlayer(p)
    if (id) bIds.push(id)
  }

  const data: any =
    job.sport === 'rugby-15'
      ? {
          match: m.id,
          side,
          format: 'rugby-15',
          starting: sIds.slice(0, 10).map((player) => ({ player })),
          startingMore: sIds.slice(10, 15).map((player) => ({ player })),
          substitutes: bIds.map((player) => ({ player })),
          complete: true,
        }
      : {
          match: m.id,
          side,
          format: 'football-11',
          ...(gkId ? { goalkeeper: gkId } : {}),
          starting: sIds.slice(0, 10).map((player) => ({ player })),
          substitutes: bIds.map((player) => ({ player })),
          complete: true,
        }

  const ex = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: m.id } }, { side: { equals: side } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })

  if (APPLY) {
    if (ex.docs[0]) {
      await payload.update({
        collection: 'lineups',
        id: ex.docs[0].id,
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Updated lineup ${ex.docs[0].id}`)
    } else {
      const created = await payload.create({
        collection: 'lineups',
        data,
        overrideAccess: true,
        context: { skipLineupCopy: true },
      })
      console.log(`✅ Created lineup ${created.id}`)
    }
  } else {
    console.log(
      `[DRY] Would ${ex.docs[0] ? 'update' : 'create'} ${job.sport} lineup (GK=${gkId ? 1 : 0}, starting=${sIds.slice(0, 10).length}, startingMore=${job.sport === 'rugby-15' ? sIds.slice(10, 15).length : 0}, subs=${bIds.length})`,
    )
  }
}

console.log(APPLY ? '=== APPLYING ALL LINEUPS ===' : '=== DRY RUN ===')
for (const j of JOBS) await runJob(j)
if (!APPLY) console.log('\nNext: npx tsx scripts/set-nov20-21-lineups.ts --apply')
process.exit(0)
