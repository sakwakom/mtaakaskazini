import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

type SquadItem = { name: string; shirtNumber: number }

type LineupJob = {
  key: string
  teams: string[]
  opps: string[]
  compHint: string
  starters: SquadItem[]
  subs: SquadItem[]
}

const JOBS: LineupJob[] = [
  {
    key: 'Kabras RFC (Kenya Cup)',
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
  {
    key: 'AP Warriors (KRU Championship)',
    teams: ['AP Warriors', 'A.P Warriors', 'Administration Police'],
    opps: ['MMUST RFC', 'MMUST', 'Masinde Muliro'],
    compHint: 'championship',
    starters: [
      { name: 'Leonard Bonke', shirtNumber: 1 },
      { name: 'Habil Memba', shirtNumber: 2 },
      { name: 'Kelvin Sollo', shirtNumber: 3 },
      { name: 'Elvis Adema', shirtNumber: 4 },
      { name: 'Dennis Olando', shirtNumber: 5 },
      { name: 'William Nyang', shirtNumber: 6 },
      { name: 'Elisha Ngare', shirtNumber: 7 },
      { name: 'Daniel Karugu', shirtNumber: 8 },
      { name: 'James Odhiambo', shirtNumber: 9 },
      { name: 'Ephaim Papai', shirtNumber: 10 },
      { name: 'Glen Amunga', shirtNumber: 11 },
      { name: 'Stephen Omondi', shirtNumber: 12 },
      { name: 'Goodwill Oduor', shirtNumber: 13 },
      { name: 'Brian Caleb', shirtNumber: 14 },
      { name: 'Delvin Abuga', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Fredric Mtuku', shirtNumber: 16 },
      { name: 'Calvin Vulimu', shirtNumber: 17 },
      { name: 'Oliver Moses', shirtNumber: 18 },
      { name: 'Emmanuel Joseph', shirtNumber: 19 },
      { name: 'Mike Onuko', shirtNumber: 20 },
      { name: 'Shaphan Ochieng', shirtNumber: 21 },
      { name: 'Kelvin Kiruja', shirtNumber: 22 },
      { name: 'Gidion Bunyasi', shirtNumber: 23 },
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

async function findMatch(job: LineupJob) {
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { kickoff: { greater_than_equal: `${TARGET_DATE}T00:00:00+03:00` } },
        { kickoff: { less_than_equal: `${TARGET_DATE}T23:59:59.999+03:00` } },
      ],
    },
    sort: 'kickoff',
    limit: 100,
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
  return scored[0] ?? null
}

async function runJob(job: LineupJob) {
  console.log(`\n--- ${job.key} ---`)
  const found = await findMatch(job)
  if (!found) {
    console.error(`❌ Fixture not found on ${TARGET_DATE} for ${job.key}`)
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

  console.log(`Match: ${m.label ?? `${m.home} vs ${m.away}`} (ID: ${m.id}) | Side: ${side} | Team: ${teamId}`)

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
    const c = clean(item.name)
    const rev = c.split(' ').reverse().join(' ')
    const hit = squad.find(
      (p) => !usedIds.has(String(p.id)) && (clean(p.name) === c || clean(p.name) === rev),
    )

    if (hit) {
      usedIds.add(String(hit.id))
      console.log(`  [MATCH] ${item.name} -> ${hit.name} (${hit.id})`)
      return hit.id
    }

    const useShirt = !shirts.has(item.shirtNumber) ? item.shirtNumber : undefined
    if (typeof useShirt === 'number') shirts.add(useShirt)

    if (!APPLY) {
      console.log(`  [DRY CREATE] ${item.name} (#${useShirt ?? 'omit'})`)
      return null
    }

    const made: any = await payload.create({
      collection: 'squad-players',
      data: {
        name: item.name,
        team: teamId,
        ...(typeof useShirt === 'number' ? { shirtNumber: useShirt } : {}),
      } as any,
      overrideAccess: true,
    })
    squad.push(made)
    usedIds.add(String(made.id))
    console.log(`  [CREATED] ${made.name} (${made.id}, #${useShirt ?? 'omit'})`)
    return made.id
  }

  const sIds: string[] = []
  for (const p of job.starters) {
    const id = await ensurePlayer(p)
    if (id) sIds.push(id)
  }

  const bIds: string[] = []
  for (const p of job.subs) {
    const id = await ensurePlayer(p)
    if (id) bIds.push(id)
  }

  const data: any = {
    match: m.id,
    side,
    format: 'rugby-15',
    starting: sIds.slice(0, 10).map((player) => ({ player })),
    startingMore: sIds.slice(10, 15).map((player) => ({ player })),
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
    console.log(`[DRY] Would ${ex.docs[0] ? 'update' : 'create'} lineup (15 starters, 8 subs, format=rugby-15)`)
  }
}

console.log(APPLY ? '=== APPLYING KABRAS & AP WARRIORS LINEUPS ===' : '=== DRY RUN ===')
for (const j of JOBS) await runJob(j)
if (!APPLY) console.log('\nNext: npx tsx scripts/set-kabras-apwarriors-nov21.ts --apply')
process.exit(0)
