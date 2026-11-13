import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const STADIUM_ALIASES = {
  'kpa sports club': 'mbaraki'
}

const TEAM_ALIASES = {
  'soccer assasins': 'madira soccer assassins',
  'soccer assassins': 'madira soccer assassins',
}

const FIXTURES = [
  // SATURDAY 14TH NOV 2026
  { home: 'Marine Queens', away: 'Gor Mahia Queens', date: '2026-11-14', time: '13:00:00', venue: 'NYS Grounds', county: 'Mombasa', group: 'Zone A' },
  { home: 'Sunderland Samba FC', away: 'TUK Ravens FC', date: '2026-11-14', time: '13:00:00', venue: 'NCC Grounds', county: 'Kajiado', group: 'Zone B' },
  { home: 'FC 105 Starlets', away: 'Gitothua FC', date: '2026-11-14', time: '14:00:00', venue: 'Kiandega Grounds', county: 'Nakuru', group: 'Zone B' },
  { home: 'Gene Queens FC', away: 'Soccer Assasins FC', date: '2026-11-14', time: '14:00:00', venue: 'Uasin Pri Sch', county: 'Uasin Gishu', group: 'Zone B' },
  { home: 'Bunyore Starlets FC', away: 'Royal Starlets FC', date: '2026-11-14', time: '14:00:00', venue: 'Mumboha Grounds', county: 'Vihiga', group: 'Zone B' },
  { home: 'Iron Ladies SC', away: 'RVNP Queens FC', date: '2026-11-14', time: '13:00:00', venue: 'Matete Stadium', county: 'Kakamega', group: 'Zone B' },

  // SUNDAY 15TH NOV 2026
  { home: 'Murang\'a Seal Lionesses FC', away: 'Diani Queens FC', date: '2026-11-15', time: '11:00:00', venue: 'Sportpesa Arena', county: 'Murang\'a', group: 'Zone A' },
  { home: 'Bandari Queens FC', away: 'MTG United FC', date: '2026-11-15', time: '12:00:00', venue: 'KPA Sports Club', county: 'Mombasa', group: 'Zone A' }, 
  { home: 'AFC Leopardess FC', away: 'Hildana Queens FC', date: '2026-11-15', time: '14:00:00', venue: 'GSU Headquarters Grounds', county: 'Nairobi', group: 'Zone A' }, 
  { home: 'Lowland Starlets FC', away: 'Kisumu Allstarlets FC', date: '2026-11-15', time: '13:00:00', venue: 'Rigoma Market Grounds', county: 'Kisii', group: 'Zone B' },
  { home: 'Solasa Stima FC', away: 'Bealine Queens FC', date: '2026-11-15', time: '14:00:00', venue: 'Wareng High Sch', county: 'Uasin Gishu', group: 'Zone B' }
]

