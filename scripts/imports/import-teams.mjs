import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const teamsToImport = [
  // --- FKF DIVISION ONE ZONE A (MEN) ---
  { name: 'Bumbani Stars', gender: 'men', county: 'Kitui' }, 
  { name: 'Delmonte', gender: 'men', county: 'Kiambu' },
  { name: 'Kahawa United', gender: 'men', county: 'Nairobi' },
  { name: 'Simba Apparel', gender: 'men', county: 'Nairobi' },
  { name: 'Teita Estate', gender: 'men', county: 'Taita Taveta' },
  { name: 'Zetech Titans', gender: 'men', county: 'Kiambu' },
  { name: 'Denmak', gender: 'men', county: 'Nairobi' },
  { name: 'Kibra United', gender: 'men', county: 'Nairobi' },
  { name: 'Strathmore Uni.', gender: 'men', county: 'Nairobi' },
  { name: 'Gituru', gender: 'men', county: "Murang'a" },
  { name: 'Congo Boys', gender: 'men', county: 'Nairobi' },
  { name: 'Royal Fresh', gender: 'men', county: '' }, 
  { name: 'KAPA FC', gender: 'men', county: 'Nairobi' },
  { name: 'Green Berets', gender: 'men', county: 'Nairobi' },

  // --- FKF DIVISION ONE ZONE C (MEN) ---
  { name: 'Nakuru Bucks', gender: 'men', county: 'Nakuru' },
  { name: 'Trans Nzoia Allstars', gender: 'men', county: 'Trans Nzoia' },
  { name: 'Vickers', gender: 'men', county: 'Kakamega' },
  { name: 'Reale Hospital', gender: 'men', county: 'Trans Nzoia' },
  { name: 'Samitsi', gender: 'men', county: 'Kakamega' },
  { name: "St. Joseph's Youth", gender: 'men', county: 'Bungoma' },
  { name: 'Psalms 105', gender: 'men', county: 'Uasin Gishu' },
  { name: 'GFE 105', gender: 'men', county: 'Uasin Gishu' },
  { name: 'Napetet Titans', gender: 'men', county: 'Turkana' },
  { name: 'Bungoma Superstars', gender: 'men', county: 'Bungoma' },
  { name: 'Kipchimchim', gender: 'men', county: 'Kericho' },
  { name: 'Amani Youth', gender: 'men', county: 'Kisumu' },
  { name: 'Suna West', gender: 'men', county: 'Migori' },
  { name: 'APS Seal', gender: 'men', county: 'Bungoma' },
  { name: 'Great Rift', gender: 'men', county: 'Nakuru' },

  // --- FKF WOMEN DIVISION ONE ZONE B (WOMEN) ---
  { name: 'Jamba Minto FC', gender: 'women', county: 'Mombasa' },
  { name: 'Taqwa Queens', gender: 'women', county: 'Mombasa' },
  { name: 'Red Sea Matrics FC', gender: 'women', county: 'Mombasa' },
  { name: 'Mombasa Olympics FC', gender: 'women', county: 'Mombasa' },
  { name: 'Ulinzi Starlets FC', gender: 'women', county: 'Nairobi' },
  { name: 'Sunderland Eagles FC', gender: 'women', county: 'Nairobi' },
  { name: 'Kibera Soccer Ladies', gender: 'women', county: 'Nairobi' },
  { name: 'KHH Ladies FC', gender: 'women', county: 'Nairobi' },
  { name: 'Ocean D Ladies FC', gender: 'women', county: 'Mombasa' },
  { name: 'Arrows of Kaptembwo FC', gender: 'women', county: 'Nakuru' },
  { name: 'Ushindi Vision Starlets FC', gender: 'women', county: 'Nairobi' },
  { name: 'Kisiwa Allstars FC', gender: 'women', county: 'Mombasa' },
  { name: 'Real Sea Ladies FC', gender: 'women', county: 'Mombasa' },
  { name: 'Elim Starlets FC', gender: 'women', county: 'Nairobi' },
  { name: 'Mombasa Queens FC', gender: 'women', county: 'Mombasa' },
  { name: 'Gideons Starlets FC', gender: 'women', county: 'Homa Bay' },

  // --- NAIROBI EAST REGIONAL LEAGUE ZONE B (MEN) ---
  { name: 'The Light', gender: 'men', county: 'Nairobi' },
  { name: 'Mentors', gender: 'men', county: 'Nairobi' },
  { name: 'Fortune Kinderen', gender: 'men', county: 'Nairobi' },
  { name: 'Holy Mary', gender: 'men', county: 'Nairobi' },
  { name: 'The Church Boyz', gender: 'men', county: 'Nairobi' },
  { name: 'Terror Squad', gender: 'men', county: 'Nairobi' },
  { name: 'RDU', gender: 'men', county: 'Nairobi' },
  { name: 'Viongozi Pac University', gender: 'men', county: 'Nairobi' },
  { name: 'Soweto Bromley', gender: 'men', county: 'Nairobi' },
  { name: 'Santos Hotspurs', gender: 'men', county: 'Nairobi' },
  { name: 'Victors Faith / Solmart', gender: 'men', county: 'Nairobi' },
  { name: 'Mwiki United', gender: 'men', county: 'Nairobi' },
  { name: 'Dandora Rangers', gender: 'men', county: 'Nairobi' },
  { name: 'City Lions', gender: 'men', county: 'Nairobi' },
  { name: 'Kuza FC', gender: 'men', county: 'Nairobi' },
  { name: 'New Njiru', gender: 'men', county: 'Nairobi' },
  { name: 'Joska 39 All Stars', gender: 'men', county: 'Nairobi' },
  { name: 'Glorions', gender: 'men', county: 'Nairobi' },
  { name: 'NFC Kenya / 44 Bulldogs', gender: 'men', county: 'Nairobi' },
  { name: 'Tumaini / TAF FC', gender: 'men', county: 'Nairobi' }
]

console.log('Fetching Football Sport ID...')
const sportRes = await payload.find({ collection: 'sports', where: { name: { equals: 'Football' } } })
const sportId = sportRes.docs[0]?.id

if (!sportId) {
  console.error('❌ Football sport not found in database. Please create it first.')
  process.exit(1)
}

let created = 0, skipped = 0;

for (const team of teamsToImport) {
  // Check if team already exists
  const existing = await payload.find({ 
    collection: 'teams', 
    where: { name: { equals: team.name } } 
  })

  if (existing.docs.length > 0) {
    console.log(`⏭️ Skipped (exists): ${team.name}`)
    skipped++
    continue
  }

  // Create the new team
  try {
    await payload.create({
      collection: 'teams',
      data: {
        name: team.name,
        gender: team.gender, // Casting removed for .mjs compatibility
        county: team.county || undefined,
        country: 'Kenya',
        sport: sportId,
        active: true
      },
    })
    console.log(`✅ Created: ${team.name}`)
    created++
  } catch (err) {
    console.error(`❌ Failed: ${team.name}`, err)
  }
}

console.log(`\n🎉 Done! Created ${created} teams, skipped ${skipped} existing ones.`)
console.log(`Note: You will need to upload the Team Logos manually in the admin panel.`)
process.exit(0)
