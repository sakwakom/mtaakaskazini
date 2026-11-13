import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const MATCHES = [
  {
    date: '2026-11-08',
    label: '08 Nov 2026',
    gk: { shirt: 13, name: 'John Njau' },
    starters: [
      { shirt: 3, name: 'Faustine Ojiambo' }, { shirt: 77, name: 'John Ouma' }, { shirt: 22, name: 'Elvis Osok' },
      { shirt: 28, name: 'Dimpol Omamo' }, { shirt: 6, name: 'Elvis Noor' }, { shirt: 4, name: 'Vincent Wasambo' },
      { shirt: 32, name: 'Brian Ouma' }, { shirt: 34, name: 'Barrack Owino' }, { shirt: 7, name: 'Mark Shaban' },
      { shirt: 14, name: 'Brian Yakhama' }
    ],
    subs: ['Omusinde', 'Mwema', 'Isaac Dok', 'Teddy Trevor', 'Rodgers', 'Karis', 'Olilo', 'Barrack']
  },
  {
    date: '2026-11-02',
    label: '02 Nov 2026',
    gk: { shirt: 13, name: 'John Njau' },
    starters: [
      { shirt: 3, name: 'Faustine Ojiambo' }, { shirt: 77, name: 'John Ouma' }, { shirt: 22, name: 'Elvis Osok' },
      { shirt: 28, name: 'Dimpol Omamo' }, { shirt: 6, name: 'Elvis Noor' }, { shirt: 4, name: 'Vincent Wasambo' },
      { shirt: 32, name: 'Brian Ouma' }, { shirt: 34, name: 'Barrack Owino' }, { shirt: 14, name: 'Brian Yakhama' },
      { shirt: 24, name: 'Robert Karisa' }
    ],
    subs: ['Sitawa', 'Isaac Ondiek', 'Teddy Dok', 'Marita', 'Mark Shaban', 'Karis', 'Rodgers']
  },
  {
    date: '2026-10-28',
    label: '28 Oct 2026',
    gk: { shirt: 13, name: 'John Njau' },
    starters: [
      { shirt: 22, name: 'Elvis Osok' }, { shirt: 28, name: 'Dimpol Omamo' }, { shirt: 3, name: 'Faustine Ojiambo' },
      { shirt: 77, name: 'John Ouma' }, { shirt: 6, name: 'Elvis Noor' }, { shirt: 4, name: 'Vincent Wasambo' },
      { shirt: 34, name: 'Barrack Owino' }, { shirt: 24, name: 'Robert Karisa' }, { shirt: 14, name: 'Brian Yakhama' },
      { shirt: 32, name: 'Brian Ouma' }
    ],
    subs: ['Sitawa', 'Mwema', 'Wasega', 'Jackson Macharia', 'Teddy Trevor', { shirt: 50, name: 'Isaak Otieno Wasambo' }, 'Mark Shaban', 'Teddy Dok', 'Marita']
  },
  {
    date: '2026-10-23',
    label: '23 Oct 2026',
    gk: { shirt: 13, name: 'John Njau' },
    starters: [
      { shirt: 22, name: 'Elvis Osok' }, { shirt: 28, name: 'Dimpol Omamo' }, { shirt: 3, name: 'Faustine Ojiambo' },
      { shirt: 77, name: 'John Ouma' }, { shirt: 6, name: 'Elvis Noor' }, { shirt: 4, name: 'Vincent Wasambo' },
      { shirt: 34, name: 'Barrack Owino' }, { shirt: 24, name: 'Robert Karisa' }, { shirt: 14, name: 'Brian Yakhama' },
      { shirt: 32, name: 'Brian Ouma' }
    ],
    subs: ['Sitawa', 'Mwema', 'Wasega', 'Jackson Macharia', 'Teddy Trevor', { shirt: 50, name: 'Isaak Otieno Wasambo' }, 'Mark Shaban', 'Teddy Dok', 'Marita']
  },
  {
    date: '2026-10-10',
    label: '10 Oct 2026',
    gk: { name: 'Peter Odhiambo' },
    starters: [
      { shirt: 22, name: 'Elvis Osok' }, { shirt: 28, name: 'Dimpol Omamo' }, { shirt: 3, name: 'Faustine Ojiambo' },
      { name: 'Bernard Ondiek' }, { shirt: 6, name: 'Elvis Noor' }, { name: 'Jackson Macharia' },
      { name: 'Teddy Dok' }, { name: 'Oliver Maloba' }, { shirt: 7, name: 'Mark Shaban' }, { shirt: 32, name: 'Brian Ouma' }
    ],
    subs: ['Sitawa', 'Omondi', 'Wasega', { shirt: 34, name: 'Barrack Owino' }, { shirt: 4, name: 'Vincent Wasambo' }, { shirt: 50, name: 'Isaak Otieno Wasambo' }, { shirt: 14, name: 'Brian Yakhama' }, { shirt: 24, name: 'Robert Karisa' }, 'Teddy Trevor']
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING POSTA RANGERS LINEUPS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: 'Posta Rangers' } },
    limit: 5,
    depth: 0,
  })
  const team = teams.docs.find(t => cleanName(t.name).includes('posta') && cleanName(t.name).includes('rangers'))
  
  if (!team) {
    console.error('❌ Posta Rangers not found in Teams collection.')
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
  console.log(`Loaded ${squad.length} squad players for Posta Rangers.\n`)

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
        data: { name, team: team.id, gender: 'male', ...(shirt ? { shirtNumber: shirt } : {}) },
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
    console.log(`   Found Match: ${match.label || match.id} (Posta is ${side})`)

    const existingRes = await payload.find({
      collection: 'lineups',
      where: {
        and: [
          { match: { equals: match.id } },
          { side: { equals: side } }
        ]
      },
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
        await payload.update({
          collection: 'lineups',
          id: existingLineup.id,
          data: lineupData,
          overrideAccess: true
        })
        console.log(`   ✅ Updated existing lineup (ID: ${existingLineup.id})`)
      } else {
        await payload.create({
          collection: 'lineups',
          data: lineupData,
          overrideAccess: true
        })
        console.log(`   ✅ Created new lineup`)
      }
      updatedCount++
    } else {
      console.log(`   [DRY] ${existingLineup ? 'would update' : 'would create'} lineup with ${starterIds.length} starters and ${subIds.length} subs.`)
    }
    console.log('')
  }

  console.log('=== SUMMARY ===')
  if (APPLY) {
    console.log(`Successfully processed and updated ${updatedCount} lineups.`)
  } else {
    console.log(`Processed ${MATCHES.length} matches. Run with --apply to write changes.`)
  }
}

main().catch(e => { console.error(e); process.exit(1) })