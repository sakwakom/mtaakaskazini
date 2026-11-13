import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const PLAYERS = [
  { name: 'Caleb Kramer', pos: 'GK' },
  { name: 'Kevin Oduor', pos: 'GK' },
  { name: 'Bernard Jairo', pos: 'GK' },
  { name: 'Ian Omondi', pos: 'CB' },
  { name: 'Jackson Imbiakha', pos: 'CB' },
  { name: 'Robinson Musungu', pos: 'CB' },
  { name: 'Baron Ochieng', pos: 'CB' },
  { name: 'Price Musebo', pos: 'CB' },
  { name: 'Wycliff Awiko', pos: 'CB' },
  { name: 'Telena Ochieng', pos: 'CB' },
  { name: 'Emmanuel Erupe', pos: 'CB' },
  { name: 'Aldrine Kibet', pos: 'MID' },
  { name: 'Kevin Wangaya', pos: 'MID' },
  { name: 'Andres Odhiambo', pos: 'MID' },
  { name: 'Irad Mshindi', pos: 'MID' },
  { name: 'Humphrey Aroko', pos: 'MID' },
  { name: 'Oliver Majaka', pos: 'MID' },
  { name: 'Jack Munene', pos: 'MID' },
  { name: 'Bernard Odhiambo', pos: 'MID' },
  { name: 'Brooklyn Kazungu', pos: 'S' },
  { name: 'Lawrence Okoth', pos: 'S' },
  { name: 'Paul Osama', pos: 'S' },
  { name: 'Stephen Omondi', pos: 'S' },
  { name: 'Dan Omalla', pos: 'S' },
  { name: 'Henry Omollo', pos: 'S' }
]

async function main() {
  console.log(APPLY ? '=== CREATING KENYA U23 CALL-UP (APPLY) ===\n' : '=== CREATING KENYA U23 CALL-UP (DRY RUN) ===\n')
  console.log('Add --apply to make changes.\n')

  // 1. Find Kenya U23
  const teamRes = await payload.find({
    collection: 'teams',
    where: { name: { like: 'Kenya U23' } },
    limit: 1
  })
  const team = teamRes.docs[0]
  if (!team) {
    console.error('❌ Kenya U23 team not found in DB. Please create it first.')
    process.exit(1)
  }
  console.log(`✓ Found Team: ${team.name} (ID: ${team.id})`)

  // 2. Find Competition (AFCON U23)
  const compRes = await payload.find({
    collection: 'competitions',
    where: { name: { like: 'AFCON U23' } },
    limit: 1
  })
  const competition = compRes.docs[0]
  if (competition) {
    console.log(`✓ Found Competition: ${competition.name}`)
  } else {
    console.log(`⚠ Competition "AFCON U23" not found. Call-up will be created without it.`)
  }

  // 3. Find Match vs Ivory Coast U23
  const matchRes = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { or: [{ homeTeam: { equals: team.id } }, { awayTeam: { equals: team.id } }] },
        { or: [{ home: { like: 'Ivory Coast' } }, { away: { like: 'Ivory Coast' } }] }
      ]
    },
    limit: 1
  })
  const match = matchRes.docs[0]
  if (match) {
    console.log(`✓ Found Match: ${match.home} vs ${match.away} (${match.kickoff.split('T')[0]})`)
  } else {
    console.log(`⚠ Match vs Ivory Coast U23 not found. Call-up will be created without a specific match link.`)
  }

  // 4. Find or Create the Call-Up record
  const callupTitle = 'AFCON U23 2027 Qualifiers'
  const callupDate = '2026-11-10T12:00:00+03:00'
  
  const existingCallupRes = await payload.find({
    collection: 'call-ups',
    where: {
      and: [
        { team: { equals: team.id } },
        { title: { equals: callupTitle } }
      ]
    },
    limit: 1
  })
  
  let callup = existingCallupRes.docs[0]
  if (callup) {
    console.log(`✓ Found existing Call-up: "${callup.title}" (ID: ${callup.id})`)
  } else {
    console.log(`+ Call-up "${callupTitle}" not found. Will create it.`)
  }

  // 5. Fetch all squad players with depth 1 (to get their team's country)
  console.log('Fetching all squad players globally for strict matching...')
  const allPlayersRes = await payload.find({
    collection: 'squad-players',
    limit: 5000,
    depth: 1
  })
  const allPlayers = allPlayersRes.docs

  const callupPlayers = []
  let createdCount = 0
  let matchedCount = 0

  // 6. Process each player
  for (const p of PLAYERS) {
    let matchedPlayer = null
    const targetNorm = normName(p.name)

    // Try to find exact name match
    const exactMatches = allPlayers.filter(x => normName(x.name) === targetNorm)

    // Filter for Kenyan teams only
    for (const match of exactMatches) {
      const playerTeam = match.team
      if (playerTeam && typeof playerTeam === 'object') {
        if (playerTeam.country === 'Kenya' || playerTeam.county) {
          matchedPlayer = match
          break
        }
      }
    }

    if (matchedPlayer) {
      console.log(`   ✓ [MATCHED] ${p.name} -> ${matchedPlayer.name} (Team: ${matchedPlayer.team?.name || 'Unknown'}, ID: ${matchedPlayer.id})`)
      callupPlayers.push({ player: matchedPlayer.id, status: 'called' })
      matchedCount++
    } else {
      console.log(`   + [NEW] ${p.name} (${p.pos}) - Not found or plays for a foreign club. Creating...`)
      if (APPLY) {
        try {
          const newP = await payload.create({
            collection: 'squad-players',
            data: {
              name: p.name,
              team: team.id,
              position: p.pos,
              gender: 'male'
            },
            context: { skipHooks: true }
          })
          console.log(`      ✅ Created player ID: ${newP.id}`)
          callupPlayers.push({ player: newP.id, status: 'called' })
          createdCount++
        } catch (e) {
          console.log(`      ❌ Failed to create player: ${e.message}`)
        }
      } else {
        createdCount++
      }
    }
  }

  // 7. Save the Call-up
  if (APPLY) {
    try {
      const data = {
        team: team.id,
        title: callupTitle,
        date: callupDate,
        players: callupPlayers,
        ...(competition ? { competition: competition.id } : {}),
        ...(match ? { match: match.id } : {})
      }

      if (callup) {
        await payload.update({
          collection: 'call-ups',
          id: callup.id,
          data,
          context: { skipHooks: true }
        })
        console.log(`\n✅ UPDATED Call-up: ${callupTitle}`)
      } else {
        await payload.create({
          collection: 'call-ups',
          data,
          context: { skipHooks: true }
        })
        console.log(`\n✅ CREATED Call-up: ${callupTitle}`)
      }
    } catch (e) {
      console.log(`\n❌ FAILED TO SAVE CALL-UP: ${e.message}`)
    }
  }

  console.log('\n=== SUMMARY ===')
  console.log(`Players matched to existing Kenyan teams: ${matchedCount}`)
  console.log(`New players created (Foreign/Unlisted):   ${createdCount}`)
  console.log(`Total players in call-up:                 ${PLAYERS.length}`)

  if (!APPLY) {
    console.log('\nRun with --apply to make these changes.')
  }
}

main().catch(e => { console.error(e); process.exit(1) })