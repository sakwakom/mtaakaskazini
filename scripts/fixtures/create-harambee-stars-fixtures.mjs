import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const PLAYERS = [
  { name: 'Byrne Omondi', pos: 'GK', club: 'Gor Mahia' },
  { name: 'Brian Bwire', pos: 'GK', club: 'Tusker' },
  { name: 'Faruk Shikalo', pos: 'GK', club: 'Nairobi United' },
  { name: 'Abud Omar', pos: 'LB', club: 'Tusker' },
  { name: 'Frank Odhiambo', pos: 'CB', club: 'Gor Mahia' },
  { name: 'Amos Wanjala', pos: 'CB', club: 'Valencia' },
  { name: 'Sylvester Owino', pos: 'CB', club: 'Gor Mahia' },
  { name: 'Eric Marcelo Ouma', pos: 'LB', club: 'RKS Rakow' },
  { name: 'Stanley Wilson', pos: 'CB', club: 'AIK' },
  { name: 'Vincent Harper', pos: 'LB', club: 'Exeter City' },
  { name: 'Ronney Onyango', pos: 'RB', club: 'Sogndal FC' },
  { name: 'Hannif Wesonga', pos: 'CB', club: 'Janus FC' },
  { name: 'Manzur Okwaro', pos: 'MID', club: 'Stade Reims' },
  { name: 'Alwyn Tera', pos: 'MID', club: 'Ararat-Armenia' },
  { name: 'Henry Ochieng', pos: 'MID', club: 'Slough Town' },
  { name: 'Zak Vyner', pos: 'MID', club: 'Wrexham' },
  { name: 'Job Ochieng', pos: 'S', club: 'Real Sociedad' },
  { name: 'Mohammed Bajaber', pos: 'S', club: 'Nairobi Utd' },
  { name: 'Will Lenkupae', pos: 'S', club: 'Tulsa' },
  { name: 'Adam Wilson', pos: 'S', club: 'New Saints' },
  { name: 'Ben Stanley', pos: 'S', club: 'Gor Mahia' },
  { name: 'Michael Olunga', pos: 'S', club: 'Al-Arabi' },
  { name: 'Ryan Ogam', pos: 'S', club: 'RFC Luttich' },
  { name: 'Micah Obiero', pos: 'S', club: 'Carlisle' }
]

