import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function updateTeamName(oldName, newName) {
  try {
    const res = await payload.find({ collection: 'teams', where: { name: { equals: oldName } } })
    if (res.docs.length === 0) return
    const team = res.docs[0]
    
    // Check if newName is already taken
    const check = await payload.find({ collection: 'teams', where: { name: { equals: newName } } })
    const finalName = (check.docs.length > 0 && check.docs[0].id !== team.id) ? `${newName} (Old)` : newName
    
    await payload.update({
      collection: 'teams',
      id: team.id,
      data: { name: finalName },
      overrideAccess: true,
      context: { skipHooks: true }
    })
    console.log(`✅ Renamed: "${oldName}" -> "${finalName}"`)
  } catch (err) {
    console.error(`❌ Failed to rename ${oldName}:`, err.message)
  }
}

async function linkHomeTeam(teamName, stadiumName) {
  const teamRes = await payload.find({ collection: 'teams', where: { name: { equals: teamName } } })
  const stadiumRes = await payload.find({ collection: 'stadiums', where: { name: { equals: stadiumName } } })
  
  const team = teamRes.docs[0]
  const stadium = stadiumRes.docs[0]

  if (!team || !stadium) return

  const current = (stadium.homeTeams || []).map(x => typeof x === 'object' ? x.id : x)
  if (current.includes(team.id)) return // Already linked

  await payload.update({
    collection: 'stadiums',
    id: stadium.id,
    data: { homeTeams: [...current, team.id] },
    overrideAccess: true,
    context: { skipHooks: true }
  })
  console.log(`🔗 Linked: ${teamName} -> ${stadiumName}`)
}

async function run() {
  console.log('1. Cleaning up duplicate and inconsistent team names...')
  
  // Standardize the names
  await updateTeamName('KU Blak Blad', 'KU Blakblad') // This will become KU Blakblad (Old) if both exist
  await updateTeamName('KCB Rugby Club', 'KCB RFC')
  await updateTeamName('Kenya Harlequins RFC', 'Kenya Harlequins')
  await updateTeamName('Mwamba Rfc', 'Mwamba RFC')
  await updateTeamName('Kenya Harlequin FC', 'Kenya Harlequins (Women)')

  console.log('\n2. Fixing Stadium Home Team Links...')
  
  // Kenya Harlequins (Men + Women)
  await linkHomeTeam('Kenya Harlequins', 'RFUEA Ground')
  await linkHomeTeam('Kenya Harlequins (Women)', 'RFUEA Ground')
  
  // KU Blakblad
  await linkHomeTeam('KU Blakblad', 'Kenyatta University Main Campus Grounds')
  
  // Mwamba RFC
  await linkHomeTeam('Mwamba RFC', 'Goan Institute')

  // Make sure other teams are linked correctly
  await linkHomeTeam('KCB RFC', 'RFUEA Ground') // Assuming KCB plays at RFUEA
  await linkHomeTeam('Strathmore Leos', 'Strathmore University Sports Complex')
  await linkHomeTeam('Impala RFC', 'Impala Club')
  await linkHomeTeam('Impala Roans', 'Impala Club')
  await linkHomeTeam('Nondescripts RFC', 'Ngong Racecourse')
  await linkHomeTeam('Nakuru RFC', 'Nakuru Athletic Club Grounds')
  await linkHomeTeam('Nakuru Ladies', 'Nakuru Athletic Club Grounds')
  await linkHomeTeam('Menengai Oilers', 'Nakuru ASK Showground')
  await linkHomeTeam('Kabras RFC', 'Kakamega ASK Showground (Bull Ring)')
  await linkHomeTeam('Jackals Women', 'Kakamega ASK Showground (Bull Ring)')

  console.log('\n🎉 Done! Names cleaned and stadiums updated.')
  process.exit(0)
}

run()
