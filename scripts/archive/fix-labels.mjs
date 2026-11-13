import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })
const { docs } = await payload.find({ collection: 'squad-players', limit: 10000, pagination: false, depth: 0 })
console.log(`Found ${docs.length} players. Force-updating...`)

let n = 0
for (const d of docs) {
  const nm = String(d.name ?? '')
  const sh = d.shirtNumber
  const displayLabel = nm ? (sh ? `${nm} (#${sh})` : nm) : 'Unnamed Player'
  
  await payload.update({ 
      collection: 'squad-players', 
      id: d.id, 
      data: { displayLabel }, 
      overrideAccess: true,
      context: { skipHooks: true } // THIS MAKES IT FAST
  })
  n++
  if (n % 100 === 0) console.log(`Updated ${n} / ${docs.length}...`)
}
console.log(`✅ Force-backfilled ${n} players.`)
process.exit(0)
