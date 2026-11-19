import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const STARTING_XI = [
  { name: 'Edah Owendi', shirt: 13 }, // GK
  { name: 'Sharon Andove', shirt: 18 },
  { name: 'Queency Atelo', shirt: 21 },
  { name: 'Mellssa Atyang', shirt: 14 },
  { name: 'Veronica Apondi', shirt: 24 },
  { name: 'Vannesa Namayi', shirt: 23 },
  { name: 'Natasha Awuor', shirt: 16 },
  { name: 'Irene Namale', shirt: 47 },
  { name: 'Veneratta Mkoa', shirt: 35 },
  { name: 'Grace Mashura', shirt: 17 },
  { name: 'Cynthia Okwado', shirt: 10 }
]

const SUBS = [
  { name: 'Rebbeca K.', shirt: 31 },
  { name: 'Sharlot A.', shirt: 19 },
  { name: 'Jarnice O.', shirt: 2 },
  { name: 'Judy J.', shirt: 20 },
  { name: 'Mary M.', shirt: 29 },
  { name: 'Alivitsa I.', shirt: 5 },
  { name: 'Irene O.', shirt: 8 },
  { name: 'Easther M.', shirt: 27 }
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

function findPlayer(name, shirt, dbPlayers) {
  // 1. Shirt Number (Absolute Primary)
  if (shirt) {
    const byShirt = dbPlayers.find(p => p.shirtNumber === shirt)
    if (byShirt) return { player: byShirt, reason: `shirt #${shirt}` }
  }

  // 2. Exact Name
  const target = cleanName(name)
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) {
    // If we have a poster shirt, and the DB player has a different shirt, they are different people.
    if (shirt && match.shirtNumber && match.shirtNumber !== shirt) {
      return { player: null, reason: 'name matched but shirt mismatch' }
    }
    return { player: match, reason: 'exact name' }
  }
  
  // 3. Contains
  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) {
    if (shirt && match.shirtNumber && match.shirtNumber !== shirt) {
      return { player: null, reason: 'name matched but shirt mismatch' }
    }
    return { player: match, reason: 'name contains' }
  }

  // 4. Fuzzy Name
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
  
  if (bestMatch) {
    if (shirt && bestMatch.shirtNumber && bestMatch.shirtNumber !== shirt) {
      return { player: null, reason: 'fuzzy name matched but shirt mismatch' }
    }
    return { player: bestMatch, reason: 'fuzzy name' }
  }

  return { player: null, reason: 'none' }
}

async function main() {
  console.log(APPLY ? '=== BUILDING AFC LEOPARDESS LINEUP ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const matches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { label: { like: 'AFC Leopard' } },
        { label: { like: 'Hildana' } }
      ]
    },
    sort: '-kickoff',
    depth: 2, 
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) {
    console.error('❌ Match not found by label (AFC Leopardess vs Hildana).')
    process.exit(1)
  }

  const homeTeam = match.homeTeam
  const awayTeam = match.awayTeam

  const afcTeam = cleanName(homeTeam.name).includes('afc') || cleanName(homeTeam.name).includes('leopard') 
    ? homeTeam 
    : awayTeam

  const isHome = homeTeam.id === afcTeam.id
  const side = isHome ? 'home' : 'away'
  
  console.log(`Found Match: ${match.label} (${match.status})`)
  console.log(`AFC Leopardess is playing ${side.toUpperCase()} (Team ID: ${afcTeam.id})\n`)

  const dbPlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: afcTeam.id } }, limit: 200 })).docs
  const squadIds = []

  const processPlayer = async (p, index) => {
    const { player, reason } = findPlayer(p.name, p.shirt, dbPlayers)
    let finalPlayer = player

    if (finalPlayer) {
      console.log(`   ✅ "${p.name}" (#${p.shirt}) -> DB "${finalPlayer.name}" [${reason}]`)
    } else {
      const isFirstTwo = index === 0 || index === 1
      
      if (reason !== 'none') {
        console.log(`   ⚠️ Reject match (${reason}). Creating new: "${p.name}" (#${p.shirt})`)
      } else if (isFirstTwo) {
        console.log(`   ⚠️ Creating FIRST TWO player "${p.name}" (#${p.shirt}) ONLY for lineup.`)
      } else {
        console.log(`   ➕ Creating: "${p.name}" (#${p.shirt})`)
      }

      if (APPLY) {
        finalPlayer = await payload.create({
          collection: 'squad-players',
          data: { 
            name: p.name, 
            team: afcTeam.id, 
            position: index === 0 ? 'GK' : null, 
            nationality: 'Kenyan', 
            gender: 'female', 
            shirtNumber: p.shirt 
          },
          overrideAccess: true
        })
        dbPlayers.push(finalPlayer)
      } else {
        finalPlayer = { id: -1, name: p.name }
      }
    }
    squadIds.push(finalPlayer.id)
  }

  console.log(`--- Processing Starting XI ---`)
  for (let i = 0; i < STARTING_XI.length; i++) {
    await processPlayer(STARTING_XI[i], i)
  }

  console.log(`\n--- Processing Subs ---`)
  for (let i = 0; i < SUBS.length; i++) {
    await processPlayer(SUBS[i], i + STARTING_XI.length)
  }

  console.log(`\n--- Building Lineup ---`)
  const existingLineup = await payload.find({
    collection: 'lineups',
    where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
    limit: 1
  })

  const gkId = squadIds[0]
  const starterIds = squadIds.slice(1, 11)
  const subIds = squadIds.slice(11)

  const lineupData = {
    match: match.id,
    side: side,
    goalkeeper: gkId,
    starting: starterIds.map(id => ({ player: id })),
    substitutes: subIds.map(id => ({ player: id })),
    complete: true
  }

  if (APPLY) {
    if (existingLineup.docs.length > 0) {
      await payload.update({
        collection: 'lineups',
        id: existingLineup.docs[0].id,
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true }
      })
      console.log(`✅ Updated existing lineup (ID: ${existingLineup.docs[0].id})`)
    } else {
      const newL = await payload.create({
        collection: 'lineups',
        data: lineupData,
        overrideAccess: true,
        context: { skipLineupCopy: true }
      })
      console.log(`✅ Created new lineup (ID: ${newL.id})`)
    }
  } else {
    console.log(`[DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup with ${starterIds.length} starters and ${subIds.length} subs.`)
  }

  console.log(`\n=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })