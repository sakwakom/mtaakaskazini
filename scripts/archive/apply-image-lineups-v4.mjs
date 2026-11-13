import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

// Using EXACT database names from the user's KPL list
const MATCHES_TO_UPDATE = [
  // --- PREVIOUS MATCHES ---
  {
    teamA: 'APS Bomet', teamB: "Murang'a Seal",
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','26','12','35','32','24','38','13','20','21','17'], subs: ['Felix','Oyo','Wilunda','Wasai','Kibet','Ayub','Mbaya','Kirui','Curtis','Kubasu','Naibei'] }
    ]
  },
  {
    teamA: 'KCB FC', teamB: 'APS Bomet',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','35','32','12','26','24','13','25','20','18','17'], subs: ['Adoyo','Oyo','Wilunda','Wasai','Kibet','Kipkurui','Ayub','Omollo','Naibei','Rodgers','Masibo','Abuta'] }
    ]
  },
  {
    teamA: 'APS Bomet', teamB: 'Nairobi United',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','35','32','12','26','24','13','38','20','21','17'], subs: ['Adoyo','Oyo','Wilunda','Wasai','Kibet','Kirui','Ayub','Kubasu','Curtis','Naibei','Denzel','Mboya'] }
    ]
  },
  {
    teamA: 'APS Bomet', teamB: 'Gor Mahia',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','26','35','32','12','24','25','5','21','7','17'], subs: ['Felix','Chris','Masibo','Abuta','Omollo','Mwangi','Festus','Curtis','Owen','Sydney','David','Jimmy'] }
    ]
  },
  {
    teamA: "Murang'a Seal", teamB: 'APS Bomet',
    lineups: [
      { team: 'APS Bomet', gk: '31', starters: ['31','22','26','35','32','25','16','5','29','7','17'], subs: ['casco','chris','joseph','mwangemi','Francis','Denzel','Rodgers','Owen','sydney'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'Nairobi United',
    lineups: [
      { team: 'Gor Mahia', gk: 'Byrne Omondi', starters: ['Byrne Omondi','Daniel Sakari','Bryton Onyona','Frank Odhiambo','Silvester Owino','Ebenezer Ocran','Alpha Onyango','Jackson Dwang','Sharif Musa','Denis Omedi','David Okoth'], subs: ['Kevin','Bandi','Ochuoga','Stanley','Lawrence','George','Essombe','Assifuah','Paul','Lesley','Machaka'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'KCB FC',
    lineups: [
      { team: 'Gor Mahia', gk: '35', starters: ['35','20','37','5','6','8','39','19','25','16','29'], subs: ['Michael','Bandi','Dwang','Musa','Juma','Omedi','Stanley','Amonno','Hansel','Sylvester','Assifuah'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'Bandari FC',
    lineups: [
      { team: 'Gor Mahia', gk: '27', starters: ['27','20','36','18','5','6','8','39','7','16','29'], subs: ['Kevin','Ochuoga','Bandi','Dwang','Essombe','Juma','Omedi','Stanley','Lesley','Assifuah'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'KCB FC',
    lineups: [
      { team: 'Gor Mahia', gk: '27', starters: ['27','37','36','18','5','6','8','10','7','38','40'], subs: ['Kevin','Sakari','Bandi','P. Okoth','Essombe','Juma','Amonno','D. Okoth','Machaka','Lesley','Assifuah'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'Bandari FC',
    lineups: [
      { team: 'Gor Mahia', gk: '35', starters: ['35','37','36','18','5','6','8','10','7','21','40'], subs: ['Katasi','Sakari','Bandi','P. Okoth','Stanley','Hansel','Amonno','D. Okoth','Machaka','Lesley','Assifuah'] }
    ]
  },
  {
    teamA: 'Gor Mahia', teamB: 'Nairobi United',
    lineups: [
      { team: 'Gor Mahia', gk: '16', starters: ['16','12','6','2','25','18','13','15','10','20','7'], subs: ['Faruk','Okumu','Avire','Bajaber','Kepha','Musa','Shaban','Lennox','Karamor','Magare','Kizza'] }
    ]
  },
  {
    teamA: 'Nairobi United', teamB: 'Bandari FC',
    lineups: [
      { team: 'Nairobi United', gk: '16', starters: ['16','12','6','2','25','21','13','15','10','22','7'], subs: ['Faruk','Okumu','Avire','Bajaber','D. Omala','Musa','Waibi','Lennox','B. Omala','Ouma','Syphas','Kizza'] }
    ]
  },
  {
    teamA: 'Nairobi United', teamB: 'KCB FC',
    lineups: [
      { team: 'Nairobi United', gk: '39', starters: ['39','12','6','4','2','13','21','15','10','22','7'], subs: ['Jairo','Okumu','Musa','Avire','Omala','Jagason','Lennox','Geoffrey','Waibi'] }
    ]
  },
  {
    teamA: 'AFC Leopards', teamB: 'Kakamega Homeboyz',
    lineups: [
      { team: 'AFC Leopards', gk: '23', starters: ['23','15','3','25','2','6','12','30','10','7','44'], subs: ['31','66','5','4','88','18','50','77','14','16'] }
    ]
  },
  {
    teamA: 'KCB FC', teamB: "Murang'a Seal",
    lineups: [
      { team: 'KCB FC', gk: '39', starters: ['39','2','21','23','5','32','30','12','9','18','10'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Mepfrey Wandera','Geoffrey Ojunga','Fortune Omoto','Evans Malo','Omar Chichir','Samuel Feargod'] }
    ]
  },
  {
    teamA: 'KCB FC', teamB: "Murang'a Seal",
    lineups: [
      { team: 'KCB FC', gk: '39', starters: ['39','25','21','23','5','28','30','12','9','20','10'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Mepfrey Wandera','Geoffrey Ojunga','Fortune Omoto','Brian Ouru','Omar Chichir','Samuel Feargod'] }
    ]
  },
  {
    teamA: 'KCB FC', teamB: 'Posta Rangers FC',
    lineups: [
      { team: 'KCB FC', gk: '39', starters: ['39','13','21','23','5','28','30','12','31','14','17'], subs: ['Arnold Monzobo','Victor Okello','Isma Kawawulo','Joseph Omitti','Geoffrey Ojunga','Fortune Omoto','Evans Malo','Franch Nowumana','Assis Mambote'] }
    ]
  },
  
  // --- SHABANA MATCHES (6 Lineups) ---
  {
    teamA: 'Shabana FC', teamB: 'Nairobi United',
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel Ndizila', starters: ['Brian Bett','Omudi Kevin','Mazembe James','Onyango George','Biron Otieno','Sanday Herbert','Michira Brian','Maina Sigmund','Ogutu Brian','Hafiz Alhassan'], subs: ['Obasanjo David','Samuel','Daniel','Omwando jnr','Derrick','Oketch','Oalo','Louise'] }
    ]
  },
  {
    teamA: 'Shabana FC', teamB: 'Posta Rangers FC',
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel Ndizila', starters: ['Bett Brian','Mazembe James','Sanday Herbert','Onyango George','Otieno Biron','Ogutu Brian','Omundi Kevin','Hafiz Alhassan','Maina Sigmund','Michira Brian'], subs: ['Japheth','Samuel','Daniel','Omwando','Derrick','Oketch','Oalo','Louise'] }
    ]
  },
  {
    teamA: 'Shabana FC', teamB: 'Bandari FC',
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel Ndizila', starters: ['Brian Bett','Mazembe James','Onyango George','Sanday Herbert','Otieno Byron','Brian Michira','Omundi Kevin','Hafiz Alhassan','Maina Sigmund','Ogutu Brian'], subs: ['Obasanjo David','Samuel','Daniel','Omwando','Derrick','Oketch','Oalo','Louise'] }
    ]
  },
  {
    teamA: 'Shabana FC', teamB: 'KCB FC',
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel Ndizila', starters: ['Brian Bett','Mazembe James','Onyango George','Sanday Herbert','Otieno Byron','Ogutu Brian','Omundi Kevin','Otanga Derrick','Maina Sigmund','Michira Brian'], subs: ['Obasanjo David','Samuel','Daniel','Omwando','Derrick','Oketch','Oalo','Louise'] }
    ]
  },
  {
    teamA: 'Shabana FC', teamB: 'Gor Mahia',
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel Ndizila', starters: ['Brian Bett','Mazembe James','Herbert Sanday','Onyango George','Otieno Byron','Ogutu Brian','Omundi Kevin','Otanga Derrick','Maina Sigmund','Michira Brian'], subs: ['Obasanjo David','Samuel','Daniel','Omwando','Derrick','Oketch','Oalo','Louise'] }
    ]
  },
  {
    teamA: 'Shabana FC', teamB: "Murang'a Seal",
    lineups: [
      { team: 'Shabana FC', gk: 'Pavel', starters: ['Bett','Mazembe','George','Sunday','Biron','Ogutu','Omundi','Otanga','Sigmund','Michira'], subs: ['Obasanjo','Samuel','Daniel','Omwando','Derrick','Oketch','Oalo','Louise'] }
    ]
  }
]

async function main() {
  console.log('=== UPDATING LINEUPS ===\n')
  
  const usedMatchIds = new Set()
  
  const allFinished = await payload.find({
    collection: 'matches',
    where: { status: { equals: 'finished' } },
    limit: 2000,
    depth: 1
  })

  for (const item of MATCHES_TO_UPDATE) {
    console.log(`Processing: ${item.teamA} vs ${item.teamB}`)

    // Exact substring matching using the official DB names
    const match = allFinished.docs.find(m => {
      if (usedMatchIds.has(m.id)) return false
      const h = String(m.home || '').toLowerCase()
      const a = String(m.away || '').toLowerCase()
      const tA = item.teamA.toLowerCase()
      const tB = item.teamB.toLowerCase()
      return (h.includes(tA) && a.includes(tB)) || (h.includes(tB) && a.includes(tA))
    })

    if (!match) {
      console.log(`   ❌ ERROR: No unused finished match found for ${item.teamA} vs ${item.teamB}.`)
      continue
    }
    
    usedMatchIds.add(match.id)
    console.log(`   Found Match ID: ${match.id} (${match.kickoff.split('T')[0]}) [${match.home} vs ${match.away}]`)

    for (const teamLineup of item.lineups) {
      const isHome = String(match.home).toLowerCase().includes(teamLineup.team.toLowerCase())
      const side = isHome ? 'home' : 'away'
      
      const teamObj = isHome ? match.homeTeam : match.awayTeam
      const teamId = typeof teamObj === 'object' ? teamObj.id : teamObj
      const teamName = isHome ? match.home : match.away

      console.log(`   Building lineup for: ${teamName} (${side})`)

      let squad = (await payload.find({
        collection: 'squad-players',
        where: { team: { equals: teamId } },
        limit: 200
      })).docs

      const findPlayer = (key) => {
        if (/^\d+$/.test(key)) {
          const byNum = squad.find(p => String(p.shirtNumber) === key)
          if (byNum) return byNum
        }
        const n = normName(key)
        return squad.find(p => normName(p.name).includes(n)) || null
      }

      // Auto-create logic is strictly for Shabana FC
      const createPlayerIfMissing = async (key) => {
        if (!teamLineup.team.includes('Shabana')) return null
        // Use the exact name provided in the image (e.g. "Pavel Ndizila")
        const realName = typeof key === 'string' && !/^\d+$/.test(key) ? key : `Player ${key}`
        console.log(`      + Auto-creating Shabana player: ${realName}`)
        const newP = await payload.create({
          collection: 'squad-players',
          data: { name: realName, team: teamId }
        })
        squad.push(newP)
        return newP
      }

      const missing = []
      const usedPlayerIds = new Set()
      
      let gkPlayer = findPlayer(teamLineup.gk)
      if (!gkPlayer && teamLineup.team.includes('Shabana')) {
        gkPlayer = await createPlayerIfMissing(teamLineup.gk)
      }
      if (!gkPlayer) missing.push(`GK ${teamLineup.gk}`)
      else usedPlayerIds.add(gkPlayer.id)

      const startingIds = []
      for (const s of teamLineup.starters) {
        if (s === teamLineup.gk) continue
        let p = findPlayer(s)
        if (!p && teamLineup.team.includes('Shabana')) {
          p = await createPlayerIfMissing(s)
        }
        
        if (p) {
          if (!usedPlayerIds.has(p.id)) {
            startingIds.push({ player: p.id })
            usedPlayerIds.add(p.id)
          }
        } else {
          missing.push(s)
        }
      }

      const subIds = []
      for (const s of teamLineup.subs) {
        let p = findPlayer(s)
        if (!p && teamLineup.team.includes('Shabana')) {
          p = await createPlayerIfMissing(s)
        }
        
        if (p) {
          if (!usedPlayerIds.has(p.id)) {
            subIds.push({ player: p.id })
            usedPlayerIds.add(p.id)
          }
        } else {
          missing.push(s)
        }
      }

      if (missing.length > 0) {
        console.log(`      ⚠ MISSING FROM SQUAD (skipped): ${missing.join(', ')}`)
      }

      const existing = await payload.find({
        collection: 'lineups',
        where: {
          and: [{ match: { equals: match.id } }, { side: { equals: side } }]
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