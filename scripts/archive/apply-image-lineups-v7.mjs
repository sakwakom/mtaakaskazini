import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const MATCH_UPDATES = [
  // --- AFC LEOPARDS ---
  { matchId: 109, team: 'AFC Leopards', side: 'home', starters: ['23. IKARA', '15. MAHIGA', '3. ALUSHULA', '25. OTIALA', '2. LWANGU', '6. OUNDO', '12. ODHIAMBO', '30. SICHENJE', '10. OTIENO T', '7. KINYANJUI', '44. KANTEH'], subs: ['31. Wekesa', '66. Nyongesa', '5. Musungu', '4. Lwanga', '88. Madada', '18. Munyendo', '50. Otieno', '77. Masaba', '14. Ceesay', '21. Ssenyonjo'] },
  { matchId: 82, team: 'AFC Leopards', side: 'away', starters: ['23. IKARA', '66. NYONGESA', '15. MAHIGA', '25. OTIALA', '12. ODHIAMBO', '6. OUNDO', '18. MUNYENDO', '30. SICHENJE', '44. KANTEH', '7. KINYANJUI', '21. SSENYONJO'], subs: ['31. Wekesa', '2. Alushula', '5. Musungu', '2. Lwangu', '4. Lwanga', '10. Otieno', '50. Otieno V', '16. Mugane', '27. Balecho', '22. Waswa'] },
  { matchId: 37, team: 'AFC Leopards', side: 'home', starters: ['23. IKARA', '66. OJOK', '17. SEMO', '25. OTIALA', '12. ODHIAMBO', '6. OUNDO', '88. MADADA', '10. OTIENO T', '44. KANTEH', '7. KINYANJUI', '21. SSENYONJO'], subs: ['31. Wekesa', '15. Mahiga', '5. Musungu', '2. Lwangu', '4. Lwanga', '18. Munyendo', '50. Otieno V', '16. Mugane', '30. Sichenje', '22. Waswa'] },
  { matchId: 26, team: 'AFC Leopards', side: 'away', starters: ['23. IKARA', '66. NYONGESA', '17. SEMO', '25. OTIALA', '12. ODHIAMBO', '6. OUNDO', '88. MADADA', '10. OTIENO T', '44. KANTEH', '7. KINYANJUI', '21. SSENYONJO'], subs: ['31. Wekesa', '15. Mahiga', '5. Musungu', '2. Lwangu', '4. Lwanga', '18. Munyendo', '50. Otieno V', '16. Mugane', '30. Sichenje', '22. Waswa'] },
  { matchId: 22, team: 'AFC Leopards', side: 'home', starters: ['23. IKARA', '66. OJOK', '17. SEMO', '25. OTIALA', '12. ODHIAMBO', '6. OUNDO', '4. LWANGA', '10. OTIENO T', '7. KINYANJUI', '30. SICHENJE', '21. SSENYONJO'], subs: ['31. Wekesa', '5. Musungu', '2. Lwangu', '44. Kante', '88. Madada', '18. Munyendo', '50. Otieno V', '27. Balecho', '16. Mugane'] },
  { matchId: 165, team: 'AFC Leopards', side: 'away', starters: ['23. IKARA', '15. MAHIGA', '3. ALUSHULA', '25. OTIALA', '2. LWANGU', '6. OUNDO', '12. ODHIAMBO', '30. SICHENJE', '10. OTIENO T', '7. KINYANJUI', '44. KANTEH'], subs: ['31. Wekesa', '66. Nyongesa', '5. Musungu', '4. Lwanga', '88. Madada', '18. Munyendo', '50. Otieno', '77. Masaba', '14. Ceesay', '21. Ssenyonjo'] },

  // --- MATHARE UNITED ---
  { matchId: 167, team: 'Mathare United', side: 'home', starters: ['16. OURU', '28. IAN', '6. MUKOK', '15. ASANGO', '7. NYAWIR', '8. MUTINDA', '2. JOSHUA', '29. M. ODUOR', '17. ASIECHE', '12. MALIACHI', '21. SIMIYU'], subs: ['1. Simon', '9. Amalemba', '24. Oruchum', '33. Omune', '4. Mutu', '27. Sifuna', '20. Kiprotich', '3. Omweri', '13. Ateek', '22. Makwata'] },
  { matchId: 108, team: 'Mathare United', side: 'away', starters: ['16. OURU', '28. IAN', '6. MUKOK', '24. ORUCHUM', '7. NYAWIR', '4. MUTU', '2. JOSHUA', '29. M. ODUOR', '17. ASIECHE', '12. MALIACHI', '21. SIMIYU'], subs: ['1. Simon', '11. Bilal', '15. Asango', '33. Omune', '5. Nyambane', '27. Sifuna', '20. Kiprotich', '3. Omweri', '13. Ateek', '22. Makwata'] },
  { matchId: 89, team: 'Mathare United', side: 'home', starters: ['16. OURU', '28. IAN', '6. MUKOK', '24. ORUCHUM', '11. BILAL', '8. MUTINDA', '2. JOSHUA', '29. M. ODUOR', '17. ASIECHE', '12. MALIACHI', '21. SIMIYU'], subs: ['1. Simon', '7. Nyawir', '15. Asango', '33. Omune', '4. Mutu', '27. Sifuna', '20. Kiprotich', '3. Omweri', '13. Ateek', '22. Makwata'] },
  { matchId: 31, team: 'Mathare United', side: 'away', starters: ['16. OURU', '28. IAN', '6. MUKOK', '24. ORUCHUM', '11. BILAL', '8. MUTINDA', '2. JOSHUA', '33. OMUNE', '17. ASIECHE', '7. NYAWIR', '21. SIMIYU'], subs: ['1. Simon', '30. Wyclifford', '15. Asango', '12. Maliachi', '4. Mutu', '27. Sifuna', '20. Kiprotich', '29. Michael', '9. Amalemba', '22. Makwata'] },
  { matchId: 23, team: 'Mathare United', side: 'away', starters: ['16. OURU', '28. IAN', '6. MUKOK', '24. ORUCHUM', '11. BILAL', '8. MUTINDA', '2. JOSHUA', '27. SIFUNA', '17. ASIECHE', '7. NYAWIR', '21. SIMIYU'], subs: ['1. Simon', '30. Wyclifford', '15. Asango', '25. Shikutwa', '5. Adams', '33. Omune', '20. Kiprotich', '3. Omweri', '9. Amalemba', '22. Makwata'] },
  { matchId: 12, team: 'Mathare United', side: 'home', starters: ['16. OURU', '28. IAN', '6. MUKOK', '24. ORUCHUM', '11. BILAL', '8. MUTINDA', '2. JOSHUA', '33. OMUNE', '17. ASIECHE', '7. NYAWIR', '21. SIMIYU'], subs: ['1. Simon', '26. Kent', '15. Asango', '4. Mutu', '5. Adams', '13. Ateek', '20. Kiprotich', '3. Omweri', '9. Amalemba', '22. Makwata'] },

  // --- 3K FC ---
  { matchId: 165, team: '3K FC', side: 'home', starters: ['45. EDWIN SIMIYU', '33. BENARD N', '13. DANIEL WABWIRE', '18. TIMOTHY ISUZA', '15. VICTOR MATETE', '21. AMIR NDUNE', '10. IAN OWITI', '3. DANSTAN B', '39. JAVAN WESTO', '20. SALLY YIPOH', '80. GLEN YANICK'], subs: ['32. SATIEL', '9. OSCAR', '20. HENRY', '16. NEDDY', '12. MEJJA', '4. KAMURA', '2. WAHINYA'] },
  { matchId: 107, team: '3K FC', side: 'away', starters: ['45. EDWIN SIMIYU', '33. BENARD N', '15. MATETE VICTOR', '13. DANIEL WABWIRE', '18. ISUZA TIMOTHY', '21. AMIR NDUNE', '10. IAN O', '3. DANSTAN B', '20. SALLY YIPOH', '80. GLEN YANICK', '39. JAVAN WESTO'], subs: ['32. SATIEL', '16. NEDDY', '12. MEJJA', '4. KAMURA', '12. MUTETHIA', '2. WAHINYA', '20. HENRY', '9. MESHACK', '37. SHABAN', '17. MWALIMU', '14. OSCAR', '22. KADONA'] },
  { matchId: 84, team: '3K FC', side: 'away', starters: ['1. KULWA EMMANUEL', '16. NEDDY MOSES', '15. MATETE VICTOR', '13. DANIEL WABWIRE', '18. ISUZA TIMOTHY', '21. AMIR NDUNE', '2. WAHINYA SAMWEL', '3. DANSTAN B', '14. OSCAR JUMA', '80. GLEN YANICK', '17. ALEX MWALIMU'], subs: ['20. HENRY', '20. SALLY', '22. KADONA', '40. KENDRICK', '4. KAMURA', '12. MEJJA', '10. IAN', '45. EDWIN', '9. DAVID', '33. BENARD'] },
  { matchId: 35, team: '3K FC', side: 'home', starters: ['1. KULWA EMMANUEL', '16. NEDDY MOSES', '15. MATETE VICTOR', '13. DANIEL WABWIRE', '18. ISUZA TIMOTHY', '21. AMIR NDUNE', '8. ATEYA EUGENE', '3. DANSTAN B', '14. OSCAR JUMA', '17. ALEX MWALIMU', '80. GLEN YANICK'], subs: ['45. EDWIN', '20. HENRY', '39. WESTO', '40. KENDRICK', '4. KAMURA', '12. MEJJA', '2. WAHINYA'] },
  { matchId: 30, team: '3K FC', side: 'away', starters: ['45. EDWIN SIMIYU', '33. BENARD N', '15. MATETE VICTOR', '13. DANIEL WABWIRE', '18. ISUZA TIMOTHY', '21. AMIR NDUNE', '8. ATEYA EUGENE', '3. DANSTAN B', '39. JAVAN WESTO', '80. GLEN YANICK', '7. OWEN AMWAYI'], subs: ['1. KULWA', '16. NEDDY', '40. KENDRICK', '12. MEJJA', '6. OBALA', '20. YIPOH', '17. MWALIMU', '37. MWACHOZI', '14. OSCAR', '14. JUMA', '2. WAHINYA', '4. KAMURA'] },

  // --- MARA SUGAR FC ---
  { matchId: 93, team: 'Mara Sugar FC', side: 'home', starters: ['01. J. OGENDA', '12. J. OKWENDA', '18. D. OPENDA', '24. P. AVIEKO', '38. A. SHARIF', '26. O. KEPHA', '10. B. OCHIENG', '08. V. NGUME', '28. A. IMBUSIA', '20. D. CHERUIYOT', '03. K. GODRICK'], subs: ['39. OLUOCH', '19. KIMANI', '5. ATSIAYA', '16. WAFULA', '25. HARUN', '14. LENANA', '23. DAVID'] },
  { matchId: 92, team: 'Mara Sugar FC', side: 'away', starters: ['01. J. OGENDA', '12. J. OKWENDA', '18. D. OPENDA', '24. P. AVIEKO', '38. A. SHARIF', '06. K. MWAVALI', '10. B. OCHIENG', '08. V. NGUME', '28. A. IMBUSIA', '20. D. CHERUIYOT', '03. K. GODRICK'], subs: ['39. OLUOCH', '19. KIMANI', '5. ATSIAYA', '16. WAFULA', '25. HARUN', '14. LENANA', '23. DAVID'] },
  { matchId: 82, team: 'Mara Sugar FC', side: 'home', starters: ['01. J. OGENDA', '12. J. OKWENDA', '18. D. OPENDA', '24. P. AVIEKO', '38. A. SHARIF', '06. K. MWAVALI', '10. B. OCHIENG', '08. V. NGUME', '28. A. IMBUSIA', '20. D. CHERUIYOT', '03. K. GODRICK'], subs: ['39. OLUOCH', '19. KIMANI', '5. ATSIAYA', '16. WAFULA', '25. HARUN', '14. LENANA', '23. DAVID'] },
  { matchId: 34, team: 'Mara Sugar FC', side: 'away', starters: ['01. J. OGENDA', '12. J. OKWENDA', '18. D. OPENDA', '24. P. AVIEKO', '38. A. SHARIF', '06. K. MWAVALI', '10. B. OCHIENG', '08. V. NGUME', '28. A. IMBUSIA', '20. D. CHERUIYOT', '03. K. GODRICK'], subs: ['39. OLUOCH', '19. KIMANI', '5. ATSIAYA', '16. WAFULA', '25. HARUN', '14. LENANA', '23. DAVID'] },
  { matchId: 29, team: 'Mara Sugar FC', side: 'home', starters: ['01. J. OGENDA', '12. J. OKWENDA', '18. D. OPENDA', '24. P. AVIEKO', '38. A. SHARIF', '06. K. MWAVALI', '10. B. OCHIENG', '08. V. NGUME', '28. A. IMBUSIA', '20. D. CHERUIYOT', '03. K. GODRICK'], subs: ['39. OLUOCH', '19. KIMANI', '5. ATSIAYA', '16. WAFULA', '25. HARUN', '14. LENANA', '23. DAVID'] },

  // --- MIGORI YOUTH FC ---
  { matchId: 93, team: 'Migori Youth FC', side: 'away', starters: ['1. VICTOR KAMUNGO', '16. MAXWEL ODADA', '23. WOODVINE OKOTH', '4. FREDRICK NGIELA', '5. VINCENT WANGA', '28. DAVID ODOYO', '44. HAMVIN OKOTH', '29. PHILEMON NYAKWAKA', '27. NEHEMIAH ONCHIRI', '7. CLINTON OKOTH', '14. ELLY OWANDE'], subs: ['35. GIDEON OGWENO', '15. VINCENT MULAMA', '12. JOHN JUMA', '24. YUSUF OCHIENG', '48. DENIS OGUTA', '38. CHRISTOPHER KOLOTI', '22. FRANCIS MEMUSI', '13. GEOFFREY ODIRA', '13. FREDRICK OLOGI'] },
  { matchId: 112, team: 'Migori Youth FC', side: 'home', starters: ['1. VICTOR KAMUNGO', '16. MAXWEL ODADA', '23. WOODVINE OKOTH', '4. FREDRICK NGIELA', '5. VINCENT WANGA', '28. DAVID ODOYO', '44. HAMVIN OKOTH', '29. PHILEMON NYAKWAKA', '30. CHURCHILL OTIENO', '49. DENNIS OGUTA', '14. ELLY OWANDE'], subs: ['35. GIDEON OGWENO', '15. VINCENT MULAMA', '12. JOHN JUMA', '24. YUSUF OCHIENG', '27. NEHEMIAH ONCHIRI', '38. CHRISTOPHER KOLOTI', '7. CLINTON OKOTH', '8. KENJOSTEVE OWENGA', '13. FREDRICK OLOGI'] },
  { matchId: 83, team: 'Migori Youth FC', side: 'away', starters: ['1. VICTOR KAMUNGO', '16. MAXWEL ODADA', '23. WOODVINE OKOTH', '4. FREDRICK NGIELA', '5. VINCENT WANGA', '28. DAVID ODOYO', '44. HAMVIN OKOTH', '29. PHILEMON NYAKWAKA', '30. CHURCHILL OTIENO', '22. FRANCIS SIOLOLO', '14. ELLY OWANDE'], subs: ['35. GIDEON OGWENO', '15. VINCENT MULAMA', '12. JOHN JUMA', '24. YUSUF OCHIENG', '27. NEHEMIAH ONCHIRI', '38. CHRISTOPHER KOLOTI', '7. CLINTON OKOTH', '8. KENJOSTEVE OWENGA', '13. FREDRICK OLOGI'] },
  { matchId: 31, team: 'Migori Youth FC', side: 'home', starters: ['1. VICTOR KAMUNGO', '16. MAXWEL ODADA', '23. WOODVINE OKOTH', '4. FREDRICK NGIELA', '5. VINCENT WANGA', '28. DAVID ODOYO', '44. HAMVIN OKOTH', '29. PHILEMON NYAKWAKA', '30. CHURCHILL OTIENO', '49. DENNIS OGUTA', '14. ELLY OWANDE'], subs: ['35. GIDEON OGWENO', '15. VINCENT MULAMA', '12. JOHN JUMA', '24. YUSUF OCHIENG', '27. NEHEMIAH ONCHIRI', '38. CHRISTOPHER KOLOTI', '7. CLINTON OKOTH', '8. KENJOSTEVE OWENGA', '13. FREDRICK OLOGI'] },

  // --- BANDARI FC ---
  { matchId: 166, team: 'Bandari FC', side: 'home', starters: ['2. J. OCHUKA', '5. T. WAINAINA', '20. KEVIN TAIWO', '30. SWALEH PAMBA', '4. BRIAN ODERA', '6. DAVID AMBULU', '7. SAID TSUMA', '13. A. HASSAN', '33. D. MSAGHA', '70. C. MWALATI', '18. D. NSIBAMBI'], subs: ['B. MUNYASA', 'M. OKOLA', 'AMZA', 'WADRI', 'C. OUMA', 'IMBALI', 'BARAKA', 'KIPRUTO', 'RAMADHANI'] },
  { matchId: 106, team: 'Bandari FC', side: 'away', starters: ['1. A. NGELEKA', '5. T. WAINAINA', '20. KEVIN TAIWO', '30. SWALEH PAMBA', '4. BRIAN ODERA', '6. DAVID AMBULU', '7. SAID TSUMA', '13. A. HASSAN', '33. ALEX KIPRUTO', '70. WILLIAM WADRI', '18. LAWRENCE J. O'], subs: ['J. OKOTH', 'M. OKOLA', 'AMZA', 'NSIBAMBI', 'C. OUMA', 'IMBALI', 'BARAKA', 'MSAGHA', 'H. MWAPHALU'] },
  { matchId: 87, team: 'Bandari FC', side: 'home', starters: ['1. A. NGELEKA', '5. T. WAINAINA', '20. KEVIN TAIWO', '30. ANDREW JUMA', '4. BRIAN ODERA', '6. DAVID AMBULU', '18. CLIFF OUMA', '13. A. HASSAN', '33. D. MSAGHA', '70. WILLIAM WADRI', '18. D. NSIBAMBI'], subs: ['J. OKOTH', 'M. OKOLA', 'SWALEH', 'VICTOR O.', 'TSUMA', 'IMBALI', 'O. LAWRENCE', 'ALEX K', 'H. MWAPHALU', 'BEJA'] },
  { matchId: 30, team: 'Bandari FC', side: 'home', starters: ['1. JOSEPH OKOTH', '2. THOMAS WAINAINA', '20. KEVIN TAIWO', '4. ANDREW JUMA', '5. BRIAN ODERA', '6. DAVID AMBULU', '7. ABDALLAH HASSAN', '8. CLIFF OUMA', '9. ALEX KIPRUTO', '10. LAWRENCE JUMA', '11. WILLIAM WADRI'], subs: ['MUNYASA', 'OTI', 'SWALEH', 'TSUMA', 'OKOLA', 'NSIBAMBI', 'MWAPHALU', 'MSAGHA', 'VICTOR', 'TAIWO', 'BEJA'] },
  { matchId: 22, team: 'Bandari FC', side: 'away', starters: ['25. JOSEPH OKOTH', '6. JOSEPH OTIENO', '3. THOMAS WAINAINA', '29. ANDREW JUMA', '5. BRIAN ODERA', '26. DAVID AMBULU', '7. ABDALLAH HASSAN', '18. CLIFF OUMA', '33. ALEX KIPRUTO', '70. LAWRENCE JUMA', '24. WILLIAM WADRI'], subs: ['MUNYASA', 'OKOLA', 'SWALEH', 'MSAGHA', 'TSUMA', 'IZZADIN', 'NSIBAMBI', 'MWAPHALU', 'AMZA'] }
]

