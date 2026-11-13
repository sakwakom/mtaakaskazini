import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const FIXTURES = [
  // SATURDAY 14TH NOV 2026
  { home: 'APS Bomet', away: 'Migori Youth FC', date: '2026-11-14', time: '15:00:00', venue: 'Rao Stadium', county: 'Homa Bay' },
  { home: 'Ulinzi Stars', away: 'Bandari FC', date: '2026-11-14', time: '15:00:00', venue: 'Police Sacco', county: 'Nairobi' },

  // SUNDAY 15TH NOV 2026
  { home: 'AFC Leopards', away: 'Mombasa United', date: '2026-11-15', time: '15:30:00', venue: "Wang'uru Stadium", county: 'Nyeri' },
  { home: 'Police FC', away: 'Posta Rangers FC', date: '2026-11-15', time: '13:45:00', venue: 'Police Sacco', county: 'Nairobi' },
  { home: "Murang'a Seal", away: 'Mathare United', date: '2026-11-15', time: '15:00:00', venue: 'SportPesa Arena', county: 'Nairobi' },
  { home: 'Kakamega Homeboyz', away: 'KCB FC', date: '2026-11-15', time: '15:00:00', venue: 'Bukhungu Stadium', county: 'Kakamega' },

  // POSTPONED (Assigning to Sunday 15th as placeholder date)
  { home: '3K FC', away: 'Gor Mahia', date: '2026-11-15', time: '15:00:00', venue: 'Embu Stadium', county: 'Embu', status: 'postponed' },
  { home: 'Nairobi United', away: 'Mara Sugar FC', date: '2026-11-15', time: '15:00:00', venue: 'Police Sacco', county: 'Nairobi', status: 'postponed' },
  { home: 'Tusker FC', away: 'Shabana FC', date: '2026-11-15', time: '15:00:00', venue: "Wang'uru Stadium", county: 'Nyeri', status: 'postponed' }
]

async function main() {
  console.log(APPLY ? '=== APPLYING MATCHWEEK 7 FIXTURES ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Get Competition and Sport
  const comp = (await payload.find({ collection: 'competitions', where: { name: { like: 'Kenya Premier League' } } })).docs[0]
  if (!comp) { console.error('❌ KPL not found'); process.exit(1) }
  const sportId = comp.sport

  // 2. Fetch all teams and stadiums into memory for fast lookup
  const allTeams = (await payload.find({ collection: 'teams', limit: 2000, depth: 0 })).docs
  const teamMap = new Map(allTeams.map(t => [t.name.trim().toLowerCase(), t]))

  const allStadiums = (await payload.find({ collection: 'stadiums', limit: 2000, depth: 0 })).docs
  const stadiumMap = new Map(allStadiums.map(s => [s.name.trim().toLowerCase(), s]))

  let createdMatches = 0
  let updatedMatches = 0
  let skippedMatches = 0
  let createdStadiums = 0

  for (const f of FIXTURES) {
    console.log(`\nProcessing: ${f.home} vs ${f.away} (${f.date})`)

    // 3. Lookup Teams
    const homeTeam = teamMap.get(f.home.toLowerCase())
    const awayTeam = teamMap.get(f.away.toLowerCase())

    if (!homeTeam || !awayTeam) {
      console.log(`   ❌ ERROR: Team not found. Home: ${!!homeTeam}, Away: ${!!awayTeam}`)
      continue
    }

    // 4. Lookup or Create Stadium
    let stadium = stadiumMap.get(f.venue.toLowerCase())
    if (!stadium) {
      console.log(`   + Stadium missing: ${f.venue}. Creating...`)
      if (APPLY) {
        try {
          stadium = await payload.create({
            collection: 'stadiums',
            data: {
              name: f.venue,
              location: 'Unknown',
              county: f.county,
              ownership: 'public',
              authorityType: 'county-government',
              authorityCounty: f.county,
              managingAuthority: `${f.county} County Government`,
              active: true
            },
            context: { skipHooks: true }
          })
          stadiumMap.set(f.venue.toLowerCase(), stadium)
          console.log(`      ✅ Created stadium ${f.venue} (ID: ${stadium.id})`)
          createdStadiums++
        } catch (e) {
          console.log(`      ❌ Failed to create stadium: ${e.message}`)
          continue
        }
      } else {
        console.log(`      [DRY] would create stadium ${f.venue} in ${f.county}`)
        stadium = { id: 999 } // dummy for dry run
      }
    }

    const kickoff = `${f.date}T${f.time}+03:00`
    const status = f.status || 'scheduled'
    const round = 'Gameweek 7'

    // 5. Search for existing match (Home vs Away)
    // We don't constrain by date because it might have been scheduled for a different day
    const existingRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { competition: { equals: comp.id } },
          { homeTeam: { equals: homeTeam.id } },
          { awayTeam: { equals: awayTeam.id } }
        ]
      },
      limit: 1,
      depth: 0
    })

    const existing = existingRes.docs[0]

    if (existing) {
      const currentKickoff = existing.kickoff
      const currentStadiumId = typeof existing.stadium === 'object' ? existing.stadium?.id : existing.stadium
      const currentStatus = existing.status

      // Check if everything matches
      const timeMatches = new Date(currentKickoff).getTime() === new Date(kickoff).getTime()
      const stadiumMatches = currentStadiumId === stadium.id
      const statusMatches = currentStatus === status
      const roundMatches = existing.round === round

      if (timeMatches && stadiumMatches && statusMatches && roundMatches) {
        console.log(`   ⏭️ SKIP: Match exists and fully matches the poster.`)
        skippedMatches++
      } else {
        console.log(`   🔄 UPDATE required:`)
        if (!stadiumMatches) console.log(`      Stadium: ${existing.stadium?.name || 'none'} -> ${f.venue}`)
        if (!timeMatches) console.log(`      Kickoff: ${new Date(currentKickoff).toLocaleString()} -> ${new Date(kickoff).toLocaleString()}`)
        if (!statusMatches) console.log(`      Status: ${currentStatus} -> ${status}`)
        if (!roundMatches) console.log(`      Round: ${existing.round} -> ${round}`)

        if (APPLY) {
          await payload.update({
            collection: 'matches',
            id: existing.id,
            data: {
              stadium: stadium.id,
              kickoff,
              status,
              round
            },
            context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
          })
          console.log(`      ✅ Updated.`)
          updatedMatches++
        } else {
          updatedMatches++
        }
      }
    } else {
      console.log(`   + CREATE new fixture.`)
      if (APPLY) {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            homeTeam: homeTeam.id,
            awayTeam: awayTeam.id,
            home: homeTeam.name,
            away: awayTeam.name,
            kickoff,
            stadium: stadium.id,
            status,
            round,
            sport: typeof sportId === 'object' ? sportId.id : sportId
          },
          context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
        })
        console.log(`      ✅ Created.`)
        createdMatches++
      } else {
        createdMatches++
      }
    }
  }

  console.log('\n=== SUMMARY ===')
  console.log(`Matches Created:  ${createdMatches}`)
  console.log(`Matches Updated:  ${updatedMatches}`)
  console.log(`Matches Skipped:  ${skippedMatches}`)
  console.log(`Stadiums Created: ${createdStadiums}`)
  
  if (!APPLY) {
    console.log('\nRun with --apply to make these changes.')
  }
}

main().catch(e => { console.error(e); process.exit(1) })