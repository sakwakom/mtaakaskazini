import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

type Entry = { name: string; shirtNumber?: number }

type LineupJob = {
  key: string
  teams: string[]
  opps: string[]
  compHints: string[]
  preferGender?: 'male' | 'female'
  requireDate?: boolean
  starters: Entry[]
  subs: Entry[]
}

const JOBS: LineupJob[] = [
  // 1. Lions FC (away/home vs Bondeni FC, Gameweek 3 · Sat 21 Nov)
  {
    key: 'Lions FC vs Bondeni FC (Sat 21 Nov)',
    teams: ['Lions FC', 'Lions Football Club', 'Lions'],
    opps: ['Bondeni FC', 'Bondeni'],
    compHints: [],
    preferGender: 'male',
    requireDate: true,
    starters: [
      { shirtNumber: 13, name: 'Evans Onyango' },
      { shirtNumber: 2, name: 'Paul Okeyo' },
      { shirtNumber: 77, name: 'Amos Wabwile' },
      { shirtNumber: 25, name: 'Jongkuch Aru' },
      { shirtNumber: 33, name: 'Anthony Ambani' },
      { shirtNumber: 68, name: 'Elianu Samson' },
      { shirtNumber: 12, name: 'Martin Simidi' },
      { shirtNumber: 8, name: 'Kibale Dan' },
      { shirtNumber: 21, name: 'Salim Wafula' },
      { shirtNumber: 9, name: 'David Kuir' },
      { shirtNumber: 19, name: 'Gabriel Majok' },
    ],
    subs: [
      { name: 'Ian Kibet' },
      { name: 'Abdurahman Mango' },
      { name: 'Castro Otieno' },
      { name: 'Austine Otieno' },
      { name: 'Shaban Farouk' },
      { name: 'Randy Kipngetich' },
    ],
  },

  // 2. Mathare United Women vs Trinity Starlets (FKF Women Premier League)
  {
    key: 'Mathare United Women vs Trinity Starlets (FWPL)',
    teams: ['Mathare United Women', 'Mathare Women', 'Mathare United'],
    opps: ['Trinity Starlets', 'Trinity'],
    compHints: ['women', 'wpl', 'fwpl'],
    preferGender: 'female',
    requireDate: false,
    starters: [
      { shirtNumber: 27, name: 'Valentine Khwaka' },
      { shirtNumber: 23, name: 'Wincate Kaari' },
      { shirtNumber: 17, name: 'Veronicah Nyambura' },
      { shirtNumber: 32, name: 'Immaculate Wangira' },
      { shirtNumber: 33, name: 'Mollyne Akinyi' },
      { shirtNumber: 18, name: 'Marline Atieno' },
      { shirtNumber: 15, name: 'Bevarline Awuor' },
      { shirtNumber: 3, name: 'Shalin Otieno' },
      { shirtNumber: 10, name: 'Jerrine Adhiambo' },
      { shirtNumber: 14, name: 'Seline Achieng' },
      { shirtNumber: 21, name: 'Gladwell Musungu' },
    ],
    subs: [
      { shirtNumber: 36, name: 'Ivy Makokha' },
      { shirtNumber: 6, name: 'Brenda Onyango' },
      { shirtNumber: 12, name: 'Sharon Juma' },
      { shirtNumber: 16, name: 'Melissa Akinyi' },
      { shirtNumber: 29, name: 'Tabitha Wambui' },
      { shirtNumber: 22, name: 'Wilkister Simiyu' },
      { shirtNumber: 28, name: 'Clotilda Auma' },
      { shirtNumber: 8, name: 'Sylvia Otieno' },
      { shirtNumber: 9, name: 'Mitshel Waithera' },
    ],
  },

  // 3. Teita Estate vs KAPA Fc (Sat 21 Nov)
  {
    key: 'Teita Estate vs KAPA Fc (Sat 21 Nov)',
    teams: ['Teita Estate', 'Teita Estate FC'],
    opps: ['KAPA Fc', 'Kapa FC', 'Kapa'],
    compHints: [],
    preferGender: 'male',
    requireDate: true,
    starters: [
      { shirtNumber: 88, name: 'Evans Musindi' },
      { shirtNumber: 66, name: 'Gift Kirubai' },
      { shirtNumber: 21, name: 'James Odondi' },
      { shirtNumber: 4, name: 'Wilberforce Asiachi' },
      { shirtNumber: 19, name: 'Anwin Agwata' },
      { shirtNumber: 20, name: 'Alex Kombo' },
      { shirtNumber: 87, name: 'Hamisi Fundi' },
      { shirtNumber: 5, name: 'Benard Chika' },
      { shirtNumber: 17, name: 'Tata Yawa' },
      { shirtNumber: 10, name: 'Brian Kipruto' },
      { shirtNumber: 16, name: 'Titus Kapchanga' },
    ],
    subs: [
      { shirtNumber: 22, name: 'Alex Mogaka' },
      { shirtNumber: 90, name: 'Brian Asiomu' },
      { shirtNumber: 15, name: 'Ali Mfaki' },
      { shirtNumber: 34, name: 'Charles Mwadeghu' },
      { shirtNumber: 7, name: 'Lawrence Nyamati' },
      { shirtNumber: 14, name: 'Chrisando Barasa' },
      { shirtNumber: 44, name: 'Geoffrey Onjwati' },
    ],
  },

  // 4. KAPA Fc vs Teita Estate (Sat 21 Nov)
  {
    key: 'KAPA Fc vs Teita Estate (Sat 21 Nov)',
    teams: ['KAPA Fc', 'Kapa FC', 'Kapa'],
    opps: ['Teita Estate', 'Teita Estate FC'],
    compHints: [],
    preferGender: 'male',
    requireDate: true,
    starters: [
      { shirtNumber: 31, name: 'Richard Thomas' },
      { shirtNumber: 14, name: 'Brian Kaya' },
      { shirtNumber: 12, name: 'Nickson Khisa' },
      { shirtNumber: 4, name: 'Daryl Odhiambo' },
      { shirtNumber: 28, name: 'Byron Odhiambo' },
      { shirtNumber: 8, name: 'Kelly Oketch' },
      { shirtNumber: 18, name: 'Patrick Muli' },
      { shirtNumber: 16, name: 'Kennedy Ruth' },
      { shirtNumber: 29, name: 'Wyclife Jaoko' },
      { shirtNumber: 11, name: 'David Musya' },
      { shirtNumber: 26, name: 'Elijah Mwanzia' },
    ],
    subs: [
      { shirtNumber: 1, name: 'Felix Otieno' },
      { shirtNumber: 13, name: 'Clinton Makori' },
      { shirtNumber: 30, name: 'Mark Oliech' },
      { shirtNumber: 23, name: 'Rua Ray' },
      { shirtNumber: 5, name: 'Erick Ujiji' },
      { shirtNumber: 24, name: 'Collins Odawa' },
      { shirtNumber: 27, name: 'Masoud Selemani' },
      { shirtNumber: 19, name: 'Cliff Kasuti' },
      { shirtNumber: 25, name: 'Simon Nyangoto' },
    ],
  },

  // 5. MCF (Mully Children's Family) vs Kariobangi Legends (Sat 21 Nov)
  {
    key: "MCF (Mully Children's Family) vs Kariobangi Legends (Sat 21 Nov)",
    teams: ["Mully Children's Family", 'Mully Childrens Family', 'MCF', 'MCF FC', 'MCF Football Club'],
    opps: ['Kariobangi Legends Youth', 'Kariobangi Legends', 'Legends'],
    compHints: ['div-1', 'division-one', 'zone-b'],
    preferGender: 'male',
    requireDate: true,
    starters: [
      { shirtNumber: 16, name: 'Paul Achugo' },
      { shirtNumber: 26, name: 'Levin Omondi' },
      { shirtNumber: 23, name: 'Andre Muzombo' },
      { shirtNumber: 30, name: 'Meshack Odhiambo' },
      { shirtNumber: 20, name: "Derrick Ndungu'" },
      { shirtNumber: 2, name: 'Lawrence Otieno' },
      { shirtNumber: 9, name: 'Victor Kigotho' },
      { shirtNumber: 8, name: 'Modestine Odhiambo' },
      { shirtNumber: 24, name: 'Paul Odhiambo' },
      { shirtNumber: 25, name: 'Samuel Onyango' },
      { shirtNumber: 17, name: 'Siraj Abdallah' },
    ],
    subs: [
      { name: 'Morgan' },
      { name: 'Ian' },
      { name: 'Humphrey' },
      { name: 'Semambo' },
      { name: 'Illias' },
      { name: 'Konse' },
      { name: 'Wesley' },
      { name: 'Janco' },
      { name: 'Austin' },
      { name: 'Nesta' },
      { name: 'Juma' },
    ],
  },

  // 6. Kariobangi Legends vs MCF (Mully Children's Family) (Sat 21 Nov)
  {
    key: "Kariobangi Legends vs MCF (Mully Children's Family) (Sat 21 Nov)",
    teams: ['Kariobangi Legends Youth', 'Kariobangi Legends', 'Legends'],
    opps: ["Mully Children's Family", 'Mully Childrens Family', 'MCF', 'MCF FC', 'MCF Football Club'],
    compHints: ['div-1', 'division-one', 'zone-b'],
    preferGender: 'male',
    requireDate: true,
    starters: [
      { shirtNumber: 1, name: 'Chege' },
      { shirtNumber: 3, name: 'Sipe' },
      { shirtNumber: 5, name: 'Kelly' },
      { shirtNumber: 7, name: 'Tito' },
      { shirtNumber: 9, name: 'Ting' },
      { shirtNumber: 11, name: 'Davy' },
      { shirtNumber: 13, name: 'Mundia' },
      { shirtNumber: 15, name: 'Okoth' },
      { shirtNumber: 17, name: 'Zamir' },
      { shirtNumber: 19, name: 'Kitheka' },
      { shirtNumber: 21, name: 'Mathenge' },
    ],
    subs: [
      { name: 'Manea' },
      { name: 'Glen' },
      { name: 'Baraza' },
      { name: 'Yogo' },
      { name: 'Ndoti' },
      { name: 'Ricky' },
      { name: 'Derro' },
      { name: 'Ali' },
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

function genderFromTeamOrComp(teamDoc: any, compDoc: any, fallback?: 'male' | 'female') {
  if (teamDoc?.gender === 'women' || teamDoc?.gender === 'female') return 'female'
  if (teamDoc?.gender === 'men' || teamDoc?.gender === 'male') return 'male'
  if (compDoc?.gender === 'women') return 'female'
  if (compDoc?.gender === 'men') return 'male'
  return fallback ?? 'male'
}

function fuzzyPlayer(squad: any[], name: string, usedIds: Set<string>) {
  const c = clean(name)
  if (!c) return null
  const avail = squad.filter((p) => !usedIds.has(String(p.id)))

  const exact = avail.find((p) => clean(p.name) === c)
  if (exact) return { player: exact, mode: 'exact' }

  const rev = c.split(' ').reverse().join(' ')
  const revHit = avail.find((p) => clean(p.name) === rev)
  if (revHit) return { player: revHit, mode: 'reversed' }

  const tokens = c.split(' ').filter((t) => t.length >= 2)
  if (tokens.length >= 2) {
    const multi = avail.find((p) => {
      const pToks = clean(p.name).split(' ')
      return tokens.every((t) => pToks.includes(t))
    })
    if (multi) return { player: multi, mode: 'multi-token' }
  }

  const singleOrLast = tokens[tokens.length - 1]
  if (singleOrLast && singleOrLast.length >= 3) {
    const wordHit = avail.find((p) => clean(p.name).split(' ').includes(singleOrLast))
    if (wordHit) return { player: wordHit, mode: 'token-match' }

    const subHit = avail.find((p) => clean(p.name).includes(singleOrLast))
    if (subHit) return { player: subHit, mode: 'substring' }
  }

  return null
}

async function findBestMatch(job: LineupJob) {
  const where: any = job.requireDate
    ? {
        and: [
          { kickoff: { greater_than_equal: `${TARGET_DATE}T00:00:00+03:00` } },
          { kickoff: { less_than_equal: `${TARGET_DATE}T23:59:59.999+03:00` } },
        ],
      }
    : undefined

  const res = await payload.find({
    collection: 'matches',
    ...(where ? { where } : {}),
    sort: '-kickoff',
    limit: 250,
    depth: 2,
    overrideAccess: true,
  })

  const has = (lbl: unknown, list: string[]) =>
    list.some((x) => {
      const a = clean(lbl)
      const b = clean(x)
      return a && b && (a.includes(b) || b.includes(a))
    })

  const scored = (res.docs as any[])
    .map((m) => {
      const hT = has(m.home, job.teams)
      const aT = has(m.away, job.teams)
      const hO = has(m.home, job.opps)
      const aO = has(m.away, job.opps)

      let score = 0
      let side: 'home' | 'away' | null = null

      if (hT && aO) {
        score = 12
        side = 'home'
      } else if (aT && hO) {
        score = 12
        side = 'away'
      } else if (hT) {
        score = 5
        side = 'home'
      } else if (aT) {
        score = 5
        side = 'away'
      }

      const comp = typeof m.competition === 'object' && m.competition ? m.competition : {}
      const cStr = clean([comp.slug, comp.name, comp.shortName, m.label].filter(Boolean).join(' '))
      if (job.compHints.some((h) => cStr.includes(clean(h)))) score += 5

      const gender = comp.gender
      if (job.preferGender === 'female' && gender === 'women') score += 6
      if (job.preferGender === 'female' && gender === 'men') score -= 10
      if (job.preferGender === 'male' && gender === 'women') score -= 4

      return { m, side, score, comp }
    })
    .filter((x) => x.score > 0 && x.side)

  scored.sort((a, b) => b.score - a.score)
  return scored[0] ?? null
}

async function runJob(job: LineupJob) {
  console.log(`\n=== ${job.key} ===`)
  const found = await findBestMatch(job)
  if (!found) {
    console.warn(`⚠️ No matching fixture found for "${job.key}".`)
    return
  }

  const { m, side, comp } = found
  const teamObj = side === 'home' ? m.homeTeam : m.awayTeam
  let teamId = idOf(teamObj)

  if (!teamId) {
    for (const c of job.teams) {
      const tRes = await payload.find({
        collection: 'teams',
        where: { or: [{ name: { like: c } }, { displayName: { like: c } }] },
        limit: 5,
        depth: 0,
        overrideAccess: true,
      })
      if (tRes.docs[0]) {
        teamId = tRes.docs[0].id
        break
      }
    }
  }

  if (!teamId) {
    console.warn(`⚠️ Matched fixture ${m.id} (${m.home} vs ${m.away}) but could not resolve teamId.`)
    return
  }

  const teamDoc =
    typeof teamObj === 'object' && teamObj
      ? teamObj
      : await payload
          .findByID({ collection: 'teams', id: teamId, depth: 0, overrideAccess: true })
          .catch(() => null)

  const playerGender = genderFromTeamOrComp(teamDoc, comp, job.preferGender)

  console.log(
    `Fixture: ${m.label ?? `${m.home} vs ${m.away}`} (ID: ${m.id}) | Comp: ${comp?.name ?? 'n/a'} (${comp?.gender ?? 'unset'}) | Side: ${side} | TeamID: ${teamId} | Gender: ${playerGender}`,
  )

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: teamId } },
    limit: 300,
    depth: 0,
    overrideAccess: true,
  })
  const squad: any[] = [...squadRes.docs]
  const usedIds = new Set<string>()

  const resolveEntry = async (entry: Entry, role: 'STARTER' | 'SUB'): Promise<string | null> => {
    // 1. Strict shirt-number lookup first (only if not already assigned in this lineup)
    if (typeof entry.shirtNumber === 'number') {
      const unusedShirtHit = squad.find(
        (p) => Number(p.shirtNumber) === Number(entry.shirtNumber) && !usedIds.has(String(p.id)),
      )
      if (unusedShirtHit) {
        usedIds.add(String(unusedShirtHit.id))
        const note = clean(unusedShirtHit.name) !== clean(entry.name) ? ` [poster: "${entry.name}"]` : ''
        console.log(`  [${role} #${entry.shirtNumber}] SHIRT MATCH -> ${unusedShirtHit.name} (${unusedShirtHit.id})${note}`)
        return unusedShirtHit.id
      }
    }

    // 2. Fuzzy name match when shirt number is absent or already used
    const fz = fuzzyPlayer(squad, entry.name, usedIds)
    if (fz) {
      usedIds.add(String(fz.player.id))
      const tag = typeof entry.shirtNumber === 'number' ? `#${entry.shirtNumber}` : 'NO#'
      console.log(`  [${role} ${tag}] FUZZY (${fz.mode}) "${entry.name}" -> ${fz.player.name} (${fz.player.id})`)
      return fz.player.id
    }

    // 3. Create new squad player only if neither shirt number nor fuzzy match exists
    const shirtTag = typeof entry.shirtNumber === 'number' ? `#${entry.shirtNumber}` : 'NO#'
    if (!APPLY) {
      console.log(`  [${role} ${shirtTag}] [DRY CREATE] "${entry.name}" (team=${teamId}, gender=${playerGender})`)
      return null
    }

    const created: any = await payload.create({
      collection: 'squad-players',
      data: {
        name: entry.name,
        team: teamId,
        gender: playerGender,
        ...(typeof entry.shirtNumber === 'number' ? { shirtNumber: entry.shirtNumber } : {}),
      } as any,
      overrideAccess: true,
    })
    squad.push(created)
    usedIds.add(String(created.id))
    console.log(`  [${role} ${shirtTag}] [CREATED] "${created.name}" (${created.id})`)
    return created.id
  }

  const starterIds: string[] = []
  for (const s of job.starters) {
    const id = await resolveEntry(s, 'STARTER')
    if (id) starterIds.push(id)
  }

  const subIds: string[] = []
  for (const b of job.subs) {
    const id = await resolveEntry(b, 'SUB')
    if (id) subIds.push(id)
  }

  console.log(`[DRY] Staged ${starterIds.length} starters, ${subIds.length} subs for match ${m.id} (${side})`)
}

console.log('=== DRY RUN ONLY (NO --apply) ===\n')
for (const job of JOBS) {
  await runJob(job)
}
process.exit(0)
