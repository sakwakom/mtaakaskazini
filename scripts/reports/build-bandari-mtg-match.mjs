import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const BANDARI_STARTING = [
  'Belinda', 'Zipporah', 'Idah', 'Akoko', 'Chemutai', 'Bokole', 
  'Happy', 'Almasi', 'Agnes', 'Noel', 'Amina'
]
const BANDARI_SUBS = [
  'Catherine', 'Stella', 'Faria', 'Mariga', 'Faith', 'Kamara', 
  'Sharon', 'Kinango', 'Masika'
]

const MTG_STARTING = [
  { name: 'Shallet Baya', shirt: 1 },
  { name: 'Roselyne Mbeyu', shirt: 15 },
  { name: 'Christine Kaingu', shirt: 3 },
  { name: 'Caroline Okumu', shirt: 18 },
  { name: 'Racheal Sidi', shirt: 11 },
  { name: 'Ashley Okoth', shirt: 5 },
  { name: 'Sophia Jabiri', shirt: 16 },
  { name: 'Joan Onyuna', shirt: 17 },
  { name: 'Josephine Jumwa', shirt: 7 },
  { name: 'Regina Nzai', shirt: 9 },
  { name: 'Hilder Mwalolo', shirt: 8 }
]
const MTG_SUBS = [
  { name: 'Susan Mariam', shirt: null },
  { name: 'Alvin Khalenya', shirt: null },
  { name: 'Thabitha Isoyi', shirt: null },
  { name: 'Phyllis Avugana', shirt: null },
  { name: 'Jackline Kalume', shirt: null },
  { name: 'Dama Ngari', shirt: null },
  { name: 'Neema Idza', shirt: null },
  { name: 'Nancy', shirt: null }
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
  // 1. SHIRT NUMBER (Primary)
  if (shirt) {
    const byShirt = dbPlayers.find(p => p.shirtNumber === shirt)
    if (byShirt) return { player: byShirt, reason: `shirt #${shirt}` }
  }

  // 2. NAME (Secondary)
  const target = cleanName(name)
  let match = dbPlayers.find(p => cleanName(p.name) === target)
  if (match) return { player: match, reason: 'exact name' }

  match = dbPlayers.find(p => cleanName(p.name).includes(target))
  if (match) return { player: match, reason: 'name contains' }

  const targetWords = target.split(' ')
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
  if (bestMatch) return { player: bestMatch, reason: 'fuzzy name' }

  return { player: null, reason: 'none' }
}

async function main() {
  console.log(APPLY ? '=== BUILDING BANDARI QUEENS vs MTG MATCH ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const getAllTeams = async (name) => {
    const res = await payload.find({ collection: 'teams', where: { name: { like: name } }, limit: 10, depth: 0 })
    return res.docs
  }

  const bandariMatches = await getAllTeams('Bandari')
  const mtgMatches = await getAllTeams('MTG')

  const homeTeam = bandariMatches.find(t => cleanName(t.name) === 'bandari queens')
  const awayTeam = mtgMatches.find(t => cleanName(t.name) === 'mtg united')

  if (!homeTeam || !awayTeam) { console.error('❌ Team not found.'); process.exit(1) }
  console.log(`Using: ${homeTeam.name} (Home) vs ${awayTeam.name} (Away)\n`)

  const matches = await payload.find({
    collection: 'matches',
    where: {
      or: [
        { and: [{ homeTeam: { equals: homeTeam.id } }, { awayTeam: { equals: awayTeam.id } }] },
        { and: [{ homeTeam: { equals: awayTeam.id } }, { awayTeam: { equals: homeTeam.id } }] }
      ]
    },
    sort: '-kickoff',
    depth: 0,
    limit: 1
  })

  const match = matches.docs[0]
  if (!match) { console.error(`❌ Match not found.`); process.exit(1) }

  const isHome = String(match.homeTeam) === String(homeTeam.id)
  const homeSide = isHome ? 'home' : 'away'

  const dbHomePlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: homeTeam.id } }, limit: 200 })).docs
  const dbAwayPlayers = (await payload.find({ collection: 'squad-players', where: { team: { equals: awayTeam.id } }, limit: 200 })).docs

  const processSide = async (team, side, startingArr, subsArr, dbPlayers) => {
    console.log(`--- Processing ${side.toUpperCase()}: ${team.name} ---`)
    
    const squadIds = []
    const newlyCreated = []

    const processPlayer = async (p, index, isStarter) => {
      const name = typeof p === 'string' ? p : p.name
      const shirt = typeof p === 'object' ? p.shirt : null
      
      const { player, reason } = findPlayer(name, shirt, dbPlayers)
      let finalPlayer = player

      if (finalPlayer) {
        console.log(`   ✅ "${name}" ${shirt ? `(#${shirt})` : ''} -> DB "${finalPlayer.name}" [${reason}]`)
      } else {
        console.log(`   ➕ Creating: "${name}" ${shirt ? `#${shirt}` : ''}`)
        if (APPLY) {
          finalPlayer = await payload.create({
            collection: 'squad-players',
            data: { 
              name, 
              team: team.id, 
              position: isStarter && index === 0 ? 'GK' : null, 
              nationality: 'Kenyan', 
              gender: 'female', 
              ...(shirt ? { shirtNumber: shirt } : {}) 
            },
            overrideAccess: true
          })
          dbPlayers.push(finalPlayer)
        } else {
          finalPlayer = { id: -1, name }
        }
        newlyCreated.push(name)
      }
      squadIds.push(finalPlayer.id)
    }

    console.log(`  Starters:`)
    for (let i = 0; i < startingArr.length; i++) await processPlayer(startingArr[i], i, true)
    console.log(`  Subs:`)
    for (let i = 0; i < subsArr.length; i++) await processPlayer(subsArr[i], i, false)

    console.log(`\n   Building Lineup...`)
    const existingLineup = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: side } }] },
      limit: 1
    })

    const gkId = squadIds[0]
    const starterIds = squadIds.slice(1, 11)
    const subIds = squadIds.slice(11)

    if (starterIds.filter(id => id !== -1).length < 10) {
      console.log(`   ⚠️ Lineup incomplete (${starterIds.filter(id => id !== -1).length} starters). Skipping.`)
      return
    }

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
        console.log(`   ✅ Updated lineup (ID: ${existingLineup.docs[0].id})`)
      } else {
        const newL = await payload.create({
          collection: 'lineups',
          data: lineupData,
          overrideAccess: true,
          context: { skipLineupCopy: true }
        })
        console.log(`   ✅ Created lineup (ID: ${newL.id})`)
      }
    } else {
      console.log(`   [DRY] Would ${existingLineup.docs.length > 0 ? 'update' : 'create'} lineup`)
    }
    if (newlyCreated.length > 0) console.log(`   ⚠️ New players: ${newlyCreated.join(', ')}`)
    console.log('')
  }

  await processSide(homeTeam, homeSide, BANDARI_STARTING, BANDARI_SUBS, dbHomePlayers)
  await processSide(awayTeam, homeSide === 'home' ? 'away' : 'home', MTG_STARTING, MTG_SUBS, dbAwayPlayers)

  console.log(`=== SUMMARY ===`)
  console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })