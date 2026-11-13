import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

const normName = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')

const MATCH_UPDATES = [
  // --- GOR MAHIA ---
  { matchId: 20, team: 'Gor Mahia', side: 'home', starters: ['35. Kevin Omondi', '37. Paul Ochuoga', '36. Bryton Onyona', '18. Portipher Odhiambo', '5. Frank Odhiambo', '6. Ebenezer Ocran', '8. Alpha Onyango', '10. Jackson Dwang', '7. Musa Shariff', '21. Patrick Essombe', '40. Denis Omedi'], subs: ['27. Katasi', '20. Sakari', '15. Bandi', '29. P. Okoth', '38. Stanley', '3. Hansel', '11. Amonno', '16. D. Okoth', '39. Machaka', '19. Lesley', '9. Assifuah'] },
  { matchId: 88, team: 'Gor Mahia', side: 'away', starters: ['27. Humphrey Katasi', '37. Paul Ochuoga', '36. Bryton Onyona', '18. Portipher Odhiambo', '5. Frank Odhiambo', '6. Ebenezer Ocran', '8. Alpha Onyango', '10. Jackson Dwang', '7. Musa Shariff', '38. Ben Stanley', '40. Denis Omedi'], subs: ['35. Kevin', '20. Sakari', '15. Bandi', '29. P. Okoth', '21. Essombe', '12. Juma', '11. Amonno', '16. D. Okoth', '39. Machaka', '19. Lesley', '9. Assifuah'] },
  { matchId: 98, team: 'Gor Mahia', side: 'home', starters: ['35. Kevin Omondi', '20. Daniel Sakari', '37. Paul Ochuoga', '5. Frank Odhiambo', '6. Ebenezer Ocran', '8. Alpha Onyango', '39. Enock Machaka', '19. Lesley Otieno', '25. Patrick Essombe', '16. David Okoth', '29. Paul Okoth'], subs: ['13. Michael', '15. Bandi', '10. Dwang', '7. Musa', '12. Juma', '40. Omedi', '38. Stanley', '11. Amonno', '3. Hansel', '33. Sylvester', '9. Assifuah'] },
  { matchId: 99, team: 'Gor Mahia', side: 'home', starters: ['Byrne Omondi', 'Daniel Sakari', 'Bryton Onyona', 'Frank Odhiambo', 'Silvester Owino', 'Ebenezer Ocran', 'Alpha Onyango', 'Jackson Dwang', 'Sharif Musa', 'Denis Omedi', 'David Okoth'], subs: ['35. Kevin', '15. Bandi', '37. Ochuoga', '38. Stanley', '22. Lawrence', '13. George', '25. Essombe', '9. Assifuah', '29. Paul', '19. Lesley', '39. Machaka'] },
  { matchId: 18, team: 'Gor Mahia', side: 'home', starters: ['27. Humphrey Katasi', '20. Daniel Sakari', '36. Bryton Onyona', '18. Portipher Odhiambo', '5. Frank Odhiambo', '6. Ebenezer Ocran', '8. Alpha Onyango', '39. Enock Machaka', '7. Musa Shariff', '16. David Okoth', '29. Paul Okoth'], subs: ['35. Kevin', '37. Ochuoga', '15. Bandi', '10. Dwang', '25. Essombe', '12. Juma', '40. Omedi', '38. Stanley', '19. Lesley', '9. Assifuah'] },

  // --- MURANG'A SEAL ---
  { matchId: 20, team: "Murang'a Seal", side: 'away', starters: ['30. AUSTINE OMONDI', '03. JOSEPH OMULAMA', '20. TONY MUSA', '02. DENNIS MUNYOVI', '13. PAUL NGUGI', '28. TELVIN MAINA', '07. MAJALIWA CHARO', '08. MICHEAL OWEN', '27. JOSEPHAT LOPAGA', '24. LUCAS MAINA', '11. ELLY SAENYI'], subs: ['14. M. NDERITU', '17. T. MUSA', '21. N. NANYENDO', '6. A. YUSUF', '9. G. OTIENO', '5. E. BARASA', '19. P. MUSEBE', '12. M. MACHARIA', '23. T. PKIACH', '26. M. MWANGI'] },
  { matchId: 25, team: "Murang'a Seal", side: 'home', starters: ['30. AUSTINE OMONDI', '03. JOSEPH OMULAMA', '20. MICHEAL OTIENO', '02. DENNIS MUNYOVI', '13. PAUL NGUGI', '28. TELVIN MAINA', '07. MAJALIWA CHARO', '08. MICHEAL OWEN', '27. JOSEPHAT LOPAGA', '24. LUCAS MAINA', '11. ELLY SAENYI'], subs: ['14. M. NDERITU', '17. T. MUSA', '21. N. NANYENDO', '6. A. YUSUF', '9. G. OTIENO', '5. E. BARASA', '19. P. MUSEBE', '12. M. MACHARIA', '23. T. PKIACH', '26. M. MWANGI'] },
  { matchId: 110, team: "Murang'a Seal", side: 'away', starters: ['30. AUSTINE OMONDI', '03. JOSEPH OMULAMA', '20. MICHEAL OTIENO', '02. DENNIS MUNYOVI', '13. PAUL NGUGI', '28. TELVIN MAINA', '07. MAJALIWA CHARO', '08. MICHEAL OWEN', '27. JOSEPHAT LOPAGA', '24. LUCAS MAINA', '11. ELLY SAENYI'], subs: ['14. M. NDERITU', '17. T. MUSA', '21. N. NANYENDO', '6. A. YUSUF', '9. G. OTIENO', '5. E. BARASA', '19. P. MUSEBE', '12. M. MACHARIA', '23. T. PKIACH', '26. M. MWANGI'] },
  { matchId: 35, team: "Murang'a Seal", side: 'away', starters: ['41. MALVIN NDERITU', '03. JOSEPH OMULAMA', '20. MICHEAL OTIENO', '02. DENNIS MUNYOVI', '13. PAUL NGUGI', '06. ALLY YUSUF', '07. MAJALIWA CHARO', '08. MICHEAL OWEN', '27. JOSEPHAT LOPAGA', '24. LUCAS MAINA', '11. ELLY SAENYI'], subs: ['14. W. MWANGI', '17. N. ALEMBI', '5. B. SILVESTRY', '9. G. OTIENO', '21. J. MWANGI', '18. M. MWANGI', '19. M. MACHARIA', '26. E. BARASA', '12. M. MACHARIA'] },
  { matchId: 86, team: "Murang'a Seal", side: 'home', starters: ['1. MALVIN NDERITU', '2. JOSEPH OMULAMA', '3. MICHEAL OTIENO', '4. DENNIS MUNYOVI', '5. PAUL NGUGI', '6. TELVIN MAINA', '7. MAJALIWA CHARO', '8. GIDEON OTIENO', '9. MICHEAL MACHARIA', '10. THADUES PKIACH', '11. ELLY SAENYI'], subs: ['12. WILSON MWANGI', '13. TONY MUSA', '14. NASHON ALEMBI', '15. ALLY YUSUF', '16. ELVIN BARASA', '17. PRICE MUSEBE', '18. MICHEAL OWEN', '19. JOSEPHAT LOPAGA', '20. LUCAS MAINA'] },

  // --- ULINZI STARS ---
  { matchId: 14, team: 'Ulinzi Stars', side: 'home', starters: ['23. Rocket Omondi', '35. Brian Birgen', '3. Andrew Otunda', '5. Felix Otieno', '39. Alex Masinde', '25. Joseph Ochieng', '40. Bill Okite', '21. Joseph Mwangi', '10. Boniface Muchiri', '24. Leonlevitt Osiago', '22. Moses Nyambane'], subs: ['19. T. Odhiambo', '44. K. Owino', '12. B. Muchika', '18. T. Osok', '29. I. Shambi', '38. A. Oloo', '28. K. Nyale', '49. J. Onyango', '19. S. Murunga', '42. S. Makwata', '33. J. Omuse', '8. J. Kago'] },
  { matchId: 28, team: 'Ulinzi Stars', side: 'away', starters: ['23. Rocket Omondi', '35. Brian Birgen', '3. Andrew Otunda', '5. Felix Otieno', '39. Alex Masinde', '25. Joseph Ochieng', '40. Bill Okite', '21. Joseph Mwangi', '10. Boniface Muchiri', '24. Leonlevitt Osiago', '22. Moses Nyambane'], subs: ['19. T. Odhiambo', '44. K. Owino', '12. B. Muchika', '18. T. Osok', '29. I. Shambi', '38. A. Oloo', '28. K. Nyale', '49. J. Onyango', '19. S. Murunga', '42. S. Makwata', '33. J. Omuse', '8. J. Kago'] },
  { matchId: 34, team: 'Ulinzi Stars', side: 'home', starters: ['23. Rocket Omondi', '35. Brian Birgen', '3. Andrew Otunda', '5. Felix Otieno', '39. Alex Masinde', '25. Joseph Ochieng', '42. Shannel Makwata', '21. Joseph Mwangi', '10. Boniface Muchiri', '24. Leonlevitt Osiago', '40. Bill Okite'], subs: ['19. T. Odhiambo', '44. K. Owino', '12. B. Muchika', '18. T. Osok', '29. I. Shambi', '38. A. Oloo', '28. K. Nyale', '49. J. Onyango', '22. M. Nyambane', '3. A. Otunda', '33. J. Omuse', '8. J. Kago'] },
  { matchId: 90, team: 'Ulinzi Stars', side: 'away', starters: ['23. Rocket Omondi', '35. Brian Birgen', '3. Andrew Otunda', '5. Felix Otieno', '39. Alex Masinde', '29. Ibrahim Shambi', '42. Shannel Makwata', '21. Joseph Mwangi', '10. Boniface Muchiri', '24. Leonlevitt Osiago', '40. Bill Okite'], subs: ['19. T. Odhiambo', '44. K. Owino', '12. B. Muchika', '18. T. Osok', '25. J. Ochieng', '21. J. Mwangi', '28. K. Nyale', '50. M. Onyango', '22. M. Nyambane'] },
  { matchId: 145, team: 'Ulinzi Stars', side: 'away', starters: ['23. Rocket Omondi', '35. Brian Birgen', '42. Shannel Makwata', '5. Felix Otieno', '39. Alex Masinde', '29. Ibrahim Shambi', '38. Adrian Oloo', '10. Boniface Muchiri', '24. Leonlevitt Osiago', '49. Jacob Onyango', '21. J. Mwangi'], subs: ['19. T. Odhiambo', '44. K. Owino', '12. B. Muchika', '18. T. Osok', '25. J. Ochieng', '21. J. Mwangi', '28. K. Nyale', '50. M. Onyango', '22. M. Nyambane'] },
  { matchId: 108, team: 'Ulinzi Stars', side: 'home', starters: ['23. Rocket Omondi', '35. Brian Birgen', '42. Shannel Makwata', '5. Felix Otieno', '44. Ken Odhiambo', '29. Ibrahim Shambi', '21. Joseph Muriuki', '10. Boniface Muchiri', '19. Stephen Murunga', '49. Jacob Onyango', '38. Adrian Oloo'], subs: ['19. T. Odhiambo', '39. A. Masinde', '12. B. Muchika', '18. T. Osok', '25. J. Ochieng', '8. J. Kago', '38. A. Oloo', '24. L. Osiago', '28. K. Nyale', '33. J. Omuse', '50. M. Onyango', '14. E. Odhiambo'] },

  // --- POLICE FC ---
  { matchId: 16, team: 'Police FC', side: 'away', starters: ['1. JOB OCHIENG', '22. BARAKA BADI', '38. EMMANUEL ERUPE', '2. KEVIN OUMA', '27. CHRISTOPHE OUTTARA', '25. BRIAN MZEE', '30. SAMUEL QUANSAH', '18. BRIAN CHONJO', '17. VICTOR AKWANYI', '39. ELVIS RUPIA', '11. EDWARD OMONDI'], subs: ['Kevin Oduor', 'Brian Okoth', 'Estone Esiye', 'Levine Odhiambo', 'Oliver Majaka', 'Yusuf Mainge', 'Bronson Sserumira', 'Eric Zakayo', 'Koutiama Junior'] },
  { matchId: 26, team: 'Police FC', side: 'home', starters: ['1. JOB OCHIENG', '22. BARAKA BADI', '38. EMMANUEL ERUPE', '2. KEVIN OUMA', '27. CHRISTOPHE OUTTARA', '25. BRIAN MZEE', '30. SAMUEL QUANSAH', '18. BRIAN CHONJO', '17. VICTOR AKWANYI', '39. ELVIS RUPIA', '11. EDWARD OMONDI'], subs: ['Kevin Oduor', 'Brian Okoth', 'Estone Esiye', 'Levine Odhiambo', 'Oliver Majaka', 'Yusuf Mainge', 'Bronson Sserumira', 'Eric Zakayo', 'Koutiama Junior'] },
  { matchId: 36, team: 'Police FC', side: 'away', starters: ['1. JOB OCHIENG', '22. BARAKA BADI', '38. HERNEST MALONGA', '2. KEVIN OUMA', '27. CHRISTOPHE OUTTARA', '25. BRIAN MZEE', '30. SAMUEL QUANSAH', '18. BRIAN CHONJO', '14. YVES J. KOUTIAMA', '39. ELVIS RUPIA', '11. EDWARD OMONDI'], subs: ['Daniel Ogbembo', 'Kevin Oduor', 'Brian Okoth', 'Estone Esiye', 'Victor Akwanyi', 'Oliver Majaka', 'Yusuf Mainge', 'Albert Otieno', 'Emmanuel Erupe', 'Clinton Kinanga'] },
  { matchId: 90, team: 'Police FC', side: 'home', starters: ['1. JOB OCHIENG', '22. BARAKA BADI', '38. HERNEST MALONGA', '2. KEVIN OUMA', '27. CHRISTOPHE OUTTARA', '25. BRIAN MZEE', '30. SAMUEL QUANSAH', '18. BRIAN CHONJO', '14. YVES J. KOUTIAMA', '39. ELVIS RUPIA', '11. EDWARD OMONDI'], subs: ['Daniel Ogbembo', 'Kevin Oduor', 'Brian Okoth', 'Estone Esiye', 'Victor Akwanyi', 'Oliver Majaka', 'Yusuf Mainge', 'Albert Otieno', 'Emmanuel Erupe', 'Clinton Kinanga'] },
  { matchId: 111, team: 'Police FC', side: 'away', starters: ['35. J. OCHIENG', '22. B. BADI', '38. H. MALONGA', '2. K. OUMA', '27. C. OUTTARA', '25. B. MZEE', '30. S. QUANSAH', '18. B. CHONJO', '17. V. AKWANYI', '11. E. OMONDI', '39. E. RUPIA'], subs: ['OGEMBO', 'ODUOR', 'OKOTH', 'MAINGE', 'ESIYE', 'SSERUMIRA', 'LEVIN', 'ALBERT', 'KOUTIAMA', 'KINANGA'] },

  // --- TUSKER FC ---
  { matchId: 166, team: 'Tusker FC', side: 'away', starters: ['1. Brian Bwire', '29. Perrauld Ndinga', '5. Aboubacar Doumbia', '4. Francis Oduor', '2. John Otieno', '12. Siraj Mohammed', '15. Eugine Ikutwa', '8. Fabian Adikiny', '39. Victor Mbaoma', '26. Ian Simiyu', '17. Alvin Mang\'eni'], subs: ['40. Thomas Teka', '21. Warsama Hassan', '38. Servyl Akouala', '19. Stephen Etyang', '11. Yakeen Muteheli', '27. Chrispine Erambo', '9. Erick Kapaito', '7. Abdoulie Joof'] },
  { matchId: 92, team: 'Tusker FC', side: 'home', starters: ['1. Brian Bwire', '29. Perrauld Ndinga', '5. Aboubacar Doumbia', '4. Francis Oduor', '2. John Otieno', '23. Siraj Mohammed', '15. Eugine Ikutwa', '8. Fabian Adikiny', '39. Victor Mbaoma', '26. Ian Simiyu', '17. Alvin Mang\'eni'], subs: ['40. Thomas Teka', '19. Stephen Etyang', '21. Warsama Hassan', '38. Servyl Akouala', '11. Yakeen Muteheli', '27. Chrispine Erambo', '9. Erick Kapaito', '7. Abdoulie Joof'] },
  { matchId: 89, team: 'Tusker FC', side: 'away', starters: ['1. Brian Bwire', '29. Perrauld Ndinga', '5. Aboubacar Doumbia', '4. Francis Oduor', '2. John Otieno', '12. Siraj Mohammed', '15. Eugine Ikutwa', '8. Fabian Adikiny', '39. Victor Mbaoma', '26. Ian Simiyu', '17. Alvin Mang\'eni'], subs: ['40. Thomas Teka', '19. Stephen Etyang', '21. Warsama Hassan', '38. Servyl Akouala', '11. Yakeen Muteheli', '27. Chrispine Erambo', '9. Erick Kapaito', '7. Abdoulie Joof'] },
  { matchId: 14, team: 'Tusker FC', side: 'away', starters: ['1. Brian Bwire', '29. Perrauld Ndinga', '5. Aboubacar Doumbia', '4. Francis Oduor', '2. John Otieno', '12. Siraj Mohammed', '15. Eugine Ikutwa', '8. Fabian Adikiny', '39. Victor Mbaoma', '26. Ian Simiyu', '17. Alvin Mang\'eni'], subs: ['40. Thomas Teka', '21. Warsama Hassan', '38. Servyl Akouala', '19. Stephen Etyang', '11. Yakeen Muteheli', '27. Chrispine Erambo', '9. Erick Kapaito', '7. Abdoulie Joof'] }
]

