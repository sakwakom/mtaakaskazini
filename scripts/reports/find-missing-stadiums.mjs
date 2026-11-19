import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })
const AS_CSV = process.argv.includes('--csv')
const OUT_FILE = 'missing-stadiums.csv'

async function main() {
  console.log('🔍 Searching for finished matches without a stadium...\n')

  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { equals: 'finished' } },
        { or: [
          { stadium: { exists: false } },
          { stadium: { equals: null } }
        ]}
      ]
    },
    sort: 'kickoff',
    depth: 1, // Fetch competition name
    limit: 1000, // Increase if you have more than 1000 matches
  })

  const matches = res.docs

  if (matches.length === 0) {
    console.log('✅ All finished matches have a stadium assigned!')
    process.exit(0)
  }

  console.log(`❌ Found ${matches.length} finished match(es) missing a stadium.\n`)

  if (AS_CSV) {
    const lines = ['Match ID,Date,Competition,Match Label']
    
    for (const m of matches) {
      const date = new Date(m.kickoff).toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi' })
      const comp = typeof m.competition === 'object' ? m.competition.name : m.competition
      const label = m.label || `${m.home} v ${m.away}`
      // Escape commas in names
      lines.push(`${m.id},"${date}","${comp}","${label}"`)
    }

    fs.writeFileSync(OUT_FILE, lines.join('\n'), 'utf8')
    console.log(`✅ Exported to ${OUT_FILE}`)
  } else {
    for (const m of matches) {
      const date = new Date(m.kickoff).toLocaleDateString('en-GB', { timeZone: 'Africa/Nairobi' })
      const comp = typeof m.competition === 'object' ? m.competition.name : m.competition
      console.log(`❌ [ID: ${m.id}] ${date} | ${comp}`)
      console.log(`   ${m.label || `${m.home} v ${m.away}`}`)
    }
    console.log('\n💡 Tip: Run with `--csv` to export to a spreadsheet.')
  }

  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })