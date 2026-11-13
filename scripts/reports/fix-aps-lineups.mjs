import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const MATCHES = [
  {
    date: '2026-10-10',
    label: '10 Oct 2026 (Mathare Utd)',
    gk: { shirt: 31, name: 'MULILI' },
    starters: [
      { shirt: 35, name: 'CLIFFORD' }, { shirt: 32, name: 'MANDELA' }, { shirt: 12, name: 'MWANGEMI' },
      { shirt: 26, name: 'BULETI' }, { shirt: 24, name: 'OMONDI' }, { shirt: 13, name: 'SYDNEY' },
      { shirt: 25, name: 'KUBASU' }, { shirt: 20, name: 'FESTUS' }, { shirt: 18, name: 'OWEN' },
      { shirt: 17, name: 'BRUNO' }
    ],
    subs: ['ADOYO', 'D. OYO', 'C. WILUNDA', 'P. WASAI', 'I. KIBET', 'D. Kirui', 'W. AYUB', 'D. OMOLLO', 'A. NAIBEI', 'K. RODGERS', 'J. MASIBO', 'C. ABUTA']
  },
  {
    date: '2026-10-17',
    label: '17 Oct 2026 (Gor Mahia)',
    gk: { shirt: 31, name: 'M. Mulili' },
    starters: [
      { shirt: 26, name: 'B. Buleti' }, { shirt: 35, name: 'C. Odhiambo' }, { shirt: 32, name: 'F. Mandela' },
      { shirt: 12, name: 'B. Mwangemi' }, { shirt: 24, name: 'F. Omondi' }, { shirt: 25, name: 'M. Kubasu' },
      { shirt: 5, name: 'A. Naibei' }, { shirt: 21, name: 'R. Kipkemoi' }, { shirt: 7, name: 'P. Wasai' },
      { shirt: 17, name: 'B. Bunyanga' }
    ],
    subs: ['Felix', 'Chris', 'Masibo', 'Abuta', 'Omollo', 'Mwangi', 'Festus', 'Curtis', 'Owen', 'Sydney', 'David', 'Jimmy']
  },
  {
    date: '2026-10-28',
    label: '28 Oct 2026',
    gk: { shirt: 31, name: 'MULILI' },
    starters: [
      { shirt: 35, name: 'CLIFFORD' }, { shirt: 32, name: 'MANDELA' }, { shirt: 12, name: 'MWANGEMI' },
      { shirt: 26, name: 'BULETI' }, { shirt: 24, name: 'OMONDI' }, { shirt: 13, name: 'SYDNEY' },
      { shirt: 38, name: 'OWINO' }, { shirt: 20, name: 'FESTUS' }, { shirt: 21, name: 'RODGERS' },
      { shirt: 17, name: 'BRUNO' }
    ],
    subs: ['ADOYO', 'OYO', 'WILUNDA', 'WASAI', 'KIBET', 'D. Kirui', 'AYUB', 'KUBASU', 'CURTIS', 'NAIBEI', 'DENZEL', 'MBOYA']
  },
  {
    date: '2026-11-01',
    label: '01 Nov 2026 (Murang\'a Seal)',
    gk: { shirt: 31, name: 'MULILI' },
    starters: [
      { shirt: 26, name: 'BULETI' }, { shirt: 12, name: 'MWANGEMI' }, { shirt: 35, name: 'CLIFFORD' },
      { shirt: 32, name: 'MANDELA' }, { shirt: 24, name: 'OMONDI' }, { shirt: 38, name: 'OWINO' },
      { shirt: 13, name: 'SYDNEY' }, { shirt: 20, name: 'FESTUS' }, { shirt: 21, name: 'RODGERS' },
      { shirt: 17, name: 'BRUNO' }
    ],
    subs: ['ADOYO', 'OYO', 'WILUNDA', 'WASAI', 'KIBET', 'AYUB', 'MBOYA', 'D. Kirui', 'CURTIS', 'KUBASU', 'NAIBEI']
  },
  {
    date: '2026-11-06',
    label: '06 Nov 2026',
    gk: { shirt: 31, name: 'MULILI' },
    starters: [
      { shirt: 35, name: 'CLIFFORD' }, { shirt: 32, name: 'MANDELA' }, { shirt: 12, name: 'MWANGEMI' },
      { shirt: 26, name: 'BULETI' }, { shirt: 24, name: 'OMONDI' }, { shirt: 13, name: 'SYDNEY' },
      { shirt: 25, name: 'KUBASU' }, { shirt: 20, name: 'FESTUS' }, { shirt: 18, name: 'OWEN' },
      { shirt: 17, name: 'BRUNO' }
    ],
    subs: ['ADOYO', 'D. OYO', 'C. WILUNDA', 'P. WASAI', 'I. KIBET', 'D. Kirui', 'W. AYUB', 'D. OMOLLO', 'A. NAIBEI', 'K. RODGERS', 'J. MASIBO', 'C. ABUTA']
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING APS BOMET LINEUPS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const teams = await payload.find({
    collection: 'teams',
    where: { name: { like: 'APS Bomet' } },
    limit: 5,
    depth: 0,
  })
  const team = teams.docs.find(t => cleanName(t.name).includes('aps') && cleanName(t.name).includes('bomet'))
  
  if (!team) {
    console.error('❌ APS Bomet not found in Teams collection.')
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
  console.log(`Loaded ${squad.length} squad players for APS Bomet.\n`)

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
    console.log(`   Found Match: ${match.label || match.id} (APS is ${side})`)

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