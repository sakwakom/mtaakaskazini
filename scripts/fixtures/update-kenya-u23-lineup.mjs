import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

// Helper to find or create a player strictly within the Kenya U23 team
async function getOrCreatePlayer(name, teamId) {
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  
  // 1. Try exact name match in Kenya U23
  let res = await payload.find({
    collection: 'squad-players',
    where: { and: [{ team: { equals: teamId } }, { name: { equals: name } }] },
    limit: 1
  })
  if (res.docs.length > 0) return res.docs[0]

  // 2. Try fuzzy match (first initial + last name)
  const parts = name.split(/\s+/)
  const lastName = parts[parts.length - 1]
  const firstInitial = parts[0][0]

  res = await payload.find({
    collection: 'squad-players',
    where: { 
      and: [
        { team: { equals: teamId } }, 
        { name: { like: lastName } } 
      ] 
    },
    limit: 5
  })
  const fuzzy = res.docs.find(p => norm(p.name).startsWith(norm(firstInitial)))
  if (fuzzy) {
    console.log(`      ✓ Found fuzzy match: ${name} -> ${fuzzy.name}`)
    return fuzzy
  }

  // 3. Create if not found
  const made = await payload.create({
    collection: 'squad-players',
    data: { 
      name, 
      team: teamId, 
      position: 'MID', // Default, can adjust later
      gender: 'male'
    },
    context: { skipHooks: true }
  })
  console.log(`      + Created missing player: ${name}`)
  return made
}

async function main() {
  console.log('=== UPDATING MATCH 305 LINEUP & CALL-UP ===\n')

  const matchId = 305
  const teamRes = await payload.find({ collection: 'teams', where: { name: { like: 'Kenya U23' } }, limit: 1 })
  const team = teamRes.docs[0]
  if (!team) { console.error('❌ Kenya U23 not found'); process.exit(1) }

  // 1. Resolve Players from Poster
  console.log('Resolving Players...')
  
  // Starting XI
  const gk = await getOrCreatePlayer('Caleb Kramer', team.id)
  
  const startersNames = [
    'Emmanuel Erupe', 'Robinson Musungu', 'Jackson Imbiakha', 'Baron Ochieng',
    'Andres Odhiambo', 'Kevin Wangaya', 'Aldrine Kibet', 'Humphrey Aroko',
    'Lawrence Okoth', 'Brooklyn Kazungu'
  ]
  
  const starters = []
  for (const name of startersNames) {
    const p = await getOrCreatePlayer(name, team.id)
    starters.push({ player: p.id })
  }

  // Subs
  const subsNames = [
    'Bernard Jairo', 'Ian Omondi', 'Wyckliffe Omondi', 'Irad Mshindi',
    'Glen Yannick Kariuki', 'Henry Omollo', 'Stephen Ochieng'
  ]
  
  const subs = []
  for (const name of subsNames) {
    const p = await getOrCreatePlayer(name, team.id)
    subs.push({ player: p.id })
  }

  // 2. Save the Lineup
  console.log('\nSaving Lineup...')
  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: matchId } }, { side: { equals: 'home' } }] },
    limit: 1
  })

  const lineupData = {
    match: matchId,
    side: 'home',
    goalkeeper: gk.id,
    starting: starters,
    substitutes: subs,
    complete: true,
    format: 'football-11'
  }

  if (existingLineup.docs.length > 0) {
    await payload.update({
      collection: 'lineups',
      id: existingLineup.docs[0].id,
      data: lineupData,
      context: { skipHooks: true }
    })
    console.log('✅ Lineup UPDATED.')
  } else {
    await payload.create({
      collection: 'lineups',
      data: lineupData,
      context: { skipHooks: true }
    })
    console.log('✅ Lineup CREATED.')
  }

  // 3. Update the Call-up with late call-ups
  console.log('\nChecking Call-up for late call-ups...')
  const callupRes = await payload.find({
    collection: 'call-ups',
    where: { and: [{ team: { equals: team.id } }, { title: { equals: 'AFCON U23 2027 Qualifiers' } }] },
    limit: 1
  })

  if (callupRes.docs.length > 0) {
    const callup = callupRes.docs[0]
    const currentPlayers = callup.players || []
    const currentIds = new Set(currentPlayers.map(p => typeof p.player === 'object' ? p.player.id : p.player))

    let added = 0
    const newPlayers = [...currentPlayers]

    // Check all players from this matchday squad against the call-up
    const allMatchdayPlayers = [gk, ...starters.map(s => ({ id: s.player })), ...subs.map(s => ({ id: s.player }))]
    
    for (const p of allMatchdayPlayers) {
      if (!currentIds.has(p.id)) {
        console.log(`   + Adding late call-up to roster: ${p.name || p.id}`)
        newPlayers.push({ player: p.id, status: 'called' })
        currentIds.add(p.id)
        added++
      }
    }

    if (added > 0) {
      await payload.update({
        collection: 'call-ups',
        id: callup.id,
        data: { players: newPlayers },
        context: { skipHooks: true }
      })
      console.log(`✅ Added ${added} late call-up(s) to the roster.`)
    } else {
      console.log('✓ No new players to add to the roster.')
    }
  } else {
    console.log('⚠ Call-up record not found, skipping update.')
  }
  
  console.log('\n=== DONE ===')
}

main().catch(e => { console.error(e); process.exit(1) })