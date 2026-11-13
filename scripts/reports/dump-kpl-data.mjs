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

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

async function main() {
  console.log('=== FETCHING KPL DATA ===\n')
  
  // 1. Find the KPL Competition
  const compRes = await payload.find({
    collection: 'competitions',
    where: { name: { like: 'Kenya Premier League' } },
    limit: 1
  })
  const comp = compRes.docs[0]
  if (!comp) {
    console.error('❌ Kenya Premier League competition not found')
    process.exit(1)
  }
  console.log(`Found Competition: ${comp.name} (ID: ${comp.id})`)

  // 2. Fetch all matches for this competition
  const matchesRes = await payload.find({
    collection: 'matches',
    where: { competition: { equals: comp.id } },
    limit: 2000,
    depth: 1,
    sort: 'kickoff'
  })
  const matches = matchesRes.docs
  console.log(`Found ${matches.length} matches in DB.\n`)

  const out = []
  out.push(`=== KPL DATA DUMP ===`)
  out.push(`Competition: ${comp.name} | ID: ${comp.id}`)
  out.push(`Total Matches: ${matches.length}\n`)

  // 3. Loop through teams
  for (const teamName of KPL_TEAMS) {
    out.push(`\n======================================================`)
    out.push(`TEAM: ${teamName}`)
    out.push(`======================================================`)

    // Find the team in DB
    const teamRes = await payload.find({
      collection: 'teams',
      where: { name: { like: teamName } },
      limit: 1,
      depth: 0
    })
    const team = teamRes.docs[0]
    
    if (!team) {
      out.push(`❌ TEAM NOT FOUND IN DB`)
      continue
    }

    out.push(`DB Name: ${team.name} (ID: ${team.id})`)

    // Find matches for this team
    const teamMatches = matches.filter(m => {
      const h = String(m.home || '').toLowerCase()
      const a = String(m.away || '').toLowerCase()
      const t = teamName.toLowerCase()
      return h.includes(t) || a.includes(t)
    })

    out.push(`\n--- MATCHES (${teamMatches.length}) ---`)
    for (const m of teamMatches) {
      const date = m.kickoff.split('T')[0]
      const isHome = String(m.home).toLowerCase().includes(teamName.toLowerCase())
      const opp = isHome ? m.away : m.home
      const side = isHome ? 'HOME' : 'AWAY'
      
      out.push(`Match ID: ${String(m.id).padEnd(4)} | ${date} | ${side} vs ${opp} | Status: ${m.status}`)
    }

    // Find squad players
    const squadRes = await payload.find({
      collection: 'squad-players',
      where: { team: { equals: team.id } },
      limit: 200,
      depth: 0
    })
    
    out.push(`\n--- SQUAD PLAYERS (${squadRes.docs.length}) ---`)
    
    // Sort by shirt number, then name
    const squad = [...squadRes.docs].sort((a, b) => {
      const numA = a.shirtNumber != null ? Number(a.shirtNumber) : 999
      const numB = b.shirtNumber != null ? Number(b.shirtNumber) : 999
      if (numA !== numB) return numA - numB
      return String(a.name).localeCompare(String(b.name))
    })

    for (const p of squad) {
      const num = p.shirtNumber != null ? String(p.shirtNumber).padStart(2, ' ') : '--'
      const pos = p.position ? `[${p.position}]` : '   '
      out.push(`Player ID: ${String(p.id).padEnd(4)} | #${num} | ${pos} | ${p.name}`)
    }
  }

  // 4. Save to file
  const text = out.join('\n')
  fs.writeFileSync('kpl-dump.txt', text, 'utf8')
  console.log(`\n✅ Dump saved to: kpl-dump.txt`)
  console.log('You can open it in VS Code or Notepad.')
}
main().catch(e => { console.error(e); process.exit(1) })