async function main() {
  console.log('=== ADDING LINEUPS (v11 FINAL) ===\n')
  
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
      
      let match = null;

      // 1. By exact shirt number
      if (numVal !== null) {
        match = squad.find(p => Number(p.shirtNumber) === numVal)
      }
      
      // 2. By exact name
      if (!match && name) {
        const n = normName(name)
        match = squad.find(p => normName(p.name) === n)
      }

      // 3. By ALL name parts (e.g. MICHEAL OTIENO -> MICHEAL OTIENO, not MICHEAL MACHARIA)
      if (!match && name) {
        const nameParts = name.split(/\s+/).map(normName).filter(Boolean);
        if (nameParts.length > 1) {
           match = squad.find(p => {
              const pName = normName(p.name);
              return nameParts.every(part => pName.includes(part));
           })
        }
      }

      if (match) return match;

      // Create missing player safely
      let assignNumber = numVal
      if (numVal !== null && squad.some(p => Number(p.shirtNumber) === numVal)) {
         console.log(`      ⚠ Shirt number ${numVal} is already taken, creating without number.`)
         assignNumber = null
      }

      const realName = name || `Player ${number}`
      console.log(`      + Auto-creating missing player: ${realName} (${assignNumber !== null ? assignNumber : 'no number'})`)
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
    let gkPlayer = null
    const startingIds = []

    // 1. Identify the Goalkeeper
    // Look for explicit GK markers or DB position GK
    for (let i = 0; i < item.starters.length; i++) {
      const str = item.starters[i]
      const p = await findOrCreate(str)
      if (p && (str.toLowerCase().includes('(gk)') || str.toLowerCase().includes('[gk]') || p.position === 'GK')) {
        gkPlayer = p
        break
      }
    }

    // Fallback: If no GK found, make the first player the GK
    if (!gkPlayer && item.starters.length > 0) {
      gkPlayer = await findOrCreate(item.starters[0])
      console.log(`      ⚠ No explicit GK found. Forcing first player ${gkPlayer.name} to be GK.`)
    }

    if (gkPlayer) {
      // Ensure DB position is GK
      if (gkPlayer.position !== 'GK') {
        console.log(`      ⚠ Updating ${gkPlayer.name} position to GK in DB`)
        try {
          await payload.update({
            collection: 'squad-players',
            id: gkPlayer.id,
            data: { position: 'GK' }
          })
          gkPlayer.position = 'GK'
        } catch (e) {
          console.log(`      ❌ Failed to update GK position: ${e.message}`)
        }
      }
      usedIds.add(gkPlayer.id)
    }

    // 2. Process Outfield Starters (Exclude the GK and any other GKs)
    for (const str of item.starters) {
      const p = await findOrCreate(str)
      if (!p) continue
      
      // Skip the chosen GK
      if (gkPlayer && p.id === gkPlayer.id) continue
      
      // Skip other GKs from the starting lineup
      if (p.position === 'GK') {
        console.log(`      ⚠ ${p.name} is a GK. Moving to bench instead of outfield.`)
        continue
      }

      if (!usedIds.has(p.id)) {
        startingIds.push({ player: p.id })
        usedIds.add(p.id)
      }
    }

    // 3. Fill missing starters if short (prevent fatal payload error)
    let missing = 11 - (startingIds.length + (gkPlayer ? 1 : 0))
    while (missing > 0) {
      console.log(`      ⚠ Lineup short by ${missing} outfield players. Creating placeholder.`)
      const dummy = await payload.create({
        collection: 'squad-players',
        data: { name: `Placeholder Player ${Date.now()}`, team: teamId, gender: 'male', position: 'CB' }
      })
      startingIds.push({ player: dummy.id })
      missing--
    }

    // 4. Process Substitutes (Include any GKs skipped from the starting lineup)
    const subIds = []
    for (const subStr of item.subs) {
      const p = await findOrCreate(subStr)
      if (p && !usedIds.has(p.id)) {
        subIds.push({ player: p.id })
        usedIds.add(p.id)
      }
    }
    
    // Check if any GKs from starters were skipped and add them to subs
    for (const str of item.starters) {
      const { number, name } = parseP(str)
      const p = squad.find(x => (number && Number(x.shirtNumber) === parseInt(number, 10)) || normName(x.name) === normName(name));
      if (p && p.position === 'GK' && p.id !== gkPlayer?.id && !usedIds.has(p.id)) {
        subIds.push({ player: p.id })
        usedIds.add(p.id)
        console.log(`      ⚠ Added skipped GK ${p.name} to substitutes.`)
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