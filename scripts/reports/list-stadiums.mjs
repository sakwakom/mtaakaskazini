import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const results = await payload.find({
  collection: 'stadiums',
  limit: 2000,
  sort: 'name',
})

const names = results.docs.map(doc => doc.name)

console.log(`\n--- COMMA SEPARATED ---\n`)
console.log(names.join(', '))

console.log(`\n--- JS ARRAY FORMAT ---\n`)
console.log(names.map(n => `'${n}'`).join(',\n'))

process.exit(0)
