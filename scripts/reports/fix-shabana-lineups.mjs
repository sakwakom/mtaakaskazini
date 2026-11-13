import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const MATCHES = [
  {
    date: '2026-11-07',
    label: '07 Nov 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Brian Bett' }, { shirt: 8, name: 'Omudi Kevin' }, { shirt: 21, name: 'Mazembe James' },
      { shirt: 6, name: 'Onyango George' }, { shirt: 7, name: 'Biron Otieno' }, { shirt: 45, name: 'Sanday Herbert' },
      { shirt: 10, name: 'Michira Brian' }, { shirt: 22, name: 'Maina Sigmunn' }, { shirt: 18, name: 'Ogutu Brian' },
      { shirt: 23, name: 'Hafiz Alhassan' }
    ],
    subs: [
      { shirt: 50, name: 'Obasanjo David' }, { shirt: 77, name: 'Lazarazo Otieno' }, { shirt: 16, name: 'Omwando Justine' },
      { shirt: 47, name: 'Maiko Samuel' }, { shirt: 17, name: 'Wanjala Denis' }, { shirt: 66, name: 'Derrick Oketch' },
      { shirt: 88, name: 'Njumba Edwin' }, { shirt: 29, name: 'Oalo Dennis' }, { shirt: 9, name: 'Ingavi Louise' },
      { shirt: 49, name: 'Omwando Jasper' }, { shirt: 20, name: 'Kiprono Danson' }, { shirt: 15, name: 'Otanga Derrick' }
    ]
  },
  {
    date: '2026-11-02',
    label: '02 Nov 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Bett Brian' }, { shirt: 21, name: 'Mazembe James' }, { shirt: 45, name: 'Sanday Herbert' },
      { shirt: 6, name: 'Onyango George' }, { shirt: 7, name: 'Otieno Biron' }, { shirt: 18, name: 'Ogutu Brian' },
      { shirt: 8, name: 'Omundi Kevin' }, { shirt: 23, name: 'Hafiz Alhassan' }, { shirt: 22, name: 'Maina Sigmunn' },
      { shirt: 10, name: 'Michira Brian' }
    ],
    subs: [
      { shirt: 77, name: 'Lazarazo Bixente' }, { shirt: 47, name: 'Maiko Samuel' }, { shirt: 17, name: 'Wanjala Denis' },
      { shirt: 42, name: 'Bichok Daniel' }, { shirt: 88, name: 'Jumba Edwin' }, { shirt: 66, name: 'Oketch Derrick' },
      { shirt: 9, name: 'Ingavi Louise' }, { shirt: 20, name: 'Kiprono Danson' }, { shirt: 15, name: 'Otanga Derrick' },
      { shirt: 49, name: 'Omwando Jasper' }, { shirt: 14, name: 'Otieno Derrick' }, { shirt: 29, name: 'Dennis Oalo' }
    ]
  },
  {
    date: '2026-10-29',
    label: '29 Oct 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Brian Bett' }, { shirt: 21, name: 'Mazembe James' }, { shirt: 6, name: 'Onyango George' },
      { shirt: 45, name: 'Sanday Herbert' }, { shirt: 7, name: 'Otieno Byron' }, { shirt: 10, name: 'Brian Michira' },
      { shirt: 8, name: 'Omundi Kevin' }, { shirt: 23, name: 'Hafiz Alhassan' }, { shirt: 22, name: 'Maina Sigmunn' },
      { shirt: 18, name: 'Ogutu Brian' }
    ],
    subs: [
      { shirt: 50, name: 'Obasanjo David' }, { shirt: 47, name: 'Maiko Samuel' }, { shirt: 17, name: 'Wanjala Denis' },
      { shirt: 42, name: 'Bichok Daniel' }, { shirt: 16, name: 'Omwando Justine' }, { shirt: 29, name: 'Oalo Denis' },
      { shirt: 14, name: 'Derrick Otieno' }, { shirt: 66, name: 'Derrick Oketch' }, { shirt: 49, name: 'Omwando Jasper' },
      { shirt: 15, name: 'Otanga Derrick' }, { shirt: 20, name: 'Kiprono Danson' }, { shirt: 9, name: 'Luiz Ingavi' }
    ]
  },
  {
    date: '2026-10-25',
    label: '25 Oct 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Brian Bett' }, { shirt: 21, name: 'Mazembe James' }, { shirt: 6, name: 'Onyango George' },
      { shirt: 45, name: 'Sanday Herbert' }, { shirt: 7, name: 'Otieno Byron' }, { shirt: 18, name: 'Ogutu Brian' },
      { shirt: 8, name: 'Omundi Kevin' }, { shirt: 15, name: 'Otanga Derrick' }, { shirt: 22, name: 'Maina Sigmunn' },
      { shirt: 10, name: 'Michira Brian' }
    ],
    subs: [
      { shirt: 50, name: 'Obasanjo David' }, { shirt: 17, name: 'Dennis Wanjala' }, { shirt: 47, name: 'Maiko Samuel' },
      { shirt: 42, name: 'Bichok Daniel' }, { shirt: 14, name: 'Derrick Otieno' }, { shirt: 66, name: 'Derrick Oketch' },
      { name: 'Oalo Denis' }, { shirt: 20, name: 'Danson Kiprono' }, { shirt: 23, name: 'Hafiz Alhason' },
      { shirt: 49, name: 'Omwando Jasper' }
    ]
  },
  {
    date: '2026-10-18',
    label: '18 Oct 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Brian Bett' }, { shirt: 21, name: 'Mazembe James' }, { shirt: 45, name: 'Herbert Sanday' },
      { shirt: 6, name: 'Onyango George' }, { shirt: 7, name: 'Otieno Byron' }, { shirt: 18, name: 'Ogutu Brian' },
      { shirt: 8, name: 'Omundi Kevin' }, { shirt: 15, name: 'Otanga Derrick' }, { shirt: 22, name: 'Maina Sigmunn' },
      { shirt: 10, name: 'Michira Brian' }
    ],
    subs: [
      { shirt: 50, name: 'Obasanjo David' }, { shirt: 47, name: 'Maiko Samuel' }, { shirt: 42, name: 'Daniel Bichiok' },
      { shirt: 16, name: 'Omwando Justin' }, { shirt: 66, name: 'Oketch Derrick' }, { shirt: 17, name: 'Wanjala Dennis' },
      { shirt: 29, name: 'Oalo Denis' }, { shirt: 20, name: 'Danson kiprono' }, { shirt: 49, name: 'Jasper Omwando' }
    ]
  },
  {
    date: '2026-10-10',
    label: '10 Oct 2026',
    gk: { shirt: 32, name: 'Pavel Ndizila' },
    starters: [
      { shirt: 27, name: 'Bett' }, { shirt: 21, name: 'Mazembe' }, { shirt: 6, name: 'George' },
      { shirt: 45, name: 'Sunday' }, { shirt: 7, name: 'Biron' }, { shirt: 18, name: 'Ogutu' },
      { shirt: 8, name: 'Omundi' }, { shirt: 15, name: 'Otanga' }, { shirt: 22, name: 'Sigmunn' },
      { shirt: 10, name: 'Michira' }
    ],
    subs: [
      { shirt: 50, name: 'Obasanjo' }, { shirt: 47, name: 'Samuel' }, { shirt: 42, name: 'Daniel' },
      { shirt: 49, name: 'Omwando jnr' }, { shirt: 14, name: 'Derrick' }, { shirt: 66, name: 'Oketch' },
      { shirt: 29, name: 'Oalo' }, { shirt: 23, name: 'Hafiz' }, { shirt: 9, name: 'Louise' }
    ]
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING SHABANA FC LINEUPS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: 'Shabana' } },
    limit: 5,
    depth: 0,
  })
  const team = teams.docs.find(t => cleanName(t.name) === 'shabana fc' || cleanName(t.name) === 'shabana')
  
  if (!team) {
    console.error('❌ Shabana FC not found in Teams collection.')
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
  console.log(`Loaded ${squad.length} squad players for Shabana FC.\n`)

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
    console.log(`   Found Match: ${match.label || match.id} (Shabana is ${side})`)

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