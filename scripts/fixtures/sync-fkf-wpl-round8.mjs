import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Helper to find a team by fuzzy name
const findTeam = (teamList, searchName) => {
  const n = normName(searchName)

  // Try exact normalized match
  let match = teamList.find(t => normName(t.name) === n)
  if (match) return match

  // Clean up common suffixes/prefixes for a better match
  // e.g., "Mathare United W FC" -> "Mathare United Women"
  const cleaned = searchName
    .replace(/\bW FC\b/i, 'Women')
    .replace(/\bFC\b/i, '')
    .replace(/\bW\b/i, 'Women')
    .trim()

  const cn = normName(cleaned)
  match = teamList.find(t => normName(t.name) === cn || normName(t.name).includes(cn))
  return match
}

// Helper to find a stadium by fuzzy name (ignoring the city)
const findStadium = (stadiumList, venueName) => {
  // e.g., "Afraha Stadium, Nakuru" -> "Afraha Stadium"
  const baseName = venueName.split(',')[0].trim()
  const n = normName(baseName)
  return stadiumList.find(s => normName(s.name).includes(n))
}

const FIXTURES = [
  // Saturday, 14th Nov 2026
  { home: 'TRINITY STARLETS FC', away: 'GIDEONS STARLETS FC', date: '2026-11-14', time: '14:00:00', venue: 'Afraha Stadium' },
  { home: 'BUNGOMA QUEENS FC', away: 'VIHIGA QUEENS FC', date: '2026-11-14', time: '13:00:00', venue: 'Sudi Stadium' },

  // Sunday, 15th Nov 2026
  { home: 'ELIM WHITE LADIES FC', away: 'KAYOLE STARLETS FC', date: '2026-11-15', time: '15:00:00', venue: 'Ndura Sports Complex' },
  { home: 'ULINZI STARLETS FC', away: 'ZETECH SPARKS FC', date: '2026-11-15', time: '11:00:00', venue: 'Dandora Stadium' },
  { home: 'MATHARE UNITED W FC', away: 'SHABANA STARLETS FC', date: '2026-11-15', time: '16:00:00', venue: 'Dandora Stadium' },
  { home: 'POLICE BULLETS FC', away: 'KIBERA SOCCER W FC', date: '2026-11-15', time: '13:30:00', venue: 'Dandora Stadium' },
]

async function main() {
  console.log(APPLY ? '=== APPLYING FKF WPL ROUND 8 ===\n' : '=== DRY RUN ===\n')

  // 1. Get Competition — FKF Women Premier League only (never Super League / Zone B)
  const compRes = await payload.find({
    collection: 'competitions',
    where: {
      and: [
        { gender: { equals: 'women' } },
        { or: [
          { name: { like: 'Women Premier' } },
          { name: { like: 'FKF Women' } },
        ]},
      ],
    },
    limit: 50,
    depth: 0,
  })

  const comp = compRes.docs.find(d =>
    /women/i.test(d.name) &&
    /premier\s*league/i.test(d.name) &&
    !/super\s*league/i.test(d.name) &&
    !/zone/i.test(d.name)
  )

  if (!comp) {
    console.error('❌ FKF Women Premier League not found. Candidates seen:')
    compRes.docs.forEach(d => console.error(`   - ${d.id}: ${d.name}`))
    process.exit(1)
  }
  if (String(comp.id) === '24') {
    console.error(`❌ Resolved to ID 24 (${comp.name}) — that is Super League Zone B. Aborting.`)
    process.exit(1)
  }
  console.log(`✓ Competition: ${comp.name} (ID: ${comp.id})\n`)

  const sportId = typeof comp.sport === 'object' ? comp.sport.id : comp.sport

  // 2. Get Teams & Stadiums
  const teamsRes = await payload.find({ collection: 'teams', limit: 2000, depth: 0 })
  const stadiumsRes = await payload.find({ collection: 'stadiums', limit: 2000, depth: 0 })

  const teams = teamsRes.docs
  const stadiums = stadiumsRes.docs

  let created = 0, updated = 0, skipped = 0, errors = 0

  for (const f of FIXTURES) {
    const homeTeam = findTeam(teams, f.home)
    const awayTeam = findTeam(teams, f.away)
    const stadium = findStadium(stadiums, f.venue)

    console.log(`Processing: ${f.home} vs ${f.away}`)

    if (!homeTeam) { console.error(`  ❌ Home team not found: ${f.home}`); errors++; continue }
    if (!awayTeam) { console.error(`  ❌ Away team not found: ${f.away}`); errors++; continue }
    if (!stadium) { console.warn(`  ⚠ Stadium not found: ${f.venue} (will create without stadium)`) }

    const kickoff = `${f.date}T${f.time}+03:00`
    const round = 'Gameweek 8'

    // 3. Check if fixture exists (Home & Away in this competition)
    const existingRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { competition: { equals: comp.id } },
          { homeTeam: { equals: homeTeam.id } },
          { awayTeam: { equals: awayTeam.id } }
        ]
      },
      limit: 1
    })

    const existing = existingRes.docs[0]

    if (existing) {
      const currentKickoff = existing.kickoff
      const currentStadiumId = typeof existing.stadium === 'object' ? existing.stadium?.id : existing.stadium

      const timeMatches = new Date(currentKickoff).getTime() === new Date(kickoff).getTime()
      const stadiumMatches = stadium ? currentStadiumId === stadium.id : true

      if (timeMatches && stadiumMatches) {
        console.log(`  ⏭️ SKIP: Already exists with correct kickoff and venue.`)
        skipped++
      } else {
        console.log(`  🔄 UPDATE:`)
        if (!timeMatches) console.log(`     Kickoff: ${currentKickoff} -> ${kickoff}`)
        if (!stadiumMatches && stadium) console.log(`     Stadium: ${existing.stadium?.name || 'none'} -> ${stadium.name}`)

        if (APPLY) {
          await payload.update({
            collection: 'matches',
            id: existing.id,
            data: {
              kickoff,
              round,
              ...(stadium ? { stadium: stadium.id } : {})
            },
            context: { skipStadiumCheck: true, skipClashCheck: true }
          })
          console.log(`     ✅ Updated.`)
        }
        updated++
      }
    } else {
      console.log(`  + CREATE: ${kickoff} at ${stadium?.name || 'Unknown'}`)
      if (APPLY) {
        try {
          await payload.create({
            collection: 'matches',
            data: {
              competition: comp.id,
              homeTeam: homeTeam.id,
              awayTeam: awayTeam.id,
              home: homeTeam.name,
              away: awayTeam.name,
              kickoff,
              stadium: stadium?.id,
              status: 'scheduled',
              round,
              sport: sportId
            },
            context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
          })
          console.log(`     ✅ Created.`)
        } catch (e) {
          console.error(`     ❌ Failed: ${e.message}`)
          errors++
        }
      }
      created++
    }
    console.log()
  }

  console.log('=== SUMMARY ===')
  console.log(`Created: ${created}`)
  console.log(`Updated: ${updated}`)
  console.log(`Skipped: ${skipped}`)
  console.log(`Errors:  ${errors}`)

  if (!APPLY) console.log('\nRun with --apply to save these changes.')
}

main().catch(e => { console.error(e); process.exit(1) })