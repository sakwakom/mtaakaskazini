import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Adding all Kenya Cup (Men & Women) Fixtures...')

  // 1. Get Rugby Sport
  const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
  const sportId = sportRes.docs[0]?.id

  // 2. Find or Create Competitions
  const findOrCreateComp = async (name, gender) => {
    const res = await payload.find({ collection: 'competitions', where: { name: { equals: name } } })
    if (res.docs.length > 0) return res.docs[0]
    
    console.log(`✅ Creating Competition: ${name}`)
    return await payload.create({
      collection: 'competitions',
      data: { name, sport: sportId, gender, format: 'cup', active: true, organiser: 'KRU' },
      overrideAccess: true, context: { skipHooks: true }
    })
  }

  const compMen = await findOrCreateComp('Kenya Cup', 'men')
  const compWomen = await findOrCreateComp('Kenya Cup Women', 'women')

  // 3. Define All Fixtures
  const menFixtures = [
    // GW 1
    { round: 'Gameweek 1', date: '2026-11-21', home: 'Strathmore Leos', away: 'Kenya Harlequins' },
    { round: 'Gameweek 1', date: '2026-11-21', home: 'Kabras RFC', away: 'KCB RFC' },
    { round: 'Gameweek 1', date: '2026-11-21', home: 'Mwamba RFC', away: 'KU Blakblad' },
    // GW 2
    { round: 'Gameweek 2', date: '2026-11-28', home: 'Menengai Oilers', away: 'Kenya Harlequins' },
    { round: 'Gameweek 2', date: '2026-11-28', home: 'KCB RFC', away: 'JKUAT Cougars' },
    { round: 'Gameweek 2', date: '2026-11-28', home: 'Nondescripts RFC', away: 'Mwamba RFC' },
    { round: 'Gameweek 2', date: '2026-11-28', home: 'KU Blakblad', away: 'Kabras RFC' },
    // GW 3
    { round: 'Gameweek 3', date: '2026-12-05', home: 'Kenya Harlequins', away: 'Nakuru RFC' },
    { round: 'Gameweek 3', date: '2026-12-05', home: 'KCB RFC', away: 'KU Blakblad' },
    { round: 'Gameweek 3', date: '2026-12-05', home: 'Mwamba RFC', away: 'Strathmore Leos' },
    // GW 4
    { round: 'Gameweek 4', date: '2026-12-19', home: 'Menengai Oilers', away: 'Mwamba RFC' },
    { round: 'Gameweek 4', date: '2027-01-09', home: 'Daystar Falcons', away: 'Kenya Harlequins' },
    { round: 'Gameweek 4', date: '2027-01-09', home: 'Nondescripts RFC', away: 'KCB RFC' },
    { round: 'Gameweek 4', date: '2027-01-09', home: 'KU Blakblad', away: 'JKUAT Cougars' },
    // GW 5
    { round: 'Gameweek 5', date: '2027-01-16', home: 'Nondescripts RFC', away: 'Kenya Harlequins' },
    { round: 'Gameweek 5', date: '2027-01-16', home: 'KCB RFC', away: 'Mwamba RFC' },
    { round: 'Gameweek 5', date: '2027-01-16', home: 'KU Blakblad', away: 'Impala RFC' },
    // GW 6
    { round: 'Gameweek 6', date: '2027-01-30', home: 'Kenya Harlequins', away: 'KU Blakblad' },
    { round: 'Gameweek 6', date: '2027-01-30', home: 'Impala RFC', away: 'KCB RFC' },
    { round: 'Gameweek 6', date: '2027-01-30', home: 'Mwamba RFC', away: 'Kabras RFC' },
    // GW 7
    { round: 'Gameweek 7', date: '2027-02-06', home: 'KCB RFC', away: 'Kenya Harlequins' },
    { round: 'Gameweek 7', date: '2027-02-06', home: 'JKUAT Cougars', away: 'Mwamba RFC' },
    { round: 'Gameweek 7', date: '2027-02-06', home: 'KU Blakblad', away: 'Daystar Falcons' },
    // GW 8
    { round: 'Gameweek 8', date: '2027-02-20', home: 'Kenya Harlequins', away: 'Kabras RFC' },
    { round: 'Gameweek 8', date: '2027-02-20', home: 'Daystar Falcons', away: 'KCB RFC' },
    { round: 'Gameweek 8', date: '2027-02-20', home: 'Impala RFC', away: 'Mwamba RFC' },
    { round: 'Gameweek 8', date: '2027-02-20', home: 'Nakuru RFC', away: 'KU Blakblad' },
    // GW 9
    { round: 'Gameweek 9', date: '2027-02-27', home: 'Mwamba RFC', away: 'Kenya Harlequins' },
    { round: 'Gameweek 9', date: '2027-02-27', home: 'KCB RFC', away: 'Nakuru RFC' },
    { round: 'Gameweek 9', date: '2027-02-27', home: 'KU Blakblad', away: 'Menengai Oilers' },
    // GW 10
    { round: 'Gameweek 10', date: '2027-03-06', home: 'Kenya Harlequins', away: 'Impala RFC' },
    { round: 'Gameweek 10', date: '2027-03-06', home: 'Menengai Oilers', away: 'KCB RFC' },
    { round: 'Gameweek 10', date: '2027-03-06', home: 'Daystar Falcons', away: 'Mwamba RFC' },
    { round: 'Gameweek 10', date: '2027-03-06', home: 'Strathmore Leos', away: 'KU Blakblad' },
    // GW 11
    { round: 'Gameweek 11', date: '2027-03-13', home: 'JKUAT Cougars', away: 'Kenya Harlequins' },
    { round: 'Gameweek 11', date: '2027-03-13', home: 'KCB RFC', away: 'Strathmore Leos' },
    { round: 'Gameweek 11', date: '2027-03-13', home: 'Mwamba RFC', away: 'Nakuru RFC' },
    { round: 'Gameweek 11', date: '2027-03-13', home: 'KU Blakblad', away: 'Nondescripts RFC' }
  ]

  const womenFixtures = [
    { round: 'Gameweek 1', date: '2026-11-21', home: 'Jackals Women', away: 'Kenya Harlequins (Women)' },
    { round: 'Gameweek 2', date: '2026-12-05', home: 'Kenya Harlequins (Women)', away: 'Impala Roans' },
    { round: 'Gameweek 3', date: '2027-01-16', home: 'Kenya Harlequins (Women)', away: 'Kiambaa Ladies' },
    { round: 'Gameweek 4', date: '2027-01-30', home: 'Nakuru Ladies', away: 'Kenya Harlequins (Women)' },
    { round: 'Gameweek 5', date: '2027-02-13', home: 'Kenya Harlequins (Women)', away: 'Northern Suburbs Women' },
    { round: 'Gameweek 6', date: '2027-02-27', home: 'Kenya Harlequins (Women)', away: 'Mwamba Ladies' },
    { round: 'Gameweek 7', date: '2027-03-13', home: 'NYS Ladies', away: 'Kenya Harlequins (Women)' }
  ]

  // 4. Fetch Teams Map
  const teamsRes = await payload.find({ collection: 'teams', limit: 1000, depth: 0 })
  const teamMap = new Map()
  teamsRes.docs.forEach(t => teamMap.set(t.name.trim().toLowerCase(), t.id))

  // 5. Fetch Existing Matches to avoid conflicts
  const existingRes = await payload.find({
    collection: 'matches',
    where: { competition: { in: [compMen.id, compWomen.id] } },
    limit: 1000,
    depth: 0
  })
  
  const existingMatches = new Set(
    existingRes.docs.map(m => `${m.homeTeam}|${m.awayTeam}|${m.kickoff.split('T')[0]}`)
  )

  let created = 0, skipped = 0, errors = 0

  // 6. Helper function to process a list of fixtures
  const processFixtures = async (fixtures, compId) => {
    for (const f of fixtures) {
      const homeId = teamMap.get(f.home.toLowerCase())
      const awayId = teamMap.get(f.away.toLowerCase())

      if (!homeId) { console.error(`❌ Team not found: ${f.home}`); errors++; continue }
      if (!awayId) { console.error(`❌ Team not found: ${f.away}`); errors++; continue }

      const matchKey = `${homeId}|${awayId}|${f.date}`
      const reverseKey = `${awayId}|${homeId}|${f.date}`

      if (existingMatches.has(matchKey) || existingMatches.has(reverseKey)) {
        skipped++
        continue
      }

      try {
        await payload.create({
          collection: 'matches',
          data: {
            competition: compId,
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
        existingMatches.add(matchKey) // Add to set to prevent intra-script duplicates
        created++
      } catch (err) {
        console.error(`❌ Failed to create ${f.home} vs ${f.away}:`, err.message)
        errors++
      }
    }
  }

  // 7. Process both sets
  await processFixtures(menFixtures, compMen.id)
  await processFixtures(womenFixtures, compWomen.id)

  console.log(`\n🎉 Done! Created ${created} new fixtures, Skipped ${skipped} (already existed).`)
  if (errors > 0) console.log(`⚠️ Errors: ${errors}`)
  process.exit(0)
}

run()
