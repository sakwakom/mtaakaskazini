import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

// Helper to find or create a player
async function getPlayer(name, teamId, nationality = null) {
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
    data: { 
      name, 
      team: teamId, 
      position: 'MID', 
      gender: 'male',
      ...(nationality ? { nationality } : {})
    },
    context: { skipHooks: true }
  })
  console.log(`      + Created player: ${name} ${nationality ? `(${nationality})` : ''}`)
  return made
}

async function main() {
  console.log('=== UPDATING KENYA U23 vs IVORY COAST U23 MATCH ===\n')

  const matchId = 305 // The match created in the previous step
  
  // 1. Get Teams
  const kRes = await payload.find({ collection: 'teams', where: { name: { like: 'Kenya U23' } }, limit: 1 })
  const cRes = await payload.find({ collection: 'teams', where: { name: { like: 'Ivory Coast U23' } }, limit: 1 })
  const kTeam = kRes.docs[0]
  const cTeam = cRes.docs[0]

  if (!kTeam || !cTeam) {
    console.error('❌ Teams not found. Make sure Kenya U23 and Ivory Coast U23 exist.')
    process.exit(1)
  }

  // 2. Get Nyayo Stadium
  const stadiumRes = await payload.find({ collection: 'stadiums', where: { name: { like: 'Nyayo' } }, limit: 1 })
  const stadium = stadiumRes.docs[0]
  if (!stadium) {
    console.error('❌ Nyayo Stadium not found in DB.')
    process.exit(1)
  }

  console.log(`Using Kenya U23 (ID: ${kTeam.id}) and Ivory Coast U23 (ID: ${cTeam.id})`)
  console.log(`Venue: ${stadium.name} (ID: ${stadium.id})\n`)

  // 3. Build Events
  console.log('Adding Match Events...')
  const events = []
  
  const addEvent = async (type, team, playerName, minute, extra = {}) => {
    const isAway = team === 'away'
    // Assign 'Ivorian' nationality to away players if they don't exist
    const p = await getPlayer(playerName, isAway ? cTeam.id : kTeam.id, isAway ? 'Ivorian' : null)
    
    const e = {
      type,
      team,
      teamRef: isAway ? cTeam.id : kTeam.id,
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
  await addEvent('second-yellow', 'away', 'Souleymane Fofana', 77) 
  await addEvent('yellow', 'away', 'Abdoul Bamba', 77)
  await addEvent('yellow', 'away', 'Valy Kone', 77)
  await addEvent('yellow', 'away', 'Christ Tape', 86)
  await addEvent('second-yellow', 'away', 'Christ Tape', 90)

  // 4. Update the match with the events, stadium, and correct round
  console.log('\nSaving events, round, and stadium to match...')
  try {
    await payload.update({
      collection: 'matches',
      id: matchId,
      data: { 
        events,
        round: 'Second round', // Fixed to a valid dropdown option
        stadium: stadium.id    // Explicitly set the stadium
      },
      context: { 
        skipStadiumCheck: true, 
        skipClashCheck: true,
        skipSportCheck: true 
      }
    })
    console.log(`\n✅ Match ID ${matchId} successfully updated!`)
  } catch (err) {
    console.error(`\n❌ FAILED TO UPDATE MATCH: ${err.message}`)
    if (err.data?.errors) console.error(JSON.stringify(err.data.errors, null, 2))
  }
}

main().catch(e => { console.error(e); process.exit(1) })