async function main() {
  console.log(APPLY ? '=== APPLYING HARAMBEE STARS FIXTURES & CALL-UP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Get Sport & Competition
  const sport = (await payload.find({ collection: 'sports', where: { slug: { like: 'football' } }, limit: 1 })).docs[0]
  if (!sport) { console.error('❌ Football sport not found'); process.exit(1) }

  let comp = (await payload.find({ collection: 'competitions', where: { name: { like: 'AFCON 2027 Qualifiers' } }, limit: 1 })).docs[0]
  if (!comp) { console.error('❌ AFCON 2027 Qualifiers competition not found.'); process.exit(1) }

  // 2. Get / Create Teams
  let kTeam = (await payload.find({ collection: 'teams', where: { and: [{ name: { like: 'Kenya' } }, { isNational: { equals: true } }] }, limit: 1 })).docs[0]
  if (!kTeam) { console.error('❌ Kenya Men national team not found'); process.exit(1) }

  let saTeam = (await payload.find({ collection: 'teams', where: { and: [{ name: { like: 'South Africa' } }, { isNational: { equals: true } }] }, limit: 1 })).docs[0]
  if (!saTeam) {
    console.log('South Africa not found. Will create it.')
    if (APPLY) {
      saTeam = await payload.create({
        collection: 'teams',
        data: { name: 'South Africa', country: 'South Africa', gender: 'men', isNational: true, sport: sport.id }
      })
    } else {
      saTeam = { id: 999, name: 'South Africa' }
    }
  }

  // 3. Get / Create Stadiums
  let orlando = (await payload.find({ collection: 'stadiums', where: { name: { like: 'Orlando Stadium' } }, limit: 1 })).docs[0]
  if (!orlando) {
    console.log('Orlando Stadium not found. Will create it.')
    if (APPLY) {
      orlando = await payload.create({
        collection: 'stadiums',
        data: {
          name: 'Orlando Stadium',
          country: 'South Africa',
          location: 'Mooki Street, Orlando East, Soweto, Johannesburg, Gauteng Province, South Africa',
          ownership: 'public',
          authorityType: 'government-body',
          managingAuthority: 'Stadium Management South Africa (SMSA)',
          capacity: 37000,
          active: true
        },
        context: { skipHooks: true }
      })
    } else {
      orlando = { id: 888, name: 'Orlando Stadium' }
    }
  }

  const nyayo = (await payload.find({ collection: 'stadiums', where: { name: { like: 'Nyayo' } }, limit: 1 })).docs[0]

  // 4. Create Fixtures
  console.log('\nCreating Fixtures...')
  const fixtures = [
    {
      home: saTeam, away: kTeam,
      kickoff: '2026-11-13T19:00:00+03:00',
      stadium: orlando,
      round: 'First round'
    },
    {
      home: kTeam, away: saTeam,
      kickoff: '2026-11-17T19:00:00+03:00',
      stadium: nyayo,
      round: 'Second round'
    }
  ]

  for (const f of fixtures) {
    const existing = await payload.find({
      collection: 'matches',
      where: { and: [{ homeTeam: { equals: f.home.id } }, { awayTeam: { equals: f.away.id } }, { kickoff: { equals: f.kickoff } }] },
      limit: 1
    })
    if (existing.docs.length > 0) {
      console.log(`   ⏭️ Fixture exists: ${f.home.name} vs ${f.away.name}`)
    } else {
      console.log(`   + Creating: ${f.home.name} vs ${f.away.name} (${f.kickoff})`)
      if (APPLY) {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id, homeTeam: f.home.id, awayTeam: f.away.id,
            home: f.home.name, away: f.away.name,
            kickoff: f.kickoff, stadium: f.stadium?.id, status: 'scheduled',
            round: f.round, sport: sport.id
          },
          context: { skipStadiumCheck: true, skipClashCheck: true }
        })
      }
    }
  }

  // 5. Build Call-up
  console.log('\nBuilding Call-up...')
  const callupTitle = 'AFCON 2027 Qualifiers - Harambee Stars Final Squad'
  let callup = (await payload.find({ collection: 'call-ups', where: { and: [{ team: { equals: kTeam.id } }, { title: { equals: callupTitle } }] }, limit: 1 })).docs[0]

  const allPlayers = (await payload.find({ collection: 'squad-players', limit: 5000, depth: 0 })).docs
  const callupPlayers = []

  for (const p of PLAYERS) {
    // Try to find exact name match
    let matched = allPlayers.find(x => x.name.toLowerCase() === p.name.toLowerCase())

    // If found, check if they already have a Kenya Men record
    if (matched) {
      const kenyaRecord = allPlayers.find(x => x.name.toLowerCase() === p.name.toLowerCase() && (typeof x.team === 'object' ? x.team.id : x.team) === kTeam.id)
      if (kenyaRecord) {
        console.log(`   ✓ [KENYA RECORD] ${p.name}`)
        callupPlayers.push({ player: kenyaRecord.id, status: 'called' })
        continue
      } else {
        console.log(`   + [LINKING TO KENYA] ${p.name} (current club: ${p.club})`)
      }
    } else {
      console.log(`   + [NEW KENYAN] ${p.name} (club: ${p.club})`)
    }

    if (APPLY) {
      const newP = await payload.create({
        collection: 'squad-players',
        data: { name: p.name, team: kTeam.id, position: p.pos, nationality: 'Kenyan', gender: 'male' },
        context: { skipHooks: true }
      })
      callupPlayers.push({ player: newP.id, status: 'called' })
    } else {
      callupPlayers.push({ player: 999, status: 'called' })
    }
  }

  if (APPLY) {
    if (callup) {
      await payload.update({ collection: 'call-ups', id: callup.id, data: { players: callupPlayers }, context: { skipHooks: true } })
      console.log(`\n✅ UPDATED Call-up: ${callupTitle}`)
    } else {
      await payload.create({
        collection: 'call-ups',
        data: {
          team: kTeam.id, title: callupTitle, date: '2026-11-10T12:00:00+03:00',
          players: callupPlayers, competition: comp.id
        },
        context: { skipHooks: true }
      })
      console.log(`\n✅ CREATED Call-up: ${callupTitle}`)
    }
  }
  
  console.log('\n=== DONE ===')
}

main().catch(e => { console.error(e); process.exit(1) })