import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function main() {
  console.log('=== CHECKING AND FIXING HARAMBEE STARS FIXTURES ===\n')

  const sport = (await payload.find({ collection: 'sports', where: { slug: { like: 'football' } }, limit: 1 })).docs[0]
  const comp = (await payload.find({ collection: 'competitions', where: { name: { like: 'AFCON 2027 Qualifiers' } }, limit: 1 })).docs[0]
  
  // Find the teams
  const kTeam = (await payload.find({ collection: 'teams', where: { and: [{ name: { like: 'Kenya' } }, { isNational: { equals: true } }] }, limit: 1 })).docs[0]
  const saTeam = (await payload.find({ collection: 'teams', where: { and: [{ name: { like: 'South Africa' } }, { isNational: { equals: true } }] }, limit: 1 })).docs[0]
  
  if (!kTeam || !saTeam) {
    console.error('❌ Teams not found. Did the previous script fail completely?')
    process.exit(1)
  }

  // Find the stadiums
  const orlando = (await payload.find({ collection: 'stadiums', where: { name: { like: 'Orlando Stadium' } }, limit: 1 })).docs[0]
  const nyayo = (await payload.find({ collection: 'stadiums', where: { name: { like: 'Nyayo' } }, limit: 1 })).docs[0]

  const fixtures = [
    { home: saTeam, away: kTeam, kickoff: '2026-11-13T19:00:00+03:00', stadium: orlando, round: 'First round' },
    { home: kTeam, away: saTeam, kickoff: '2026-11-17T19:00:00+03:00', stadium: nyayo, round: 'Second round' }
  ]

  for (const f of fixtures) {
    // Check if fixture exists
    const existing = await payload.find({
      collection: 'matches',
      where: { 
        and: [
          { homeTeam: { equals: f.home.id } }, 
          { awayTeam: { equals: f.away.id } }, 
          { kickoff: { equals: f.kickoff } }
        ] 
      },
      limit: 1
    })

    if (existing.docs.length > 0) {
      console.log(`✅ Fixture already exists: ${f.home.name} vs ${f.away.name}`)
    } else {
      console.log(`+ Re-creating fixture: ${f.home.name} vs ${f.away.name} (${f.kickoff})`)
      try {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id, homeTeam: f.home.id, awayTeam: f.away.id,
            home: f.home.name, away: f.away.name,
            kickoff: f.kickoff, stadium: f.stadium?.id, status: 'scheduled',
            round: f.round, sport: sport.id
          },
          context: { 
            skipStadiumCheck: true, 
            skipClashCheck: true,
            skipDraftLineups: true // <-- THIS FIXES THE ERROR
          }
        })
        console.log(`   ✅ Successfully created.`)
      } catch (e) {
        console.error(`   ❌ Failed: ${e.message}`)
      }
    }
  }

  console.log('\n=== DONE ===')
}

main().catch(e => { console.error(e); process.exit(1) })