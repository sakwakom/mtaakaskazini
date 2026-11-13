import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const ROWS = [
  {
    nameCandidates: ['Makueni County Stadium'],
    teamCandidates: ['Makueni Ravens RFC'],
    county: 'Makueni', constituency: 'Makueni', location: 'Wote',
    ownership: 'public', authorityType: 'county-government', authorityCounty: 'Makueni',
    managingAuthority: 'Makueni County Government',
    privateOwnerType: null, capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Makueni+County+Stadium',
  },
  {
    nameCandidates: ['Karuri Stadium'],
    teamCandidates: ['Eagles Rugby Club'],
    county: 'Kiambu', constituency: 'Kiambaa', location: 'Karuri',
    ownership: 'public', authorityType: 'county-government', authorityCounty: 'Kiambu',
    managingAuthority: 'Kiambu County Government',
    privateOwnerType: null, capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Karuri+Stadium+Kiambu',
  },
  {
    nameCandidates: ['Kenya Railways Sagana Grounds', 'Sagana Railway Grounds'],
    teamCandidates: ['Olive Rugby'],
    county: "Murang'a", constituency: 'Mathioya', location: 'Sagana',
    ownership: 'public', authorityType: 'government-body', authorityCounty: null,
    managingAuthority: 'Kenya Railways Corporation',
    privateOwnerType: null, capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Sagana+Railway+Grounds+Muranga',
  },
  {
    nameCandidates: ['Kenyatta Stadium', 'Machakos Stadium', 'Kenyatta Stadium / Machakos Stadium'],
    teamCandidates: ['Masaku Rugby'],
    county: 'Machakos', constituency: 'Machakos Town', location: 'Machakos Town',
    ownership: 'public', authorityType: 'county-government', authorityCounty: 'Machakos',
    managingAuthority: 'Machakos County Government',
    privateOwnerType: null, capacity: 10000, hireCost: 25000,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kenyatta+Stadium+Machakos',
  },
  {
    nameCandidates: ['RFUEA Grounds', 'RFUEA Ground'],
    teamCandidates: ['Stormers Rugby'],
    county: 'Nairobi', constituency: 'Dagoretti North', location: 'Ngong Road',
    ownership: 'private', authorityType: 'private-owner', authorityCounty: null,
    managingAuthority: 'Kenya Rugby Union (KRU)',
    privateOwnerType: 'sports-club', capacity: 6000, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=RFUEA+Grounds+Nairobi',
  },
  {
    nameCandidates: ['Kabete Polytechnic Grounds', 'Kabete National Polytechnic Grounds'],
    teamCandidates: ['Kabete Stallions RFC'],
    county: 'Kiambu', constituency: 'Kiambu', location: 'Kabete',
    ownership: 'public', authorityType: 'public-school', authorityCounty: null,
    managingAuthority: 'Kabete National Polytechnic',
    privateOwnerType: null, capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Kabete+National+Polytechnic+Nairobi',
  },
  {
    nameCandidates: ['Catholic University Ground', 'CUEA Ground', 'Catholic University of Eastern Africa Ground'],
    teamCandidates: ['Rongai Morans'],
    county: 'Nairobi', constituency: null, location: 'Karen / Rongai',
    ownership: 'private', authorityType: 'private-owner', authorityCounty: null,
    managingAuthority: 'Catholic University of Eastern Africa (CUEA)',
    privateOwnerType: 'school', capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Catholic+University+of+Eastern+Africa+Nairobi',
  },
  {
    nameCandidates: ['Ngong Racecourse Grounds', 'Ngong Racecourse'],
    teamCandidates: ['Ngong Warriors'],
    county: 'Nairobi', constituency: 'Dagoretti South', location: 'Ngong Road',
    ownership: 'private', authorityType: 'private-owner', authorityCounty: null,
    managingAuthority: 'Jockey Club of Kenya',
    privateOwnerType: 'sports-club', capacity: null, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Ngong+Racecourse+Nairobi',
  },
  {
    nameCandidates: ['Impala Grounds', 'Impala Club'],
    teamCandidates: ['Swara Rugby'],
    county: 'Nairobi', constituency: 'Kibra', location: 'Ngong Road',
    ownership: 'private', authorityType: 'private-owner', authorityCounty: null,
    managingAuthority: 'Impala Rugby Club Board',
    privateOwnerType: 'sports-club', capacity: 5000, hireCost: 30000,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Impala+Grounds+Nairobi',
  },
  {
    nameCandidates: ['KCB Sports Club'],
    teamCandidates: ['Northern Suburbs RFC (& Ladies)', 'Northern Suburbs RFC', 'Northern Suburbs Women'],
    county: 'Nairobi', constituency: 'Ruaraka', location: 'Ruaraka',
    ownership: 'private', authorityType: 'private-owner', authorityCounty: null,
    managingAuthority: 'Kenya Commercial Bank (KCB) / KCB Sports Club',
    privateOwnerType: 'corporate', capacity: 2000, hireCost: null,
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=KCB+Sports+Club+Ruaraka+Nairobi',
  },
]

