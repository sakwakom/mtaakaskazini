import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// 1. CHANGE THIS TO THE TEAM YOU ARE FIXING
const TEAM_SEARCH_NAME = 'Police FC' 

// 2. PASTE THE MATCHES AND PLAYERS HERE
const MATCHES = [
  {
    date: '2026-10-11',
    label: '11 Oct 2026',
    gk: { shirt: 35, name: 'J. Ochieng' },
    starters: [
      { shirt: 22, name: 'B. Badi' }, { shirt: 38, name: 'H. Malonga' }, 
      // ... add 10 total starters
    ],
    subs: [
      'Ogembo', 'Oduor', 
      // ... add subs (names or {shirt, name})
    ]
  },
  // ... add more match objects
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? `=== APPLYING ${TEAM_SEARCH_NAME} LINEUPS ===\n` : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: TEAM_SEARCH_NAME } },
    limit: 5,
    depth: 0,
  })
  const team = teams.docs[0]
  
  if (!team) {
    console.error(`❌ ${TEAM_SEARCH_NAME} not found in Teams collection.`)
    process.exit(1)
  }
  console.log(`Found Team: ${team.name} (ID: ${team.id})`)

  const squadRes = await payload.find({
    collection: 'squad-players',
    where: { team: { equals: team.id } },
    limit: 100,
    depth: 0,
  })
  const squad = squadRes.docs
  console.log(`Loaded ${squad.length} squad players.\n`)

  let dryRunId = -1 

  const resolvePlayer = async (p) => {
    const name = typeof p === 'string' ? p : p.name;
    const shirt = typeof p === 'object' ? p.shirt : null;
    const c = cleanName(name);

    // 1. Match by exact name
    let found = squad.find(x => cleanName(x.name) === c);
    if (found) return found.id;

    // 2. Match by shirt number
    if (shirt) {
      found = squad.find(x => x.shirtNumber === shirt);
      if (found) return found.id;
    }

    // 3. Fallback by last name
    const lastName = c.split(' ').pop();
    if (lastName.length > 2) {
      found = squad.find(x => cleanName(x.name).split(' ').includes(lastName));
      if (found) return found.id;
    }

    // 4. Create missing player
    if (APPLY) {
      console.log(`   + Creating missing player: ${name} ${shirt ? `(#${shirt})` : ''}`);
      const newP = await payload.create({
        collection: 'squad-players',
        data: { name, team: team.id, gender: team.gender === 'women' ? 'female' : 'male', ...(shirt ? { shirtNumber: shirt } : {}) },
        overrideAccess: true
      });
      squad.push(newP);
      return newP.id;
    } else {
      console.log(`   [DRY] would create missing player: ${name} ${shirt ? `(#${shirt})` : ''}`);
      return dryRunId--;
    }
  }

  let updatedCount = 0

  for (const m of MATCHES) {
    console.log(`--- Processing: ${m.label} ---`)
    
    const startOfDay = `${m.date}T00:00:00+03:00`
    const endOfDay = `${m.date}T23:59:59.999+03:00`

    const matchesRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { kickoff: { greater_than_equal: startOfDay } },
          { kickoff: { less_than_equal: endOfDay } },
          { or: [{ homeTeam: { equals: team.id } }, { awayTeam: { equals: team.id } }] }
        ]
      },
      depth: 0,
      limit: 1
    })

    const match = matchesRes.docs[0]
    if (!match) {
      console.log(`   ❌ Match not found for date ${m.date}. Skipping.\n`)
      continue
    }

    const side = String(match.homeTeam) === String(team.id) || (match.homeTeam && String(match.homeTeam.id) === String(team.id)) ? 'home' : 'away'
    console.log(`   Found Match: ${match.label || match.id} (${team.name} is ${side})`)

    const existingRes = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
      limit: 1,
      depth: 0
    })
    const existingLineup = existingRes.docs[0]

    const gkId = await resolvePlayer(m.gk)
    const starterIds = []
    for (const p of m.starters) starterIds.push(await resolvePlayer(p))
    
    const subIds = []
    const usedIds = new Set([gkId, ...starterIds])
    for (const p of m.subs) {
      const id = await resolvePlayer(p)
      if (usedIds.has(id)) {
        console.log(`   ⚠️ Skipping duplicate player: ${typeof p === 'string' ? p : p.name}`)
      } else {
        subIds.push(id)
        usedIds.add(id)
      }
    }

    const lineupData = {
      match: match.id,
      side: side,
      goalkeeper: gkId,
      starting: starterIds.map(id => ({ player: id })),
      substitutes: subIds.map(id => ({ player: id })),
      complete: true
    }

    if (APPLY) {
      if (existingLineup) {
        await payload.update({ collection: 'lineups', id: existingLineup.id, data: lineupData, overrideAccess: true })
        console.log(`   ✅ Updated existing lineup`)
      } else {
        await payload.create({ collection: 'lineups', data: lineupData, overrideAccess: true })
        console.log(`   ✅ Created new lineup`)
      }
      updatedCount++
    } else {
      console.log(`   [DRY] ${existingLineup ? 'would update' : 'would create'} lineup with ${starterIds.length} starters and ${subIds.length} subs.`)
    }
    console.log('')
  }

  console.log('=== SUMMARY ===')
  console.log(APPLY ? `Successfully processed ${updatedCount} lineups.` : `Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })