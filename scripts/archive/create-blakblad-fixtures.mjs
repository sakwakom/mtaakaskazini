import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Adding Blakblad Fixtures to Kenya Cup...')

  // 1. Get Rugby Sport
  const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
  const sportId = sportRes.docs[0]?.id

  // 2. Find the Competition
  const compRes = await payload.find({ collection: 'competitions', where: { name: { equals: 'Kenya Cup' } } })
  const comp = compRes.docs[0]
  if (!comp) {
    console.error('❌ Competition "Kenya Cup" not found. Run the previous script first.')
    process.exit(1)
  }

  // 3. Define Fixtures with correct "Gameweek" labels
  const fixtures = [
    { round: 'Gameweek 1', date: '2026-11-21', home: 'Mwamba RFC', away: 'KU Blakblad' },
    { round: 'Gameweek 2', date: '2026-11-28', home: 'KU Blakblad', away: 'Kabras RFC' },
    { round: 'Gameweek 3', date: '2026-12-05', home: 'KCB RFC', away: 'KU Blakblad' },
    { round: 'Gameweek 4', date: '2027-01-09', home: 'KU Blakblad', away: 'JKUAT Cougars' },
    { round: 'Gameweek 5', date: '2027-01-16', home: 'KU Blakblad', away: 'Impala RFC' },
    { round: 'Gameweek 6', date: '2027-01-30', home: 'Kenya Harlequins', away: 'KU Blakblad' },
    { round: 'Gameweek 7', date: '2027-02-06', home: 'KU Blakblad', away: 'Daystar Falcons' },
    { round: 'Gameweek 8', date: '2027-02-20', home: 'Nakuru RFC', away: 'KU Blakblad' },
    { round: 'Gameweek 9', date: '2027-02-27', home: 'KU Blakblad', away: 'Menengai Oilers' },
    { round: 'Gameweek 10', date: '2027-03-06', home: 'Strathmore Leos', away: 'KU Blakblad' },
    { round: 'Gameweek 11', date: '2027-03-13', home: 'KU Blakblad', away: 'Nondescripts RFC' }
  ]

  // 4. Fetch Teams Map
  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const teamMap = new Map()
  teamsRes.docs.forEach(t => teamMap.set(t.name.trim().toLowerCase(), t.id))

  // 5. Fetch Existing Matches to avoid conflicts
  const existingRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 1000,
    depth: 0
  })
  
  const existingMatches = new Set(
    existingRes.docs.map(m => `${m.homeTeam}|${m.awayTeam}|${m.kickoff.split('T')[0]}`)
  )

  let created = 0, skipped = 0, errors = 0

  // 6. Create Matches
  for (const f of fixtures) {
    const homeId = teamMap.get(f.home.toLowerCase())
    const awayId = teamMap.get(f.away.toLowerCase())

    if (!homeId) { console.error(`❌ Team not found: ${f.home}`); errors++; continue }
    if (!awayId) { console.error(`❌ Team not found: ${f.away}`); errors++; continue }

    const matchKey = `${homeId}|${awayId}|${f.date}`
    const reverseKey = `${awayId}|${homeId}|${f.date}`

    if (existingMatches.has(matchKey) || existingMatches.has(reverseKey)) {
      console.log(`⏭️ Skipped (conflict exists): ${f.home} vs ${f.away}`)
      skipped++
      continue
    }

    try {
      await payload.create({
        collection: 'matches',
        data: {
          competition: comp.id,
          homeTeam: homeId,
          awayTeam: awayId,
          home: f.home,
          away: f.away,
          kickoff: `${f.date}T16:00:00+03:00`,
          status: 'scheduled',
          round: f.round,
          sport: sportId
        },
        overrideAccess: true,
        context: { skipHooks: true, skipDraftLineups: true, skipStadiumCheck: true }
      })
      console.log(`✅ Created: ${f.home} vs ${f.away} (${f.round})`)
      created++
    } catch (err) {
      console.error(`❌ Failed to create ${f.home} vs ${f.away}:`, err.message)
      errors++
    }
  }

  console.log(`\n🎉 Done! Created ${created} fixtures, Skipped ${skipped}, Errors ${errors}.`)
  process.exit(0)
}

run()
