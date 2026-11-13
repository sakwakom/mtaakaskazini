import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'
import fs from 'node:fs'

const payload = await getPayload({ config })

const KPL_TEAMS = [
  'KCB FC', 'Gor Mahia', 'AFC Leopards', 'Police FC', 'Shabana FC',
  'Mara Sugar FC', '3K FC', "Murang'a Seal", 'Posta Rangers FC',
  'Bandari FC', 'Tusker FC', 'Migori Youth FC', 'APS Bomet',
  'Ulinzi Stars', 'Kakamega Homeboyz', 'Mathare United',
  'Nairobi United', 'Mombasa United'
]

async function main() {
  console.log('=== FETCHING KPL SQUAD PLAYERS ===\n')

  // 1. Find all KPL teams in the DB
  const teamsRes = await payload.find({
    collection: 'teams',
    where: { name: { in: KPL_TEAMS } },
    limit: 100,
    depth: 0
  })
  
  const teams = teamsRes.docs
  const teamIds = teams.map(t => t.id)
  
  if (teams.length === 0) {
    console.log('No KPL teams found in DB. Check team names.')
    process.exit(1)
  }

  // 2. Fetch all players for these teams
  const playersRes = await payload.find({
    collection: 'squad-players',
    where: { team: { in: teamIds } },
    limit: 2000,
    depth: 0
  })

  const players = playersRes.docs
  console.log(`Found ${players.length} players across ${teams.length} KPL teams.\n`)

  // 3. Group players by team ID
  const byTeam = new Map()
  for (const t of teams) byTeam.set(t.id, [])
  for (const p of players) {
    const tid = typeof p.team === 'object' ? p.team?.id : p.team
    if (byTeam.has(tid)) byTeam.get(tid).push(p)
  }

  // 4. Build the output text
  const out = []
  out.push('=== KPL SQUAD AUDIT ===')
  out.push(`Generated: ${new Date().toISOString()}\n`)

  let totalPlaceholders = 0
  let totalMissingNums = 0
  let totalMissingPos = 0

  // Iterate through teams in the order of the KPL_TEAMS array
  for (const teamName of KPL_TEAMS) {
    // Find the actual DB team (in case of case differences)
    const team = teams.find(t => t.name.toLowerCase() === teamName.toLowerCase())
    if (!team) {
      out.push(`\n======================================================`)
      out.push(`TEAM: ${teamName}`)
      out.push(`======================================================`)
      out.push(`❌ TEAM NOT FOUND IN DB`)
      continue
    }

    const squad = byTeam.get(team.id) || []
    
    // Sort by shirt number, then name
    squad.sort((a, b) => {
      const numA = a.shirtNumber != null ? Number(a.shirtNumber) : 999
      const numB = b.shirtNumber != null ? Number(b.shirtNumber) : 999
      if (numA !== numB) return numA - numB
      return String(a.name).localeCompare(String(b.name))
    })

    out.push(`\n======================================================`)
    out.push(`TEAM: ${team.name} (ID: ${team.id}) - ${squad.length} players`)
    out.push(`======================================================`)

    if (squad.length === 0) {
      out.push('  (No players in squad)')
      continue
    }

    out.push('  ' + 'ID'.padEnd(5) + ' | ' + 'No.'.padEnd(3) + ' | ' + 'Pos'.padEnd(5) + ' | Name')
    out.push('  ' + '-'.repeat(60))

    for (const p of squad) {
      const id = String(p.id).padEnd(5)
      const num = p.shirtNumber != null ? `#${String(p.shirtNumber).padEnd(2)}` : '#--'
      const pos = p.position ? `[${p.position.padEnd(3)}]` : '[---]'
      
      let name = p.name
      
      // Flag placeholders
      if (name.includes('Placeholder Player')) {
        name += ' ⚠️ (AUTO-PLACEHOLDER)'
        totalPlaceholders++
      } else if (name.match(/^(Player \d+|Player$)/i)) {
        name += ' ⚠️ (AUTO-NAME)'
      }

      if (p.shirtNumber == null) totalMissingNums++
      if (!p.position) totalMissingPos++

      out.push(`  ${id} | ${num} | ${pos} | ${name}`)
    }
  }

  out.push('\n======================================================')
  out.push('SUMMARY')
  out.push('======================================================')
  out.push(`Total Players Scanned: ${players.length}`)
  out.push(`Missing Shirt Numbers: ${totalMissingNums}`)
  out.push(`Missing Positions:     ${totalMissingPos}`)
  out.push(`Auto-Placeholders:     ${totalPlaceholders}`)

  const text = out.join('\n')
  fs.writeFileSync('kpl-squads-audit.txt', text, 'utf8')

  console.log(`\n✅ Audit saved to: kpl-squads-audit.txt`)
  console.log(`   Total players: ${players.length}`)
  console.log(`   Missing shirt numbers: ${totalMissingNums}`)
  console.log(`   Missing positions: ${totalMissingPos}`)
  console.log(`   Placeholders: ${totalPlaceholders}`)
  console.log('\nOpen the file in VS Code or Notepad to review the squads.')
}

main().catch(e => { console.error(e); process.exit(1) })