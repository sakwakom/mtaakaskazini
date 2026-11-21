import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })
const TARGET_DATE = '2026-11-21'

type SquadItem = { name: string; shirtNumber: number }

type RugbyJob = {
  key: string
  teams: string[]
  opps: string[]
  compHint: string
  starters: SquadItem[]
  subs: SquadItem[]
}

const JOBS: RugbyJob[] = [
  // 1. Daystar Falcons vs Menengai Oilers (Kenya Cup)
  {
    key: 'Daystar Falcons (Kenya Cup)',
    teams: ['Daystar Falcons', 'Daystar Rugby', 'Daystar'],
    opps: ['Menengai Oilers', 'Oilers'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Geylord Ngasi', shirtNumber: 1 },
      { name: 'Emmanuel Adoyo', shirtNumber: 2 },
      { name: 'Erick Juma', shirtNumber: 3 },
      { name: 'Wilson Otieno', shirtNumber: 4 },
      { name: 'Gavan Lebai', shirtNumber: 5 },
      { name: 'Steven Muhoto', shirtNumber: 6 },
      { name: 'Bruno Miluvi', shirtNumber: 7 },
      { name: 'Emmanuel Marakha', shirtNumber: 8 },
      { name: 'Vincent Omuroka', shirtNumber: 9 },
      { name: 'Eddy Wambugu', shirtNumber: 10 },
      { name: 'Victor Wabuti', shirtNumber: 11 },
      { name: 'Elijah Wasike', shirtNumber: 12 },
      { name: 'Elvis Sande', shirtNumber: 13 },
      { name: 'Chris Obuya', shirtNumber: 14 },
      { name: 'Dennis Munyasia', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Hosea Simiyu', shirtNumber: 16 },
      { name: 'Angel Liengo', shirtNumber: 17 },
      { name: 'Kieran Asila', shirtNumber: 18 },
      { name: 'Randy Otuoma', shirtNumber: 19 },
      { name: 'Brian Ouma', shirtNumber: 20 },
      { name: 'Moses Keragori', shirtNumber: 21 },
      { name: 'Reagan Williams', shirtNumber: 22 },
      { name: 'Robbin Wanyama', shirtNumber: 23 },
    ],
  },

  // 2. Menengai Oilers ESS (ESS)
  {
    key: 'Menengai Oilers II (ESS)',
    teams: ['Menengai Oilers II', 'Oilers II', 'Menengai Oilers ESS', 'Menengai Oilers', 'Oilers'],
    opps: ['Daystar Falcons II', 'Daystar II', 'Daystar Falcons', 'Daystar'],
    compHint: 'eric-shirley',
    starters: [
      { name: 'Byron Cornel', shirtNumber: 1 },
      { name: 'Justin Lunale', shirtNumber: 2 },
      { name: 'Bruce Endovo', shirtNumber: 3 },
      { name: 'Wallace Onyango', shirtNumber: 4 },
      { name: 'Eugene Etale', shirtNumber: 5 },
      { name: 'Eric Omanga', shirtNumber: 6 },
      { name: 'James Asanga', shirtNumber: 7 },
      { name: 'Elkeans Musonye', shirtNumber: 8 },
      { name: 'Thomas Ombasa', shirtNumber: 9 },
      { name: 'Veron Kaburu', shirtNumber: 10 },
      { name: 'Willison Tonya', shirtNumber: 11 },
      { name: 'Calvin Mulewa', shirtNumber: 12 },
      { name: 'Lorent Ouma', shirtNumber: 13 },
      { name: 'Abdul Onyango', shirtNumber: 14 },
      { name: 'Meshack Andale', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Kevin Mukoyani', shirtNumber: 16 },
      { name: 'Levis Waweru', shirtNumber: 17 },
      { name: 'Tony Rebel', shirtNumber: 18 },
      { name: 'Ibrahim Ayoo', shirtNumber: 19 },
      { name: 'Emmanuel Mulindo', shirtNumber: 20 },
      { name: 'Andrew Odero', shirtNumber: 21 },
      { name: 'Brian Oyugi', shirtNumber: 22 },
      { name: 'Simon Kimani', shirtNumber: 23 },
    ],
  },

  // 3. Menengai Oilers vs Daystar Falcons (Kenya Cup)
  {
    key: 'Menengai Oilers (Kenya Cup)',
    teams: ['Menengai Oilers', 'Oilers'],
    opps: ['Daystar Falcons', 'Daystar Rugby', 'Daystar'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Destrious Ifedha', shirtNumber: 1 },
      { name: 'Celestine Mboi', shirtNumber: 2 },
      { name: 'Vincent Mwikali', shirtNumber: 3 },
      { name: 'Collins Kabayo', shirtNumber: 4 },
      { name: 'Argwings Ongili', shirtNumber: 5 },
      { name: 'Abdon Jada', shirtNumber: 6 },
      { name: 'Nelson Makokha', shirtNumber: 7 },
      { name: 'Amos Obae', shirtNumber: 8 },
      { name: 'Collins Okoth', shirtNumber: 9 },
      { name: 'Moses Ajak', shirtNumber: 10 },
      { name: 'Beldad Ogeta', shirtNumber: 11 },
      { name: 'Paul Mutsami', shirtNumber: 12 },
      { name: 'Brian Achacha', shirtNumber: 13 },
      { name: 'Alvin Khavoli', shirtNumber: 14 },
      { name: 'Philip Okeyo', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Emmanuel Mulindo', shirtNumber: 16 },
      { name: 'Allan Ochieng', shirtNumber: 17 },
      { name: 'Bruce Endovo', shirtNumber: 18 },
      { name: 'Ibrahim Ayoo', shirtNumber: 19 },
      { name: 'Chrispine Shitundo', shirtNumber: 20 },
      { name: 'Andrew Odero', shirtNumber: 21 },
      { name: 'Brian Oyugi', shirtNumber: 22 },
      { name: 'Abdul Onyango', shirtNumber: 23 },
    ],
  },

  // 4. Impala RFC vs Nondescripts RFC (Kenya Cup)
  {
    key: 'Impala RFC (Kenya Cup)',
    teams: ['Impala RFC', 'Impala Saracens', 'Impala'],
    opps: ['Nondescripts RFC', 'Nondescripts', 'Nondies'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Akaranga Warren', shirtNumber: 1 },
      { name: 'Mwangi Dalvin', shirtNumber: 2 },
      { name: 'Ochieng Brian', shirtNumber: 3 },
      { name: 'Opar Benjamin', shirtNumber: 4 },
      { name: 'Onduso Leon', shirtNumber: 5 },
      { name: 'Arigi Billy', shirtNumber: 6 },
      { name: 'Valentino Cosmas', shirtNumber: 7 },
      { name: 'Onyango Gerald', shirtNumber: 8 },
      { name: 'Barasa Keith', shirtNumber: 9 },
      { name: 'Opar Brian', shirtNumber: 10 },
      { name: 'Oronje Cedric', shirtNumber: 11 },
      { name: 'Ogot Bonface', shirtNumber: 12 },
      { name: 'Wabwire Peter', shirtNumber: 13 },
      { name: 'Makiya Timothy', shirtNumber: 14 },
      { name: 'Ongo Quinto', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Rabach Henry', shirtNumber: 16 },
      { name: 'Kipkemboi Collins', shirtNumber: 17 },
      { name: 'Ngige Tariq', shirtNumber: 18 },
      { name: 'Asante Richard', shirtNumber: 19 },
      { name: 'Kopondo Eric', shirtNumber: 20 },
      { name: 'Soi Israel', shirtNumber: 21 },
      { name: 'Kuria Karanja', shirtNumber: 22 },
      { name: 'Mutuku Patrick', shirtNumber: 23 },
    ],
  },

  // 5. Impala Boks vs Nondies II (ESS)
  {
    key: 'Impala II (ESS)',
    teams: ['Impala Boks', 'Impala II', 'Impala Saracens II', 'Impala'],
    opps: ['Nondies II', 'Nondescripts II', 'Nondies'],
    compHint: 'eric-shirley',
    starters: [
      { name: 'Mutethia Mark', shirtNumber: 1 },
      { name: 'Victor Prince', shirtNumber: 2 },
      { name: 'Muga Stephen', shirtNumber: 3 },
      { name: 'Ogeto Denis', shirtNumber: 4 },
      { name: 'Atonya Bramweli', shirtNumber: 5 },
      { name: 'Odongo Adonijah', shirtNumber: 6 },
      { name: 'Otundo Austine', shirtNumber: 7 },
      { name: 'Jomo Kevin', shirtNumber: 8 },
      { name: 'Omwaga Michael', shirtNumber: 9 },
      { name: 'Hinga Conrad', shirtNumber: 10 },
      { name: 'Waithaka David', shirtNumber: 11 },
      { name: 'Asena Evan', shirtNumber: 12 },
      { name: 'Ouma Mofat', shirtNumber: 13 },
      { name: 'Omondi Elvis', shirtNumber: 14 },
      { name: 'Genga Ambrose', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Butichio Ryan', shirtNumber: 16 },
      { name: 'Kairo Joe', shirtNumber: 17 },
      { name: 'Opiyo Stephen', shirtNumber: 18 },
      { name: 'Okwili Calvin', shirtNumber: 19 },
      { name: 'Shimoli Andrew', shirtNumber: 20 },
      { name: 'Omondi Fredrick', shirtNumber: 21 },
      { name: 'Ochieng Jeff', shirtNumber: 22 },
      { name: 'Kagoni Felix', shirtNumber: 23 },
    ],
  },

  // 6. JKUAT Cougars vs Nakuru RFC (Kenya Cup)
  {
    key: 'JKUAT Cougars (Kenya Cup)',
    teams: ['JKUAT Cougars', 'Cougars'],
    opps: ['Nakuru RFC', 'Nakuru'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Isaac Wekulo', shirtNumber: 1 },
      { name: 'Bonnke Nwangi', shirtNumber: 2 },
      { name: 'Roy Ndungu', shirtNumber: 3 },
      { name: 'Janai Elias', shirtNumber: 4 },
      { name: 'Houstone Omondi', shirtNumber: 5 },
      { name: 'Powell Otolo', shirtNumber: 6 },
      { name: 'Robert Manyara', shirtNumber: 7 },
      { name: 'Clyde Nyayoto', shirtNumber: 8 },
      { name: 'Mike Makau', shirtNumber: 9 },
      { name: 'Smith Muhoya', shirtNumber: 10 },
      { name: 'Karl Omitto', shirtNumber: 11 },
      { name: 'Sammy Ochieng', shirtNumber: 12 },
      { name: 'Sammuel Odhiambo', shirtNumber: 13 },
      { name: 'Erick Muru', shirtNumber: 14 },
      { name: 'Davies Masinga', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Philip Macharia', shirtNumber: 16 },
      { name: 'Lennox Allan', shirtNumber: 17 },
      { name: 'Evans Baraka', shirtNumber: 18 },
      { name: 'Hanington Ochieng', shirtNumber: 19 },
      { name: 'Shaddy Odhiambo', shirtNumber: 20 },
      { name: 'Mike Macharia', shirtNumber: 21 },
      { name: 'Dave Amani', shirtNumber: 22 },
      { name: 'Ian Ndwiga', shirtNumber: 23 },
    ],
  },

  // 7. KU Blakblad vs Mwamba RFC (Kenya Cup) - starts with Austin Adero
  {
    key: 'KU Blakblad (Kenya Cup)',
    teams: ['KU Blakblad', 'KU Blak Blad', 'Blakblad', 'Blak Blad'],
    opps: ['Mwamba RFC', 'Mwamba Rugby', 'Mwamba'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Austin Adero', shirtNumber: 1 },
      { name: 'Brian Shile', shirtNumber: 2 },
      { name: 'Brian Kidake', shirtNumber: 3 },
      { name: 'Henry Juma', shirtNumber: 4 },
      { name: 'Rodgers Okoth', shirtNumber: 5 },
      { name: 'David Njiraini', shirtNumber: 6 },
      { name: 'Odhiambo Steve', shirtNumber: 7 },
      { name: 'Bryson Ogamba', shirtNumber: 8 },
      { name: 'Derrick Masese', shirtNumber: 9 },
      { name: 'Gabriel Otete', shirtNumber: 10 },
      { name: 'David Ochieng', shirtNumber: 11 },
      { name: 'David Singa', shirtNumber: 12 },
      { name: 'Claude Nyamiro', shirtNumber: 13 },
      { name: 'Arcadias Khwesa', shirtNumber: 14 },
      { name: 'Elvis Otete', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Ian Agura', shirtNumber: 16 },
      { name: 'Lowell Mwanika', shirtNumber: 17 },
      { name: 'Dancan Odhiambo', shirtNumber: 18 },
      { name: 'Edwin Obare', shirtNumber: 18 },
      { name: 'Obat Kuke', shirtNumber: 20 },
      { name: 'Benjamin Rugar', shirtNumber: 21 },
      { name: 'Kelvin Gathu', shirtNumber: 22 },
      { name: 'Abel Oyaro', shirtNumber: 23 },
    ],
  },

  // 8. KU Blak Blad II vs Mwamba II (ESS) - starts with Moses Kimathi
  {
    key: 'KU Blak Blad II (ESS)',
    teams: ['KU Blak Blad II', 'KU Blakblad II', 'Blak Blad II', 'Blakblad II', 'KU Blakblad', 'Blak Blad'],
    opps: ['Mwamba II', 'Mwamba RFC II', 'Mwamba ESS', 'Mwamba'],
    compHint: 'eric-shirley',
    starters: [
      { name: 'Moses Kimathi', shirtNumber: 1 },
      { name: 'Prestine Anjetsa', shirtNumber: 2 },
      { name: 'Jesse Kubae', shirtNumber: 3 },
      { name: 'Maurice Otieno', shirtNumber: 4 },
      { name: 'Douglas Okumu', shirtNumber: 5 },
      { name: 'Ray Okenye', shirtNumber: 6 },
      { name: 'Shadrack Masiga', shirtNumber: 7 },
      { name: 'Cyprian Dawa', shirtNumber: 8 },
      { name: 'Mark Gachau', shirtNumber: 9 },
      { name: 'Ian Kitutu', shirtNumber: 10 },
      { name: 'Jonathan Akatal', shirtNumber: 11 },
      { name: 'Samuel Onyancha', shirtNumber: 12 },
      { name: 'Meja Mulongo', shirtNumber: 13 },
      { name: 'Aden Noor', shirtNumber: 14 },
      { name: 'Terry Okumu', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Christopher Mutsoli', shirtNumber: 16 },
      { name: 'Floyd Aluvisia', shirtNumber: 17 },
      { name: 'James Kuria', shirtNumber: 18 },
      { name: 'Isaac Oiko', shirtNumber: 19 },
      { name: 'Chris Opiyo', shirtNumber: 20 },
      { name: 'Paul Juma', shirtNumber: 21 },
      { name: 'Peter Oduor', shirtNumber: 22 },
      { name: 'Derrick Olela', shirtNumber: 23 },
    ],
  },

  // 9. Nondescripts RFC vs Impala RFC (Kenya Cup)
  {
    key: 'Nondescripts RFC (Kenya Cup)',
    teams: ['Nondescripts RFC', 'Nondescripts', 'Nondies'],
    opps: ['Impala RFC', 'Impala Saracens', 'Impala'],
    compHint: 'kenya-cup',
    starters: [
      { name: 'Jacktone Omanje', shirtNumber: 1 },
      { name: 'Zackary Maroa', shirtNumber: 2 },
      { name: 'Ken Nyakundi', shirtNumber: 3 },
      { name: 'Bill Abuom', shirtNumber: 4 },
      { name: 'Adrian Wallace', shirtNumber: 5 },
      { name: 'Maxwell Kipsang', shirtNumber: 6 },
      { name: 'Fred Shisia', shirtNumber: 7 },
      { name: 'Tony Owuor', shirtNumber: 8 },
      { name: 'Ian Mumbwani', shirtNumber: 9 },
      { name: 'Timothy Lugalia', shirtNumber: 10 },
      { name: 'Daniel Okito', shirtNumber: 11 },
      { name: 'Chris Ojiambo', shirtNumber: 12 },
      { name: 'Victor Rogena', shirtNumber: 13 },
      { name: 'Timothy Omondi', shirtNumber: 14 },
      { name: 'Fidens Tony', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Bonnie Ochieng', shirtNumber: 16 },
      { name: 'Elisha Koronya', shirtNumber: 17 },
      { name: 'James Kubasu', shirtNumber: 18 },
      { name: 'Hillary Baraza', shirtNumber: 19 },
      { name: 'Geoffrey Magoro', shirtNumber: 20 },
      { name: 'Brian Amaitsa', shirtNumber: 21 },
      { name: 'Martin Juma', shirtNumber: 22 },
      { name: 'Saidi Sumba', shirtNumber: 23 },
    ],
  },

  // 10. Nondescripts II (ESS)
  {
    key: 'Nondescripts II (ESS)',
    teams: ['Nondescripts II', 'Nondies II', 'Nondescripts'],
    opps: ['Impala II', 'Impala Boks', 'Impala Saracens II', 'Impala'],
    compHint: 'eric-shirley',
    starters: [
      { name: 'Yusuf Abdulahi', shirtNumber: 1 },
      { name: 'Kenji Musiega', shirtNumber: 2 },
      { name: 'Christopher Omollo', shirtNumber: 3 },
      { name: 'Ryan Odua', shirtNumber: 4 },
      { name: 'Mike Okello', shirtNumber: 5 },
      { name: 'Rowan Ambani', shirtNumber: 6 },
      { name: 'Joseph Ochieng', shirtNumber: 7 },
      { name: 'Clive Akello', shirtNumber: 8 },
      { name: 'Edward Owiti', shirtNumber: 9 },
      { name: 'Kinyua Waiyaki', shirtNumber: 10 },
      { name: 'Owen Amalemba', shirtNumber: 11 },
      { name: 'Mike Orwa', shirtNumber: 12 },
      { name: 'Clavins Musamari', shirtNumber: 13 },
      { name: 'T. Mayodi', shirtNumber: 14 },
      { name: 'Calvin Sheunda', shirtNumber: 15 },
    ],
    subs: [
      { name: 'Stephen Owino', shirtNumber: 16 },
      { name: 'Godfrey Oyare', shirtNumber: 17 },
      { name: 'Ambrose Ouko', shirtNumber: 18 },
      { name: 'James Okanga', shirtNumber: 19 },
      { name: 'James Mungai', shirtNumber: 20 },
      { name: 'Katoni Allen', shirtNumber: 21 },
      { name: 'Marcus Joram', shirtNumber: 22 },
      { name: 'Godfrey Oulo', shirtNumber: 23 },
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

async function findMatch(job: RugbyJob) {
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

async function runJob(job: RugbyJob) {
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

console.log(APPLY ? '=== APPLYING NOV 21 RUGBY LINEUPS ===' : '=== DRY RUN ===')
for (const j of JOBS) await runJob(j)
if (!APPLY) console.log('\nNext: npx tsx scripts/set-nov21-rugby-lineups.ts --apply')
process.exit(0)
