import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const HOMBOYZ_SUBS = [
  { minute: 45, off: 'David Majak', on: 'Timothy Lumasai Ndayala' },
  { minute: 45, off: 'Brian Omondi Opondo', on: 'Ibrahim Wanzala' },
  { minute: 63, off: 'Thomas Omolle', on: 'Ibrahim Joshua Mwakasaba' },
  { minute: 64, off: 'Lennox Kariuki Kimani', on: 'Joseph Kuloba' }
]

const HOMBOYZ_CARDS = [
  { minute: 78, player: 'Maurice Ojwang' }
]

const KCB_SUBS = [
  { minute: 45, off: 'Omar Kipngetich', on: 'Evans Ochieng Malo' },
  { minute: 45, off: 'Apollo Otieno', on: 'Fortune Omoto' },
  { minute: 65, off: 'Batshi Mambote Assis', on: 'Feargod Samuel Temidayo' },
  { minute: 67, off: 'Richard Omondi', on: 'Alfred Ratolo' },
  { minute: 69, off: 'Batshi Mambote Assis', on: 'Feargod Samuel Temidayo' },
  { minute: 85, off: 'Paul Kinyanjui', on: 'Memphrey Wandera' }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1])
  return dp[m][n]
}

function findPlayer(name, dbPlayers) {
  const target = cleanName(name)
  
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) return match
  
  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) return match

  const targetWords = target.split(' ').filter(w => w.length > 2)
  let bestMatch = null
  let bestScore = 0
  for (const p of dbPlayers) {
    const dbWords = cleanName(p.name).split(' ')
    let score = 0
    for (const tw of targetWords) {
      if (dbWords.some(dw => dw === tw || levenshtein(dw, tw) <= 2)) score++
    }
    if (score >= Math.min(targetWords.length, 2) && score > bestScore) {
      bestScore = score
      bestMatch = p
    }
  }
  return bestMatch
}

async function main() {
  console.log(APPLY ? '=== APPLYING HOMBOYZ vs KCB EVENTS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // FIND MATCH BY LABEL (Avoids team ID mix-ups)
  console.log('Searching for match by label...')
  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'Homeboyz' } },
        { label: { like: 'KCB' } }
      ]
    },
    sort: '-kickoff',
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found by label.')
    process.exit(1)
  }

  // Determine which team is Homeboyz and which is KCB based on the label
  const isHomeboyzHome = cleanName(match.home).includes('homeboyz')
  const homeboyzTeamId = isHomeboyzHome ? (typeof match.homeTeam === 'object' ? match.homeTeam.id : match.homeTeam) : (typeof match.awayTeam === 'object' ? match.awayTeam.id : match.awayTeam)
  const kcbTeamId = isHomeboyzHome ? (typeof match.awayTeam === 'object' ? match.awayTeam.id : match.awayTeam) : (typeof match.homeTeam === 'object' ? match.homeTeam.id : match.homeTeam)

  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`Homeboyz is ${isHomeboyzHome ? 'HOME' : 'AWAY'}\n`)

  // Fetch Squads
  const homeboyzSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: homeboyzTeamId } }, limit: 100 })).docs
  const kcbSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: kcbTeamId } }, limit: 100 })).docs

  const newEvents = []

  // --- PROCESS HOMBOYZ ---
  console.log(`--- Processing HOMBOYZ Subs ---`)
  for (const sub of HOMBOYZ_SUBS) {
    const onPlayer = findPlayer(sub.on, homeboyzSquad)
    const offPlayer = findPlayer(sub.off, homeboyzSquad)
    
    if (!onPlayer) { console.log(`   ❌ Skipping ${sub.minute}': ON "${sub.on}" not found.`); continue }
    if (!offPlayer) { console.log(`   ❌ Skipping ${sub.minute}': OFF "${sub.off}" not found.`); continue }
    
    console.log(`   ✅ ${sub.minute}': "${offPlayer.name}" -> "${onPlayer.name}"`)
    newEvents.push({ type: 'sub', teamRef: homeboyzTeamId, playerRef: onPlayer.id, offRef: offPlayer.id, minute: sub.minute })
  }

  console.log(`\n--- Processing HOMBOYZ Cards ---`)
  for (const card of HOMBOYZ_CARDS) {
    const player = findPlayer(card.player, homeboyzSquad)
    if (!player) { console.log(`   ❌ Skipping ${card.minute}': "${card.player}" not found.`); continue }
    
    console.log(`   🟨 ${card.minute}': ${player.name}`)
    newEvents.push({ type: 'yellow', teamRef: homeboyzTeamId, playerRef: player.id, minute: card.minute })
  }

  // --- PROCESS KCB ---
  console.log(`\n--- Processing KCB Subs ---`)
  for (const sub of KCB_SUBS) {
    const onPlayer = findPlayer(sub.on, kcbSquad)
    const offPlayer = findPlayer(sub.off, kcbSquad)
    
    if (!onPlayer) { console.log(`   ❌ Skipping ${sub.minute}': ON "${sub.on}" not found.`); continue }
    if (!offPlayer) { console.log(`   ❌ Skipping ${sub.minute}': OFF "${sub.off}" not found.`); continue }
    
    console.log(`   ✅ ${sub.minute}': "${offPlayer.name}" -> "${onPlayer.name}"`)
    newEvents.push({ type: 'sub', teamRef: kcbTeamId, playerRef: onPlayer.id, offRef: offPlayer.id, minute: sub.minute })
  }

  // Save Events
  console.log(`\n--- Saving Events ---`)
  const currentEvents = match.events || []
  
  const eventsToAdd = newEvents.filter(ne => {
    return !currentEvents.some(ce => 
      ce.type === ne.type && 
      ce.minute === ne.minute && 
      (String(typeof ce.playerRef === 'object' ? ce.playerRef.id : ce.playerRef) === String(ne.playerRef) || 
       String(typeof ce.offRef === 'object' ? ce.offRef.id : ce.offRef) === String(ne.offRef))
    )
  })

  if (APPLY && eventsToAdd.length > 0) {
    await payload.update({
      collection: 'matches',
      id: match.id,
      data: { events: [...currentEvents, ...eventsToAdd] },
      overrideAccess: true
    })
    console.log(`✅ Added ${eventsToAdd.length} events to match.`)
  } else if (!APPLY) {
    console.log(`[DRY] Would add ${eventsToAdd.length} events to match.`)
  } else {
    console.log(`⏭️ No new events to add (already exist).`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })