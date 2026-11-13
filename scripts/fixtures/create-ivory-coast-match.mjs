import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Helper to find or create a player
async function getPlayer(name, teamId, defaultPos = 'MID') {
  const res = await payload.find({
    collection: 'squad-players',
    where: { 
      and: [
        { team: { equals: teamId } },
        { name: { equals: name } }
      ]
    },
    limit: 1
  })
  if (res.docs.length > 0) return res.docs[0]

  // Fallback: create them if they don't exist
  const made = await payload.create({
    collection: 'squad-players',
    data: { name, team: teamId, position: defaultPos, gender: 'male' },
    context: { skipHooks: true }
  })
  console.log(`      + Created player: ${name}`)
  return made
}

async function main() {
  console.log('=== CREATING KENYA U23 vs IVORY COAST U23 FIXTURE ===\n')

  // 1. Get Sport (Football)
  const sportRes = await payload.find({ collection: 'sports', where: { slug: { like: 'football' } }, limit: 1 })
  const footballSport = sportRes.docs[0]
  if (!footballSport) {
    console.error('❌ Football sport not found in DB.')
    process.exit(1)
  }

  // 2. Get Teams
  const kRes = await payload.find({ collection: 'teams', where: { name: { like: 'Kenya U23' } }, limit: 1 })
  const cRes = await payload.find({ collection: 'teams', where: { name: { like: 'Ivory Coast U23' } }, limit: 1 })
  const kTeam = kRes.docs[0]
  
  let cTeam = cRes.docs[0]
  if (!cTeam) {
    console.log('Ivory Coast U23 not found. Creating it...')
    cTeam = await payload.create({
      collection: 'teams',
      data: { 
        name: 'Ivory Coast U23', 
        country: "Cote d'Ivoire", 
        gender: 'men', 
        isNational: true,
        sport: footballSport.id // <-- Added the required sport field
      }
    })
    console.log(`✓ Created Team: Ivory Coast U23 (ID: ${cTeam.id})`)
  }

  // 3. Get Stadium & Competition
  const stadiumRes = await payload.find({ collection: 'stadiums', where: { name: { like: 'Nyayo' } }, limit: 1 })
  const stadium = stadiumRes.docs[0]

  const compRes = await payload.find({ collection: 'competitions', where: { name: { like: 'AFCON U23' } }, limit: 1 })
  const comp = compRes.docs[0]

  // 4. Create the Match
  console.log('Creating Match...')
  const match = await payload.create({
    collection: 'matches',
    data: {
      competition: comp.id,
      homeTeam: kTeam.id,
      awayTeam: cTeam.id,
      home: kTeam.name,
      away: cTeam.name,
      kickoff: '2026-11-11T15:00:00+03:00',
      stadium: stadium?.id,
      status: 'finished',
      homeScore: 2,
      awayScore: 1,
      round: 'Qualifiers'
    },
    context: { skipStadiumCheck: true, skipClashCheck: true }
  })

  console.log(`✓ Match Created: ID ${match.id}\n`)

  // 5. Build Events
  console.log('Adding Match Events...')
  const events = []
  
  const addEvent = async (type, team, playerName, minute, extra = {}) => {
    const p = await getPlayer(playerName, team === 'home' ? kTeam.id : cTeam.id)
    const e = {
      type,
      team,
      teamRef: team === 'home' ? kTeam.id : cTeam.id,
      playerRef: p.id,
      player: p.name,
      minute,
      ...extra
    }
    events.push(e)
    console.log(`   [+] ${minute}' ${type} - ${playerName} (${team})`)
  }

  // --- Kenya (Home) ---
  await addEvent('yellow', 'home', 'Lawrence Okoth', 47)
  await addEvent('goal', 'home', 'Brooklyn Kazungu', 55)
  await addEvent('sub', 'home', 'Humphrey Aroko', 55, { offRef: (await getPlayer('Henry Omollo', kTeam.id)).id })
  await addEvent('goal', 'home', 'Henry Omollo', 65)
  await addEvent('sub', 'home', 'Aistle', 65, { offRef: (await getPlayer('Lawrence Okoth', kTeam.id)).id })
  await addEvent('yellow', 'home', 'Baron Ochieng', 67)
  await addEvent('sub', 'home', 'Aldrine Kibet', 74, { offRef: (await getPlayer('Stephen Omondi', kTeam.id)).id })
  await addEvent('sub', 'home', 'Lawrence Okoth', 74, { offRef: (await getPlayer('Irad Mshindi', kTeam.id)).id })
  await addEvent('sub', 'home', 'Andres Odhiambo', 84, { offRef: (await getPlayer('Henry Omollo', kTeam.id)).id })
  await addEvent('yellow', 'home', 'Henry Omollo', 86)

  // --- Ivory Coast (Away) ---
  await addEvent('goal', 'away', 'Nypatta Iloni', 11)
  await addEvent('yellow', 'away', 'Troumadi Diakite', 33)
  await addEvent('yellow', 'away', 'Souleymane Fofana', 45)
  await addEvent('yellow', 'away', 'Mamadou Kone', 59)
  await addEvent('yellow', 'away', 'Oumar Kone', 59)
  await addEvent('yellow', 'away', 'Zawal Hugues', 60)
  await addEvent('sub', 'away', 'Jocelin Djeloumgou', 72, { offRef: (await getPlayer('Oumar Kone', cTeam.id)).id })
  await addEvent('yellow', 'away', 'Jocelin Djeloumgou', 77)
  await addEvent('second-yellow', 'away', 'Souleymane Fofana', 77) // 2nd yellow
  await addEvent('yellow', 'away', 'Abdoul Bamba', 77)
  await addEvent('yellow', 'away', 'Valy Kone', 77)
  await addEvent('yellow', 'away', 'Christ Tape', 86)
  await addEvent('second-yellow', 'away', 'Christ Tape', 90) // 2nd yellow

  // 6. Update the match with the events
  await payload.update({
    collection: 'matches',
    id: match.id,
    data: { events },
    context: { skipHooks: true }
  })

  console.log(`\n✅ Match and all events successfully saved!`)
}

main().catch(e => { console.error(e); process.exit(1) })