import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const teams = await payload.find({ collection: 'teams', where: { name: { like: 'KCB' } }, limit: 1 })
const team = teams.docs[0]

const matches = await payload.find({
  collection: 'matches',
  where: {
    and: [
      { status: { equals: 'scheduled' } },
      { or: [{ homeTeam: { equals: team.id } }, { awayTeam: { equals: team.id } }] }
    ]
  },
  sort: 'kickoff',
  depth: 0
})

console.log(`Found ${matches.docs.length} scheduled matches for ${team.name}:`)
matches.docs.forEach(m => console.log(`- ${m.label} on ${new Date(m.kickoff).toLocaleDateString()}`))
process.exit(0)