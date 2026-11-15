import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// --- EXACT DATA FROM TABLE ---
const ELIM_SUBS = [
  { minute: 46, off: 'Asma Salma', on: 'Esther Ingendi' },
  { minute: 47, off: 'Sharon Mukhawa', on: 'Awino Purity' },
  { minute: 48, off: 'Sarah Barasa Naliaka', on: 'Barasa Phoebe' },
  { minute: 62, off: 'Consolata Atieno', on: 'Princencia Odongo' },
  { minute: 87, off: 'Celenstine Wanjala', on: 'Ruth Wekesa' },
  { minute: 92, off: 'Awino Purity', on: 'Celenstine Wanjala' }
]

const ELIM_CARDS = [
  { minute: 70, player: 'Khamete Mary' }
]

const KAYOLE_SUBS = [
  { minute: 63, off: 'Shannez Nyambura', on: 'Adianca Nayoma' },
  { minute: 63, off: 'Eunice Nabwobwa', on: 'Shani Shemaiah' },
  { minute: 86, off: 'Magneta Ochoro (Mata)', on: 'Esther Ngugi' }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

// Levenshtein for Kayole fuzzy matching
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

function findKayolePlayer(name, dbPlayers) {
  const target = cleanName(name)
  
  // 1. Exact
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) return match
  
  // 2. Contains
  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) return match

  // 3. Word matching (handles "Magneta Ochoro" vs "Magneta Ochoro (Mata)")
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
  console.log(APPLY ? '=== APPLYING ELIM vs KAYOLE EVENTS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  // 1. Find Teams
  const allElim = await payload.find({ collection: 'teams', where: { name: { like: 'Elim White' } }, limit: 5, depth: 0 })
  const elim = allElim.docs[0]
  
  const allKayole = await payload.find({ collection: 'teams', where: { name: { like: 'Kayole' } }, limit: 5, depth: 0 })
  const kayole = allKayole.docs[0]

  if (!elim || !kayole) {
    console.error('❌ Could not find Elim White Ladies or Kayole Starlets.')
    process.exit(1)
  }

  // 2. Find Match
  const matches = await payload.find({
    collection: 'matches',
    where: {
      or: [
        { and: [{ homeTeam: { equals: elim.id } }, { awayTeam: { equals: kayole.id } }] },
        { and: [{ homeTeam: { equals: kayole.id } }, { awayTeam: { equals: elim.id } }] }
      ]
    },
    sort: '-kickoff',
    depth: 1,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found.')
    process.exit(1)
  }

  const isElimHome = String(match.homeTeam) === String(elim.id) || (typeof match.homeTeam === 'object' && match.homeTeam.id === elim.id)
  const elimSide = isElimHome ? 'home' : 'away'
  const elimTeamId = elim.id
  const kayoleTeamId = kayole.id

  console.log(`Found Match: ${match.label || match.id} (${match.status})`)
  console.log(`Elim is ${elimSide.toUpperCase()}\n`)

  // 3. Fetch Squads
  const elimSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: elimTeamId } }, limit: 100 })).docs
  const kayoleSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: kayoleTeamId } }, limit: 100 })).docs

  const newEvents = []

  // Helper for Elim (Creates if missing)
  const getElimPlayer = async (name) => {
    let p = elimSquad.find(x => cleanName(x.name) === cleanName(name))
    if (p) return p.id
    
    console.log(`   + Creating Elim player: ${name}`)
    if (APPLY) {
      p = await payload.create({
        collection: 'squad-players',
        data: { name, team: elimTeamId, gender: 'female', nationality: 'Kenyan' },
        overrideAccess: true
      })
      elimSquad.push(p)
      return p.id
    }
    return -1
  }

  // --- PROCESS ELIM ---
  console.log(`--- Processing ELIM Subs ---`)
  for (const sub of ELIM_SUBS) {
    const onId = await getElimPlayer(sub.on)
    const offId = await getElimPlayer(sub.off)
    if (onId && offId) {
      console.log(`   ✅ ${sub.minute}': ${sub.off} -> ${sub.on}`)
      newEvents.push({ type: 'sub', teamRef: elimTeamId, playerRef: onId, offRef: offId, minute: sub.minute })
    }
  }

  console.log(`\n--- Processing ELIM Cards ---`)
  for (const card of ELIM_CARDS) {
    const playerId = await getElimPlayer(card.player)
    if (playerId) {
      console.log(`   🟨 ${card.minute}': ${card.player}`)
      newEvents.push({ type: 'yellow', teamRef: elimTeamId, playerRef: playerId, minute: card.minute })
    }
  }

  // --- PROCESS KAYOLE ---
  console.log(`\n--- Processing KAYOLE Subs (Fuzzy Match) ---`)
  for (const sub of KAYOLE_SUBS) {
    const onPlayer = findKayolePlayer(sub.on, kayoleSquad)
    const offPlayer = findKayolePlayer(sub.off, kayoleSquad)
    
    if (!onPlayer) {
      console.log(`   ❌ Skipping ${sub.minute}': ON player "${sub.on}" not found.`)
      continue
    }
    if (!offPlayer) {
      console.log(`   ❌ Skipping ${sub.minute}': OFF player "${sub.off}" not found.`)
      continue
    }
    
    console.log(`   ✅ ${sub.minute}': "${offPlayer.name}" -> "${onPlayer.name}"`)
    newEvents.push({ type: 'sub', teamRef: kayoleTeamId, playerRef: onPlayer.id, offRef: offPlayer.id, minute: sub.minute })
  }

  // 4. Save Events
  console.log(`\n--- Saving Events ---`)
  const currentEvents = match.events || []
  
  // Idempotency check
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