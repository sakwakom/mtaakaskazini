import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

// Helper to strip accents, punctuation, and lowercase for name matching
const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const MATCHES_TO_UPDATE = [
  {
    home: 'APS Bomet', away: "Murang'a Seal",
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','26','12','35','32','24','38','13','20','21','17'], subs: ['Felix','Oyo','Wilunda','Wasai','Kibet','Ayub','Mbaya','Kirui','Curtis','Kubasu','Naibei'] }
    ]
  },
  {
    home: 'KCB', away: 'APS Bomet',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','35','32','12','26','24','13','25','20','18','17'], subs: ['Adoyo','Oyo','Wilunda','Wasai','Kibet','Kipkurui','Ayub','Omollo','Naibei','Rodgers','Masibo','Abuta'] }
    ]
  },
  {
    home: 'APS Bomet', away: 'Nairobi City Stars',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','35','32','12','26','24','13','38','20','21','17'], subs: ['Adoyo','Oyo','Wilunda','Wasai','Kibet','Kirui','Ayub','Kubasu','Curtis','Naibei','Denzel','Mboya'] }
    ]
  },
  {
    home: 'APS Bomet', away: 'Gor Mahia',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','26','35','32','12','24','25','5','21','7','17'], subs: ['Felix','Chris','Masibo','Abuta','Omollo','Mwangi','Festus','Curtis','Owen','Sydney','David','Jimmy'] }
    ]
  },
  {
    home: "Murang'a Seal", away: 'APS Bomet',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','22','26','35','32','25','16','5','29','7','17'], subs: ['casco','chris','joseph','mwangemi','Francis','Denzel','Rodgers','Owen','sydney'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'Nairobi City Stars',
    lineups: [
      { team: 'Gor Mahia', gk: 'Byrne Omondi', starters: ['Byrne Omondi','Daniel Sakari','Bryton Onyona','Frank Odhiambo','Silvester Owino','Ebenezer Ocran','Alpha Onyango','Jackson Dwang','Sharif Musa','Denis Omedi','David Okoth'], subs: ['Kevin','Bandi','Ochuoga','Stanley','Lawrence','George','Essombe','Assifuah','Paul','Lesley','Machaka'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'KCB',
    lineups: [
      { team: 'Gor Mahia', gk: '35', starters: ['35','20','37','5','6','8','39','19','25','16','29'], subs: ['Michael','Bandi','Dwang','Musa','Juma','Omedi','Stanley','Amonno','Hansel','Sylvester','Assifuah'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'Bandari',
    lineups: [
      { team: 'Gor Mahia', gk: '27', starters: ['27','20','36','18','5','6','8','39','7','16','29'], subs: ['Kevin','Ochuoga','Bandi','Dwang','Essombe','Juma','Omedi','Stanley','Lesley','Assifuah'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'KCB',
    lineups: [
      { team: 'Gor Mahia', gk: '27', starters: ['27','37','36','18','5','6','8','10','7','38','40'], subs: ['Kevin','Sakari','Bandi','P. Okoth','Essombe','Juma','Amonno','D. Okoth','Machaka','Lesley','Assifuah'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'Bandari',
    lineups: [
      { team: 'Gor Mahia', gk: '35', starters: ['35','37','36','18','5','6','8','10','7','21','40'], subs: ['Katasi','Sakari','Bandi','P. Okoth','Stanley','Hansel','Amonno','D. Okoth','Machaka','Lesley','Assifuah'] }
    ]
  },
  {
    home: 'Gor Mahia', away: 'Nairobi City Stars',
    lineups: [
      { team: 'Gor Mahia', gk: '16', starters: ['16','12','6','2','25','18','13','15','10','20','7'], subs: ['Faruk','Okumu','Avire','Bajaber','Kepha','Musa','Shaban','Lennox','Karamor','Magare','Kizza'] }
    ]
  },
  {
    home: 'Nairobi United', away: 'Bandari',
    lineups: [
      { team: 'Nairobi United', gk: '16', starters: ['16','12','6','2','25','21','13','15','10','22','7'], subs: ['Faruk','Okumu','Avire','Bajaber','D. Omala','Musa','Waibi','Lennox','B. Omala','Ouma','Syphas','Kizza'] }
    ]
  },
  {
    home: 'Nairobi United', away: 'Shabana',
    lineups: [
      { team: 'Nairobi United', gk: '39', starters: ['39','12','6','4','2','18','21','15','10','22','7'], subs: ['Jairo','Okumu','Sematimba','Avire','D. Omala','Jagason','Awiko','Lennox','Geoffrey','B. Omala','Kithome'] }
    ]
  },
  {
    home: 'Nairobi United', away: 'KCB',
    lineups: [
      { team: 'Nairobi United', gk: '39', starters: ['39','12','6','4','2','13','21','15','10','22','7'], subs: ['Jairo','Okumu','Musa','Avire','Omala','Jagason','Lennox','Geoffrey','Waibi'] }
    ]
  },
  {
    home: 'AFC Leopards', away: 'Kakamega Homeboyz',
    lineups: [
      { team: 'AFC Leopards', gk: '23', starters: ['23','15','3','25','2','6','12','30','10','7','44'], subs: ['31','66','5','4','88','18','50','77','14','16'] }
    ]
  },
  {
    home: 'KCB', away: "Murang'a Seal",
    lineups: [
      { team: 'KCB', gk: '39', starters: ['39','2','21','23','5','32','30','12','9','18','10'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Mepfrey Wandera','Geoffrey Ojunga','Fortune Omoto','Evans Malo','Omar Chichir','Samuel Feargod'] }
    ]
  },
  {
    home: 'KCB', away: "Murang'a Seal",
    lineups: [
      { team: 'KCB', gk: '39', starters: ['39','25','21','23','5','28','30','12','9','20','10'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Mepfrey Wandera','Geoffrey Ojunga','Fortune Omoto','Brian Ouru','Omar Chichir','Samuel Feargod'] }
    ]
  },
  {
    home: 'KCB', away: 'Posta Rangers',
    lineups: [
      { team: 'KCB', gk: '39', starters: ['39','13','21','23','5','28','30','12','31','14','17'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Joseph Omitti','Geoffrey Ojunga','Fortune Omoto','Evans Malo','Franch Nowumana','Assis Mambote'] }
    ]
  }
]

async function main() {
  console.log('=== UPDATING LINEUPS FROM IMAGES ===\n')
  
  // Keep track of matches already used to handle duplicate team pairings (e.g., Gor vs KCB twice)
  const usedMatchIds = new Set()

  for (const item of MATCHES_TO_UPDATE) {
    console.log(`Processing: ${item.home} vs ${item.away}`)

    // Find the match (most recent finished match, not already used)
    const matchesRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { home: { equals: item.home } },
          { away: { equals: item.away } },
          { status: { equals: 'finished' } }
        ]
      },
      sort: '-kickoff',
      limit: 10,
      depth: 1
    })

    const match = matchesRes.docs.find(m => !usedMatchIds.has(m.id))
    if (!match) {
      console.log(`   ❌ ERROR: No unused finished match found for ${item.home} vs ${item.away}. Skipping.\n`)
      continue
    }
    usedMatchIds.add(match.id)

    console.log(`   Found Match ID: ${match.id} (${match.kickoff.split('T')[0]})`)

    for (const teamLineup of item.lineups) {
      const isHome = teamLineup.team === item.home
      const side = isHome ? 'home' : 'away'
      
      const teamObj = isHome ? match.homeTeam : match.awayTeam
      const teamId = typeof teamObj === 'object' ? teamObj.id : teamObj
      const teamName = isHome ? match.home : match.away

      console.log(`   Building lineup for: ${teamName} (${side})`)

      // Fetch squad for this team
      const squadRes = await payload.find({
        collection: 'squad-players',
        where: { team: { equals: teamId } },
        limit: 200,
        depth: 0
      })
      const squad = squadRes.docs

      const findPlayer = (key) => {
        const isNumber = /^\d+$/.test(key)
        if (isNumber) {
          const byNum = squad.find(p => String(p.shirtNumber) === key)
          if (byNum) return byNum
        }
        const byName = squad.find(p => normName(p.name).includes(normName(key)))
        if (byName) return byName
        return null
      }

      const missing = []
      
      const gkPlayer = findPlayer(teamLineup.gk)
      if (!gkPlayer) missing.push(teamLineup.gk)

      const startingIds = []
      for (const s of teamLineup.starters) {
        if (s === teamLineup.gk) continue // Don't duplicate GK in outfield
        const p = findPlayer(s)
        if (p) startingIds.push({ player: p.id })
        else missing.push(s)
      }

      const subIds = []
      for (const s of teamLineup.subs) {
        const p = findPlayer(s)
        if (p) subIds.push({ player: p.id })
        else missing.push(s)
      }

      if (missing.length > 0) {
        console.log(`      ⚠ MISSING FROM SQUAD: ${missing.join(', ')}`)
      }

      // Check if lineup already exists
      const existing = await payload.find({
        collection: 'lineups',
        where: {
          and: [
            { match: { equals: match.id } },
            { side: { equals: side } }
          ]
        },
        limit: 1
      })

      const data = {
        match: match.id,
        side: side,
        goalkeeper: gkPlayer ? gkPlayer.id : null,
        starting: startingIds,
        substitutes: subIds,
        complete: true,
        format: 'football-11'
      }

      try {
        if (existing.docs.length > 0) {
          await payload.update({
            collection: 'lineups',
            id: existing.docs[0].id,
            data,
            context: { skipHooks: true }
          })
          console.log(`      ✅ UPDATED existing lineup.`)
        } else {
          await payload.create({
            collection: 'lineups',
            data,
            context: { skipHooks: true }
          })
          console.log(`      ✅ CREATED new lineup.`)
        }
      } catch (err) {
        console.log(`      ❌ FAILED TO SAVE: ${err.message}`)
      }
    }
    console.log()
  }

  console.log('=== DONE ===')
}
main().catch(e => { console.error(e); process.exit(1) })