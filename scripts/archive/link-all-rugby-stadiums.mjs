import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const stadiumLinks = [
  // --- MEN'S RUGBY ---
  { team: 'Kenya Harlequin FC', stadium: 'RFUEA Ground' },
  { team: 'Nondescripts RFC', stadium: 'Ngong Racecourse' },
  { team: 'Strathmore Leos', stadium: 'Strathmore University Sports Complex' },
  { team: 'Impala RFC', stadium: 'Impala Club' },
  { team: 'Mwamba RFC', stadium: 'Goan Institute' },
  { team: 'KU Blak Blad', stadium: 'Kenyatta University Main Campus Grounds' },
  { team: 'JKUAT Cougars', stadium: 'JKUAT Grounds' },
  { team: 'Nakuru RFC', stadium: 'Nakuru Athletic Club Grounds' },
  { team: 'Menengai Oilers', stadium: 'Nakuru ASK Showground' },
  { team: 'Kabras Sugar RFC', stadium: 'Kakamega ASK Showground (Bull Ring)' },

  // --- WOMEN'S RUGBY ---
  { team: 'Kenya Harlequin FC', stadium: 'RFUEA Ground' }, 
  { team: 'Jackals Women', stadium: 'Kakamega ASK Showground (Bull Ring)' },
  { team: 'Impala Roans', stadium: 'Impala Club' },
  { team: 'Mwamba Ladies', stadium: 'Goan Institute' },
  { team: 'Nakuru Ladies', stadium: 'Nakuru Athletic Club Grounds' },
  { team: 'NYS Ladies', stadium: 'NYS Grounds' }
]

async function run() {
  console.log(`Starting stadium home team linking...`)
  let linked = 0, skipped = 0, errors = 0

  for (const link of stadiumLinks) {
    try {
      // 1. Find the Team
      const teamRes = await payload.find({
        collection: 'teams',
        where: { name: { equals: link.team } },
        limit: 1,
      })
      const team = teamRes.docs[0]
      
      // 2. Find the Stadium
      const stadiumRes = await payload.find({
        collection: 'stadiums',
        where: { name: { equals: link.stadium } },
        limit: 1,
      })
      const stadium = stadiumRes.docs[0] // Fixed: removed the ': any'

      if (!team) {
        console.log(`⚠️ Team not found in DB (skipped): ${link.team}`)
        skipped++
        continue
      }
      if (!stadium) {
        console.log(`⚠️ Stadium not found in DB (skipped): ${link.stadium}`)
        skipped++
        continue
      }

      // 3. Get current home teams (array of IDs)
      const currentTeams = (stadium.homeTeams || []).map((t) => 
        typeof t === 'object' ? t.id : t
      )

      // 4. Check if already linked
      if (currentTeams.includes(team.id)) {
        console.log(`⏭️ Already linked: ${team.name} -> ${stadium.name}`)
        skipped++
        continue
      }

      // 5. Append and Update
      await payload.update({
        collection: 'stadiums',
        id: stadium.id,
        data: {
          homeTeams: [...currentTeams, team.id]
        },
        overrideAccess: true,
        context: { skipHooks: true }
      })
      
      console.log(`✅ Linked: ${team.name} -> ${stadium.name}`)
      linked++
      
    } catch (err) {
      console.error(`❌ Failed to link ${link.team}:`, err.message)
      errors++
    }
  }

  console.log(`\n🎉 Done! Linked ${linked}, Skipped ${skipped}, Errors ${errors}.`)
  process.exit(0)
}

run()
