import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const coachesToImport = [
  { name: 'Abdirahman Ali Abubakar', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Abdul Iddi Salim', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Anthony Akhulia', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Anthony Kimani', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Beldine Odemba', gender: 'female', nationality: 'Kenyan', licences: [] },
  { name: 'Benjamin Nyangweso', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Bernard Kawinzi', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Charles Okere', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'David Ouma', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'David Bujego', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Dunstan Nyaudo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Edward Manoah', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Francis Baraza', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Frederick Ambani', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'George Maina', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'George Ondula', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'George Midenyo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'George Ouma', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Gilbert Selebwa', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Godfrey Oduor', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Haggai Amonde', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Hesbon Nyabinge', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Jacob Mulee', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Jackline Juma', gender: 'female', nationality: 'Kenyan', licences: [] },
  { name: 'John Njogu', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'John Kamau', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Joseph Wambua', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Kennedy Odhiambo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Kennedy Musyoka', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Kenneth Kenyatta', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Leonard Kigen', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Leonard Odipo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Leonard Saleh', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Francis Kimanzi', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Michael Mururi', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Musa Otieno', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Nicholas Okinyo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Michael Amenga', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Peter Okidi', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Robert Matano', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Salim Ali', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Samuel Omollo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Edward Seda', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Twahir Muhiddin', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Stanley Okumbi', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Stephen Ocholla', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'William Muluya', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Yusuf Chippo', gender: 'male', nationality: 'Kenyan', licences: [] },
  { name: 'Zedekiah Otieno', gender: 'male', nationality: 'Kenyan', licences: [] }
]

console.log(`Starting import/update of ${coachesToImport.length} coaches...`)
let created = 0
let updated = 0

for (const coach of coachesToImport) {
  const existing = await payload.find({
    collection: 'coaches',
    where: { name: { equals: coach.name } },
    limit: 1,
    overrideAccess: true,
  })

  if (existing.docs.length > 0) {
    const existingDoc = existing.docs[0]
    try {
      await payload.update({
        collection: 'coaches',
        id: existingDoc.id,
        data: {
          licences: coach.licences
        },
        overrideAccess: true,
      })
      console.log(`🔄 Updated licences for: ${coach.name}`)
      updated++
    } catch (err) {
      console.error(`❌ Failed to update ${coach.name}:`, String(err))
    }
  } else {
    try {
      await payload.create({
        collection: 'coaches',
        data: {
          name: coach.name,
          gender: coach.gender,
          nationality: coach.nationality,
          licences: coach.licences
        },
        overrideAccess: true,
      })
      console.log(`✅ Created: ${coach.name}`)
      created++
    } catch (err) {
      console.error(`❌ Failed to create ${coach.name}:`, String(err))
    }
  }
}

console.log(`\n🎉 Done! Created ${created} new coaches, updated ${updated} existing coaches.`)
process.exit(0)
