import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

// All 49 coaches are set to CAF A here. 
// If your 'value' in lib/licences.ts is different than 'caf-a', 
// change 'caf-a' to match it before running.
const coachUpdates = [
  { name: 'Abdirahman Ali Abubakar', licences: [{ licence: 'caf-a' }] },
  { name: 'Abdul Iddi Salim', licences: [{ licence: 'caf-a' }] },
  { name: 'Anthony Akhulia', licences: [{ licence: 'caf-a' }] },
  { name: 'Anthony Kimani', licences: [{ licence: 'caf-a' }] },
  { name: 'Beldine Odemba', licences: [{ licence: 'caf-a' }] },
  { name: 'Benjamin Nyangweso', licences: [{ licence: 'caf-a' }] },
  { name: 'Bernard Kawinzi', licences: [{ licence: 'caf-a' }] },
  { name: 'Charles Okere', licences: [{ licence: 'caf-a' }] },
  { name: 'David Ouma', licences: [{ licence: 'caf-a' }] },
  { name: 'David Bujego', licences: [{ licence: 'caf-a' }] },
  { name: 'Dunstan Nyaudo', licences: [{ licence: 'caf-a' }] },
  { name: 'Edward Manoah', licences: [{ licence: 'caf-a' }] },
  { name: 'Francis Baraza', licences: [{ licence: 'caf-a' }] },
  { name: 'Frederick Ambani', licences: [{ licence: 'caf-a' }] },
  { name: 'George Maina', licences: [{ licence: 'caf-a' }] },
  { name: 'George Ondula', licences: [{ licence: 'caf-a' }] },
  { name: 'George Midenyo', licences: [{ licence: 'caf-a' }] },
  { name: 'George Ouma', licences: [{ licence: 'caf-a' }] },
  { name: 'Gilbert Selebwa', licences: [{ licence: 'caf-a' }] },
  { name: 'Godfrey Oduor', licences: [{ licence: 'caf-a' }] },
  { name: 'Haggai Amonde', licences: [{ licence: 'caf-a' }] },
  { name: 'Hesbon Nyabinge', licences: [{ licence: 'caf-a' }] },
  { name: 'Jacob Mulee', licences: [{ licence: 'caf-a' }] },
  { name: 'Jackline Juma', licences: [{ licence: 'caf-a' }] },
  { name: 'John Njogu', licences: [{ licence: 'caf-a' }] },
  { name: 'John Kamau', licences: [{ licence: 'caf-a' }] },
  { name: 'Joseph Wambua', licences: [{ licence: 'caf-a' }] },
  { name: 'Kennedy Odhiambo', licences: [{ licence: 'caf-a' }] },
  { name: 'Kennedy Musyoka', licences: [{ licence: 'caf-a' }] },
  { name: 'Kenneth Kenyatta', licences: [{ licence: 'caf-a' }] },
  { name: 'Leonard Kigen', licences: [{ licence: 'caf-a' }] },
  { name: 'Leonard Odipo', licences: [{ licence: 'caf-a' }] },
  { name: 'Leonard Saleh', licences: [{ licence: 'caf-a' }] },
  { name: 'Francis Kimanzi', licences: [{ licence: 'caf-a' }] },
  { name: 'Michael Mururi', licences: [{ licence: 'caf-a' }] },
  { name: 'Musa Otieno', licences: [{ licence: 'caf-a' }] },
  { name: 'Nicholas Okinyo', licences: [{ licence: 'caf-a' }] },
  { name: 'Michael Amenga', licences: [{ licence: 'caf-a' }] },
  { name: 'Peter Okidi', licences: [{ licence: 'caf-a' }] },
  { name: 'Robert Matano', licences: [{ licence: 'caf-a' }] },
  { name: 'Salim Ali', licences: [{ licence: 'caf-a' }] },
  { name: 'Samuel Omollo', licences: [{ licence: 'caf-a' }] },
  { name: 'Edward Seda', licences: [{ licence: 'caf-a' }] },
  { name: 'Twahir Muhiddin', licences: [{ licence: 'caf-a' }] },
  { name: 'Stanley Okumbi', licences: [{ licence: 'caf-a' }] },
  { name: 'Stephen Ocholla', licences: [{ licence: 'caf-a' }] },
  { name: 'William Muluya', licences: [{ licence: 'caf-a' }] },
  { name: 'Yusuf Chippo', licences: [{ licence: 'caf-a' }] },
  { name: 'Zedekiah Otieno', licences: [{ licence: 'caf-a' }] }
]

console.log(`Updating licences for ${coachUpdates.length} coaches...`)
let updated = 0
let skipped = 0

for (const update of coachUpdates) {
  const existing = await payload.find({
    collection: 'coaches',
    where: { name: { equals: update.name } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs.length === 0) {
    console.log(`⚠️ Skipped (not found in DB): ${update.name}`)
    skipped++
    continue
  }

  const existingDoc = existing.docs[0]
  try {
    await payload.update({
      collection: 'coaches',
      id: existingDoc.id,
      data: {
        licences: update.licences
      },
      overrideAccess: true,
    })
    console.log(`🔄 Added CAF A to: ${update.name}`)
    updated++
  } catch (err) {
    console.error(`❌ Failed to update ${update.name}:`, String(err))
  }
}

console.log(`\n🎉 Done! Updated ${updated} coaches. Skipped ${skipped}.`)
process.exit(0)