async function main() {
  const allStadiums = await payload.find({ collection: 'stadiums', limit: 5000, depth: 1 }) // depth 1 for homeTeams
  const stadiumByName = new Map()
  for (const s of allStadiums.docs) stadiumByName.set(String(s.name).trim().toLowerCase(), s)

  const allTeams = await payload.find({ collection: 'teams', limit: 5000, depth: 0 })
  const teamByName = new Map()
  for (const t of allTeams.docs) teamByName.set(String(t.name).trim().toLowerCase(), t)

  const sports = await payload.find({ collection: 'sports', limit: 100 })
  const rugbySport = sports.docs.find(s => /rugby/i.test(s.name) || /rugby/i.test(s.slug))

  console.log(`Loaded ${allStadiums.docs.length} stadiums, ${allTeams.docs.length} teams\n`)
  if (!APPLY) console.log('[DRY RUN] Add --apply to write.\n')

  let createdStadiums = 0, updatedStadiums = 0, skippedStadiums = 0
  let createdTeams = 0, errors = 0

  for (const row of ROWS) {
    const primary = row.nameCandidates[0]
    console.log(`-- ${primary} --`)

    // 1. Find or create team
    let team = null
    for (const cand of row.teamCandidates) {
      team = teamByName.get(cand.toLowerCase().trim())
      if (team) break
    }

    if (!team && rugbySport) {
      const newTeamName = row.teamCandidates[0]
      console.log(`   +  Team "${newTeamName}" missing. Creating...`)
      if (APPLY) {
        try {
          team = await payload.create({
            collection: 'teams',
            data: { name: newTeamName, sport: rugbySport.id, gender: 'men', county: row.county },
            overrideAccess: true,
            context: { skipSportCheck: true }
          })
          console.log(`      ✓ CREATED TEAM: ${team.name} (id=${team.id})`)
          createdTeams++
          teamByName.set(newTeamName.toLowerCase(), team)
        } catch (e) {
          console.log(`      ✗ FAILED TO CREATE TEAM: ${e.message}`)
        }
      } else {
        console.log(`      [DRY] would create team: ${newTeamName}`)
        team = { id: 999, name: newTeamName }
        createdTeams++
      }
    } else if (team) {
      console.log(`   ✓ Home team exists: ${team.name} (id=${team.id})`)
    } else {
      console.log(`   ⚠ No rugby sport found in system, cannot create missing team.`)
    }

    // 2. Check if stadium exists
    let existingStadium = null
    for (const cand of row.nameCandidates) {
      const hit = stadiumByName.get(cand.toLowerCase())
      if (hit) { existingStadium = hit; break }
    }

    if (existingStadium) {
      console.log(`   ⏭  STADIUM exists: "${existingStadium.name}" (id=${existingStadium.id})`)

      if (team) {
        // Check if team is already a home team
        const currentHomeTeams = (existingStadium.homeTeams || []).map(t => typeof t === 'object' ? t.id : t)
        if (currentHomeTeams.includes(team.id)) {
          console.log(`      ✓ Team already linked as home team.`)
        } else {
          console.log(`      +  Linking team to existing stadium's homeTeams...`)
          if (APPLY) {
            try {
              await payload.update({
                collection: 'stadiums',
                id: existingStadium.id,
                data: { homeTeams: [...currentHomeTeams, team.id] },
                overrideAccess: true,
                context: { skipHooks: true }
              })
              console.log(`      ✓ UPDATED STADIUM with new home team.`)
              updatedStadiums++
            } catch (e) {
              console.log(`      ✗ FAILED TO UPDATE STADIUM: ${e.message}`)
              errors++
            }
          } else {
            console.log(`      [DRY] would link team to existing stadium.`)
            updatedStadiums++
          }
        }
      }
      skippedStadiums++
      console.log()
      continue
    }

    // 3. Build stadium payload for new stadium
    const data = {
      name: primary,
      location: row.location,
      county: row.county,
      ownership: row.ownership,
      authorityType: row.authorityType,
      managingAuthority: row.managingAuthority,
      mapUrl: row.mapUrl,
      active: true,
      ...(row.constituency ? { constituency: row.constituency } : {}),
      ...(row.capacity != null ? { capacity: row.capacity } : {}),
      ...(row.hireCost != null ? { hireCost: row.hireCost } : {}),
      ...(row.authorityCounty ? { authorityCounty: row.authorityCounty } : {}),
      ...(row.privateOwnerType ? { privateOwnerType: row.privateOwnerType } : {}),
      ...(team ? { homeTeams: [team.id] } : {}),
    }

    if (!APPLY) {
      console.log(`   [DRY] would create stadium: ${data.name}`)
      createdStadiums++
      console.log()
      continue
    }

    try {
      const made = await payload.create({
        collection: 'stadiums',
        data,
        overrideAccess: true,
        context: { skipHooks: true },
      })
      console.log(`   ✓ CREATED STADIUM: ${made.name} (id=${made.id})`)
      createdStadiums++
    } catch (err) {
      console.error(`   ✗ FAILED STADIUM: ${primary}: ${err.message}`)
      if (err.data?.errors) console.error(`      ${JSON.stringify(err.data.errors)}`)
      errors++
    }
    console.log()
  }

  console.log('=== Summary ===')
  console.log(`  Stadiums Created: ${createdStadiums}`)
  console.log(`  Stadiums Updated: ${updatedStadiums}`)
  console.log(`  Stadiums Skipped: ${skippedStadiums}`)
  console.log(`  Teams Created:    ${createdTeams}`)
  console.log(`  Errors:           ${errors}`)
  if (!APPLY) console.log('\nDry run complete. Re-run with --apply to write.')
}
main().catch(e => { console.error(e); process.exit(1) })