async function main() {
  console.log('=== ADDING LINEUPS (v7 FINAL) ===\n')
  
  for (const item of MATCH_UPDATES) {
    console.log(`Processing Match ID: ${item.matchId} for ${item.team} (${item.side})`)

    const match = await payload.findByID({
      collection: 'matches',
      id: item.matchId,
      depth: 1
    })
    
    if (!match) {
      console.log(`   ❌ ERROR: Match ID ${item.matchId} not found.`)
      continue
    }

    const teamObj = item.side === 'home' ? match.homeTeam : match.awayTeam
    const teamId = typeof teamObj === 'object' ? teamObj.id : teamObj

    if (!teamId) {
      console.log(`   ❌ ERROR: Team ID not found on Match ${match.id}`)
      continue
    }

    let squad = (await payload.find({
      collection: 'squad-players',
      where: { team: { equals: teamId } },
      limit: 200
    })).docs

    const parseP = (str) => {
      const match = str.trim().match(/^(\d+)[\.\s]*(.*)$/)
      if (match) return { number: match[1], name: match[2].trim() }
      return { number: null, name: str.trim() }
    }

    const findOrCreate = async (str) => {
      const { number, name } = parseP(str)
      const numVal = number ? parseInt(number, 10) : null
      
      // 1. Try by shirt number
      if (numVal !== null) {
        const byNum = squad.find(p => Number(p.shirtNumber) === numVal)
        if (byNum) return byNum
      }
      
      // 2. Try by name
      if (name) {
        const n = normName(name)
        const byName = squad.find(p => normName(p.name).includes(n))
        if (byName) return byName

        // 3. Try by last name
        const parts = name.split(/\s+/)
        if (parts.length > 0) {
          const lastName = normName(parts[parts.length - 1])
          if (lastName.length > 2) {
             const byLastName = squad.find(p => normName(p.name).includes(lastName))
             if (byLastName) return byLastName
          }
        }
      }

      // 4. Create missing player safely
      let assignNumber = numVal
      if (numVal !== null && squad.some(p => Number(p.shirtNumber) === numVal)) {
         console.log(`      ⚠ Shirt number ${numVal} is already taken, creating without number.`)
         assignNumber = null
      }

      const realName = name || `Player ${number}`
      console.log(`      + Auto-creating missing player: ${realName} (${assignNumber || 'no number'})`)
      const newP = await payload.create({
        collection: 'squad-players',
        data: { 
          name: realName, 
          team: teamId, 
          gender: 'male',
          ...(assignNumber !== null ? { shirtNumber: assignNumber } : {}) 
        }
      })
      squad.push(newP)
      return newP
    }

    const usedIds = new Set()

    // 1. Process Goalkeeper
    const gkStr = item.starters[0]
    let gkPlayer = await findOrCreate(gkStr)
    if (gkPlayer) usedIds.add(gkPlayer.id)

    // 2. Process Outfield Starters
    const startingIds = []
    for (let i = 1; i < item.starters.length; i++) {
      const p = await findOrCreate(item.starters[i])
      if (p && !usedIds.has(p.id)) {
        startingIds.push({ player: p.id })
        usedIds.add(p.id)
      }
    }

    // 3. Process Substitutes
    const subIds = []
    for (const subStr of item.subs) {
      const p = await findOrCreate(subStr)
      if (p && !usedIds.has(p.id)) {
        subIds.push({ player: p.id })
        usedIds.add(p.id)
      }
    }

    // Save or update
    const existing = await payload.find({
      collection: 'lineups',
      where: { and: [{ match: { equals: match.id } }, { side: { equals: item.side } }] },
      limit: 1
    })

    const data = {
      match: match.id,
      side: item.side,
      goalkeeper: gkPlayer ? gkPlayer.id : null,
      starting: startingIds,
      substitutes: subIds,
      complete: true,
      format: 'football-11'
    }

    try {
      if (existing.docs.length > 0) {
        await payload.update({ collection: 'lineups', id: existing.docs[0].id, data, context: { skipHooks: true } })
        console.log(`   ✅ UPDATED existing lineup (${startingIds.length + 1} starters, ${subIds.length} subs)`)
      } else {
        await payload.create({ collection: 'lineups', data, context: { skipHooks: true } })
        console.log(`   ✅ CREATED new lineup (${startingIds.length + 1} starters, ${subIds.length} subs)`)
      }
    } catch (err) {
      console.log(`   ❌ FAILED TO SAVE: ${err.message}`)
    }
  }
  console.log('\n=== DONE ===')
}
main().catch(e => { console.error(e); process.exit(1) })