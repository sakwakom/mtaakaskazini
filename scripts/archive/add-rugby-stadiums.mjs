import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// One row per CSV line. nameCandidates: any of these exists → skip
// teamCandidates: tried in order; first hit wins; if none, home left blank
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
    county: 'Nairobi', constituency: "Lang'ata", location: 'Karen / Rongai',
    ownership: 'private', authorityType: 'private-school', authorityCounty: null,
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

const findTeam = (candidates, teamByName) => {
  for (const c of candidates) {
    const hit = teamByName.get(c.toLowerCase().trim())
    if (hit) return hit
  }
  return null
}

async function main() {
  const allStadiums = await payload.find({ collection: 'stadiums', limit: 5000, depth: 0 })
  const stadiumByName = new Map()
  for (const s of allStadiums.docs) stadiumByName.set(String(s.name).trim().toLowerCase(), s)

  const allTeams = await payload.find({ collection: 'teams', limit: 5000, depth: 0 })
  const teamByName = new Map()
  for (const t of allTeams.docs) teamByName.set(String(t.name).trim().toLowerCase(), t)

  console.log(`Loaded ${allStadiums.docs.length} stadiums, ${allTeams.docs.length} teams\n`)
  if (!APPLY) console.log('[DRY RUN] Add --apply to write.\n')

  let created = 0, skipped = 0, errors = 0
  let homeAssigned = 0, homeMissing = 0

  for (const row of ROWS) {
    const primary = row.nameCandidates[0]
    console.log(`-- ${primary} --`)

    // 1. Skip if exists
    let existing = null
    for (const cand of row.nameCandidates) {
      const hit = stadiumByName.get(cand.toLowerCase())
      if (hit) { existing = hit; break }
    }
    if (existing) {
      console.log(`   ⏭  SKIP: "${existing.name}" already exists (id=${existing.id})`)
      const team = findTeam(row.teamCandidates, teamByName)
      if (team) console.log(`      (team "${team.name}" exists - not modifying existing stadium)`)
      skipped++
      console.log()
      continue
    }

    // 2. Find home team
    const team = findTeam(row.teamCandidates, teamByName)
    if (team) console.log(`   ✓  Home team: ${team.name} (id=${team.id})`)
    else console.log(`   ⚠  Home team not found in DB - leaving homeside blank (tried: ${row.teamCandidates.join(' / ')})`)

    // 3. Build payload
    const data = {
      name: primary,
      location: row.location,
      county: row.county,
      constituency: row.constituency,
      ownership: row.ownership,
      authorityType: row.authorityType,
      managingAuthority: row.managingAuthority,
      mapUrl: row.mapUrl,
      active: true,
      ...(row.capacity != null ? { capacity: row.capacity } : {}),
      ...(row.hireCost != null ? { hireCost: row.hireCost } : {}),
      ...(row.authorityCounty ? { authorityCounty: row.authorityCounty } : {}),
      ...(row.privateOwnerType ? { privateOwnerType: row.privateOwnerType } : {}),
      ...(team ? { homeTeams: [team.id] } : {}),
    }

    if (!APPLY) {
      console.log(`   [DRY] would create: ${data.name}`)
      console.log(`         county=${data.county} / ${data.constituency} / ${data.location}`)
      console.log(`         ownership=${data.ownership} authority=${data.authorityType}`)
      if (team) console.log(`         homeTeams=[${team.name}]`)
      created++
      if (team) homeAssigned++; else homeMissing++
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
      console.log(`   ✓  CREATED: ${made.name} (id=${made.id})`)
      created++
      if (team) homeAssigned++; else homeMissing++
    } catch (err) {
      console.error(`   ✗  FAILED: ${primary}: ${err.message}`)
      if (err.data?.errors) console.error(`      ${JSON.stringify(err.data.errors)}`)
      errors++
    }
    console.log()
  }

  console.log('=== Summary ===')
  console.log(`  Created:       ${created}`)
  console.log(`  Skipped:       ${skipped} (already existed)`)
  console.log(`  Errors:        ${errors}`)
  console.log(`  Home assigned: ${homeAssigned}`)
  console.log(`  Home blank:    ${homeMissing} (team not in DB)`)
  if (!APPLY) console.log('\nDry run. Re-run with --apply to write.')
}
main().catch(e => { console.error(e); process.exit(1) })