const normStr = (s) => String(s || '')
  .toLowerCase()
  .replace(/[^a-z0-9 ]/g, ' ')
  .replace(/\b(fc|sc|afc|grounds|stadium|stadiums|sports|centre|center|club|sch|school)\b/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

async function main() {
  console.log(APPLY ? '=== APPLYING WNSL ROUND 6 FIXTURES ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const compsRes = await payload.find({ collection: 'competitions', limit: 100, depth: 0 })
  const compA = compsRes.docs.find(c => c.name.includes('Zone A') && c.name.includes('Women'))
  const compB = compsRes.docs.find(c => c.name.includes('Zone B') && c.name.includes('Women'))
  
  if (!compA || !compB) {
    console.error('❌ Could not find Zone A or Zone B competitions.')
    process.exit(1)
  }
  console.log(`Found Competitions:\n  A: ${compA.name}\n  B: ${compB.name}\n`)

  const sportId = typeof compA.sport === 'object' ? compA.sport.id : compA.sport

  const teamsRes = await payload.find({ collection: 'teams', limit: 5000, depth: 0 })
  const teams = teamsRes.docs

  const stadiumsRes = await payload.find({ collection: 'stadiums', limit: 5000, depth: 0 })
  const stadiums = stadiumsRes.docs

  let createdMatches = 0, updatedMatches = 0, skippedMatches = 0, createdStadiums = 0, createdTeams = 0

  for (const f of FIXTURES) {
    console.log(`\nProcessing: ${f.home} vs ${f.away} (${f.date} - ${f.group})`)

    const comp = f.group === 'Zone A' ? compA : compB

    const getTeam = async (name) => {
      let searchName = name;
      const norm = normStr(name);
      if (TEAM_ALIASES[norm]) {
        searchName = TEAM_ALIASES[norm];
        console.log(`   ℹ️  Equating "${name}" to "${searchName}"`)
      }
      
      const target = normStr(searchName);
      
      // Strict matching only
      let t = teams.find(x => {
        if (x.gender === 'men') return false; // NEVER match a men's team
        const tn = normStr(x.name);
        return tn === target || tn.includes(target) || target.includes(tn);
      })
      
      if (t) {
        console.log(`   📍 Using Team: ${t.name}`)
        return t
      }
      
      console.log(`   + Team missing: ${name}. Creating...`)
      if (APPLY) {
        try {
          const newT = await payload.create({
            collection: 'teams',
            data: { name, sport: sportId, gender: 'women' },
            overrideAccess: true
          })
          teams.push(newT)
          console.log(`      ✅ Created team ${name}`)
          createdTeams++
          return newT
        } catch (e) {
          console.log(`      ❌ Failed to create team: ${e.message}`)
          return null
        }
      } else {
        console.log(`      [DRY] would create team ${name}`)
        return { id: -1, name }
      }
    }

    const homeTeam = await getTeam(f.home)
    const awayTeam = await getTeam(f.away)

    if (!homeTeam || !awayTeam) continue

    let searchVenue = f.venue.trim().toLowerCase()
    if (STADIUM_ALIASES[searchVenue]) {
      console.log(`   ℹ️  Equating "${f.venue}" to "${STADIUM_ALIASES[searchVenue]}"`)
      searchVenue = STADIUM_ALIASES[searchVenue]
    }

    const targetStadium = normStr(searchVenue)
    let stadium = stadiums.find(s => {
      const sn = normStr(s.name);
      if (sn === targetStadium || sn.includes(targetStadium) || targetStadium.includes(sn)) return true;
      
      const pw = targetStadium.split(' ').filter(w => w.length >= 3);
      const dw = sn.split(' ').filter(w => w.length >= 3);
      if (pw.length > 0 && pw.every(w => dw.some(dwWord => dwWord === w || dwWord.startsWith(w) || w.startsWith(dwWord)))) {
        return true;
      }
      return false;
    })
    
    if (!stadium) {
      console.log(`   + Stadium missing: ${f.venue}. Creating...`)
      if (APPLY) {
        try {
          stadium = await payload.create({
            collection: 'stadiums',
            data: {
              name: f.venue,
              location: 'Unknown',
              county: f.county,
              ownership: 'public',
              authorityType: 'county-government',
              authorityCounty: f.county,
              managingAuthority: `${f.county} County Government`,
              active: true
            },
            context: { skipHooks: true }
          })
          stadiums.push(stadium)
          console.log(`      ✅ Created stadium ${f.venue} (ID: ${stadium.id})`)
          createdStadiums++
        } catch (e) {
          console.log(`      ❌ Failed to create stadium: ${e.message}`)
          continue
        }
      } else {
        console.log(`      [DRY] would create stadium ${f.venue} in ${f.county}`)
        stadium = { id: -1, name: f.venue }
      }
    } else {
        console.log(`   📍 Using Stadium: ${stadium.name}`)
    }

    const kickoff = `${f.date}T${f.time}+03:00`
    const status = 'scheduled'
    const round = 'Round 6'

    const existingRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { competition: { equals: comp.id } },
          { homeTeam: { equals: homeTeam.id } },
          { awayTeam: { equals: awayTeam.id } }
        ]
      },
      limit: 1,
      depth: 0
    })

    const existing = existingRes.docs[0]

    if (existing) {
      const currentKickoff = existing.kickoff
      const currentStadiumId = typeof existing.stadium === 'object' ? existing.stadium?.id : existing.stadium
      const currentStatus = existing.status
      
      const timeMatches = new Date(currentKickoff).getTime() === new Date(kickoff).getTime()
      const stadiumMatches = currentStadiumId === stadium.id
      const statusMatches = currentStatus === status
      const roundMatches = existing.round === round

      if (timeMatches && stadiumMatches && statusMatches && roundMatches) {
        console.log(`   ⏭️ SKIP: Match exists and fully matches.`)
        skippedMatches++
      } else {
        console.log(`   🔄 UPDATE required:`)
        if (!stadiumMatches) console.log(`      Stadium: ${existing.stadium?.name || 'none'} -> ${stadium.name}`)
        if (!timeMatches) console.log(`      Kickoff: ${new Date(currentKickoff).toISOString()} -> ${new Date(kickoff).toISOString()}`)
        
        if (APPLY) {
          await payload.update({
            collection: 'matches',
            id: existing.id,
            data: { stadium: stadium.id, kickoff, status, round },
            context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
          })
          console.log(`      ✅ Updated.`)
          updatedMatches++
        } else {
          updatedMatches++
        }
      }
    } else {
      console.log(`   + CREATE new fixture.`)
      if (APPLY) {
        await payload.create({
          collection: 'matches',
          data: {
            competition: comp.id,
            homeTeam: homeTeam.id,
            awayTeam: awayTeam.id,
            home: homeTeam.name,
            away: awayTeam.name,
            kickoff,
            stadium: stadium.id,
            status,
            round,
            sport: sportId
          },
          context: { skipStadiumCheck: true, skipClashCheck: true, skipDraftLineups: true }
        })
        console.log(`      ✅ Created.`)
        createdMatches++
      } else {
        createdMatches++
      }
    }
  }

  console.log('\n=== SUMMARY ===')
  console.log(`Matches Created:  ${createdMatches}`)
  console.log(`Matches Updated:  ${updatedMatches}`)
  console.log(`Matches Skipped:  ${skippedMatches}`)
  console.log(`Stadiums Created: ${createdStadiums}`)
  console.log(`Teams Created:    ${createdTeams}`)
  if (!APPLY) console.log('\nRun with --apply to make these changes.')
}

main().catch(e => { console.error(e); process.exit(1) })