import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// Gameweek 2 Substitutions
const SUB_DATA = [
  {
    home: 'Kenya Police FC', away: 'AFC Leopards',
    subs: [
      { minute: 51, side: 'home', off: 'Brian Chonjo Otieno', on: 'Oliver Juma Machuka' },
      { minute: 51, side: 'home', off: 'Brian Omondi Mzee', on: 'Edward Omondi' },
      { minute: 63, side: 'home', off: 'Elvis Rupia', on: 'Victor Habi' },
      { minute: 67, side: 'home', off: 'Victor Habi', on: 'Derrick Nandwa' },
      { minute: 76, side: 'home', off: 'Edward Omondi', on: 'Lewis Odhiambo' },
      { minute: 84, side: 'home', off: 'Yves Junior Koutiama', on: 'Clinton Okeyo Kiragu' },
      { minute: 85, side: 'home', off: 'Elvis Rupia', on: 'Keith Trized' },
      { minute: 55, side: 'away', off: 'Kervinlade Otiala', on: 'Samuel Sanyenjo' },
      { minute: 60, side: 'away', off: 'Elvis Masaki Miagro', on: 'Tyson Otieno' },
      { minute: 67, side: 'away', off: 'Victor Ochieng', on: 'Kelly Okeyo Madala' },
      { minute: 75, side: 'away', off: 'Boniface Kengo Muyundo', on: 'Brian Nyongesa' },
      { minute: 82, side: 'away', off: 'Aduma Kanteh', on: 'Ronald Babeto Shichenje' },
      { minute: 82, side: 'away', off: 'Ronald Babeto Shichenje', on: 'Austin Victor Otieno' }
    ]
  },
  {
    home: 'Bandari FC', away: '3K',
    subs: [
      { minute: 64, side: 'home', off: 'Abdullah Hassan', on: 'Derrick Nandwa' },
      { minute: 80, side: 'home', off: 'William Wadri', on: 'Said Yunis' },
      { minute: 80, side: 'home', off: 'Alex Kipruto', on: 'Darius Mwanambo' },
      { minute: 83, side: 'home', off: 'Lawrence Ouma', on: 'Hamisi Hassan Mwalbaha' },
      { minute: 35, side: 'away', off: 'Michael Amwayi', on: 'Shaban Mwenesi' },
      { minute: 60, side: 'away', off: 'Newton Javan Njao', on: 'Oscar Jama' },
      { minute: 60, side: 'away', off: 'Eugene Atiya', on: 'Samuel Wamwaya' },
      { minute: 60, side: 'away', off: 'Benard Ng\'etch', on: 'Nelly Mose Kihihi' },
      { minute: 72, side: 'away', off: 'Shaban Mwenesi', on: 'Yigah Sully Aly' }
    ]
  },
  {
    home: 'Mara Sugar', away: 'Mombasa United',
    subs: [
      { minute: 60, side: 'home', off: 'Alex Imbusia', on: 'Cyrus Ouedo' },
      { minute: 60, side: 'home', off: 'Godrick Kaduka', on: 'Tiny Owuor Opundo' },
      { minute: 80, side: 'home', off: 'Victor Ngume', on: 'Lameck Imaya' },
      { minute: 46, side: 'away', off: 'Abdallah Qadhiya Abdulkarim', on: 'Christian Maramba Labado' },
      { minute: 46, side: 'away', off: 'Abdalrahman Mohamed Khamis', on: 'Jackson Wazoe' },
      { minute: 63, side: 'away', off: 'Dennis Toret', on: 'Rodgers Apeda Angel' },
      { minute: 68, side: 'away', off: 'Laban Otieno', on: 'Adenyi Maghadamu' },
      { minute: 68, side: 'away', off: 'Rashid Athman Mayo', on: 'Ramadhan Mwaka Hamid' },
      { minute: 80, side: 'away', off: 'Neville Lisakari Amiani', on: 'Laban Otieno' }
    ]
  },
  {
    home: 'Kakamega Homeboyz', away: 'Ulinzi Stars',
    subs: [
      { minute: 46, side: 'home', off: 'Lennox Katiaki Rimani', on: 'Rodgers Otieno' },
      { minute: 61, side: 'home', off: 'Rodgers Ouma', on: 'Dennis Igweta' },
      { minute: 65, side: 'home', off: 'Jackson Indakwa', on: 'Timothy Lumasi Nydaya' },
      { minute: 65, side: 'home', off: 'Rogers Ouma', on: 'Boniface Sydanto' },
      { minute: 85, side: 'home', off: 'Maurice Ojung\'', on: 'Collins Odhiambo' },
      { minute: 55, side: 'away', off: 'Stephen Nyongesa Murunga', on: 'Lawrence Odago' },
      { minute: 67, side: 'away', off: 'Jacob Onyango', on: 'Maxwell Otieno Oryango' },
      { minute: 87, side: 'away', off: 'Ibrahim Shambi', on: 'Joseph Ochang' },
      { minute: 90, side: 'away', off: 'Shamwel Mwakweta', on: 'Adrian Oloo' }
    ]
  },
  {
    home: 'Shabana', away: 'Nairobi United FC',
    subs: [
      { minute: 62, side: 'home', off: 'Derrick Otanga', on: 'Ali Hafiz Hassan' },
      { minute: 63, side: 'home', off: 'Brian Michira', on: 'Sigmunn Maina' },
      { minute: 79, side: 'home', off: 'Kevin Omondi', on: 'Derrick Oketch' },
      { minute: 79, side: 'home', off: 'Brian Otanga', on: 'Samuel Maiko' },
      { minute: 60, side: 'away', off: 'Musalia Kitua', on: 'Duncan Odhiambo Omalla' },
      { minute: 60, side: 'away', off: 'Ovelia Ochieng', on: 'Mark Kithome' },
      { minute: 67, side: 'away', off: 'Michael Kiamoro', on: 'Benson Ochieng Ochieng' },
      { minute: 90, side: 'away', off: 'Joseph Seremba', on: 'Geoffrey Onyango' }
    ]
  },
  {
    home: 'Murang\'a Seal', away: 'Posta Rangers',
    subs: [
      { minute: 54, side: 'home', off: 'Michael Owen', on: 'Lucas Maina' },
      { minute: 64, side: 'home', off: 'Billy Semyi', on: 'Fred Muchai' },
      { minute: 76, side: 'home', off: 'Magdalwa Jeffwa Chanu', on: 'Kevin Barasa' },
      { minute: 81, side: 'home', off: 'Michael Otieno', on: 'Michael Macharia' },
      { minute: 88, side: 'home', off: 'Joseph Lepage', on: 'Austine Muchiri' },
      { minute: 46, side: 'away', off: 'Jackson Macharia', on: 'Rodgers Wasega' },
      { minute: 46, side: 'away', off: 'Caleb Olilo', on: 'Collins Kariski Kamau' },
      { minute: 46, side: 'away', off: 'Elvis Noor', on: 'Vincent Wasambo' },
      { minute: 66, side: 'away', off: 'Brian Ochieng Ouma', on: 'Trevor Onosodi Maga' },
      { minute: 82, side: 'away', off: 'Elvis Ochieng Dok', on: 'Isaak Otieno' }
    ]
  },
  {
    home: 'APS Bomet', away: 'Gor Mahia',
    subs: [
      { minute: 46, side: 'home', off: 'Cosmas Abuta', on: 'Felix Kipkemoi' },
      { minute: 50, side: 'away', off: 'Dennis Omondi', on: 'Hansel Ochieng' },
      { minute: 63, side: 'away', off: 'Paul Ochieng', on: 'Daniel Sakari' },
      { minute: 67, side: 'away', off: 'Jackson Owino', on: 'Frank Machaka' },
      { minute: 67, side: 'away', off: 'Patrick Ezesmbe', on: 'Ben Stanley' },
      { minute: 85, side: 'away', off: 'Alpha Onyango', on: 'Maurice Amufah' },
      { minute: 89, side: 'away', off: 'Musa Shariff', on: 'Ebenezer Amufah' }
    ]
  },
  {
    home: 'KCB FC', away: 'Mathare United FC',
    subs: [
      { minute: 67, side: 'home', off: 'Brian Ouma', on: 'Fortune Oluoch' },
      { minute: 67, side: 'home', off: 'Evans Ochieng Mola', on: 'David Sirovya' },
      { minute: 67, side: 'home', off: 'Derrick Otieno', on: 'John Makwana Mark' },
      { minute: 84, side: 'home', off: 'Faraj Samuel Temadayo', on: 'Arthurwe Shuma' },
      { minute: 84, side: 'home', off: 'Baraki Hambote Amisi', on: 'Victor Ochami Ouma' },
      { minute: 81, side: 'home', off: 'Mark Oduor', on: 'John Justin Nyawir' },
      { minute: 81, side: 'home', off: 'Humphrey Mieno', on: 'Harrison Amaremba' },
      { minute: 84, side: 'home', off: 'Joshua Nyawir', on: 'Adams Nyambane' }
    ]
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING KPL GW2 SUBS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

  const comps = await payload.find({ collection: 'competitions', where: { name: { like: 'Kenya Premier League' } }, limit: 1, depth: 0 })
  const comp = comps.docs[0]
  if (!comp) {
    console.error('❌ KPL competition not found.')
    process.exit(1)
  }

  console.log(`Fetching all finished KPL matches...`)
  const allMatches = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { competition: { equals: comp.id } },
        { status: { equals: 'finished' } }
      ]
    },
    limit: 1000,
    depth: 1,
  })
  console.log(`Found ${allMatches.docs.length} finished KPL matches.\n`)

  let updatedMatches = 0

  for (const subData of SUB_DATA) {
    const matchesRes = await payload.find({
      collection: 'matches',
      where: {
        and: [
          { competition: { equals: comp.id } },
          { status: { equals: 'finished' } },
          { or: [
            { and: [{ home: { like: subData.home } }, { away: { like: subData.away } }] },
            { and: [{ home: { like: subData.away } }, { away: { like: subData.home } }] }
          ]}
        ]
      },
      depth: 1,
      limit: 1
    })

    const match = matchesRes.docs[0]
    if (!match) {
      console.log(`\n❌ Could not find finished match for: ${subData.home} vs ${subData.away}`)
      continue
    }

    console.log(`\n--- Processing: ${match.label || match.id} ---`)

    const homeTeamId = match.homeTeam ? (typeof match.homeTeam === 'object' ? match.homeTeam.id : match.homeTeam) : null
    const awayTeamId = match.awayTeam ? (typeof match.awayTeam === 'object' ? match.awayTeam.id : match.awayTeam) : null

    if (!homeTeamId || !awayTeamId) {
      console.log(`   ⚠️ Match is missing homeTeam or awayTeam ID. Skipping.`)
      continue
    }

    const homeSquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: homeTeamId } }, limit: 100, depth: 0 })).docs
    const awaySquad = (await payload.find({ collection: 'squad-players', where: { team: { equals: awayTeamId } }, limit: 100, depth: 0 })).docs

    const findPlayer = (squad, name) => {
      const c = cleanName(name)
      let p = squad.find(x => cleanName(x.name) === c)
      if (p) return p
      const lastName = c.split(' ').pop()
      if (lastName.length > 2) {
        p = squad.find(x => cleanName(x.name).split(' ').includes(lastName))
        if (p) return p
      }
      return null
    }

    const isPosterHomeActuallyHome = cleanName(match.home).includes(cleanName(subData.home))
    const newEvents = []

    for (const sub of subData.subs) {
      const isPosterHome = sub.side === 'home'
      const isDbHome = isPosterHome === isPosterHomeActuallyHome
      const teamId = isDbHome ? homeTeamId : awayTeamId
      const squad = isDbHome ? homeSquad : awaySquad

      // --- PLAYER COMING OFF ---
      let offPlayer = findPlayer(squad, sub.off)
      if (!offPlayer) {
        console.log(`   + OFF player "${sub.off}" not in squad. Creating...`)
        if (APPLY) {
          offPlayer = await payload.create({
            collection: 'squad-players',
            data: { name: sub.off, team: teamId, gender: match.homeTeam?.gender === 'women' || match.awayTeam?.gender === 'women' ? 'female' : 'male' },
            overrideAccess: true
          })
          squad.push(offPlayer)
        } else {
          offPlayer = { id: -1, name: sub.off }
        }
      }

      // --- PLAYER COMING ON ---
      const onPlayer = findPlayer(squad, sub.on)
      if (!onPlayer) {
        console.log(`   ⚠️ Skipping ${sub.minute}': ON player "${sub.on}" not found in squad.`)
        continue
      }

      const event = {
        type: 'sub',
        teamRef: teamId,
        playerRef: onPlayer.id,
        minute: sub.minute
      }

      if (offPlayer) {
        event.offRef = offPlayer.id
      }

      newEvents.push(event)
    }

    console.log(`   Prepared ${newEvents.length} substitution events.`)

    if (APPLY && newEvents.length > 0) {
      const currentEvents = match.events || []
      const eventsToAdd = newEvents.filter(ne => !currentEvents.some(ce => 
        ce.type === 'sub' && ce.minute === ne.minute && 
        (String(typeof ce.playerRef === 'object' ? ce.playerRef.id : ce.playerRef) === String(ne.playerRef) || 
         String(typeof ce.offRef === 'object' ? ce.offRef.id : ce.offRef) === String(ne.offRef))
      ))

      if (eventsToAdd.length > 0) {
        await payload.update({
          collection: 'matches',
          id: match.id,
          data: { events: [...currentEvents, ...eventsToAdd] },
          overrideAccess: true
        })
        console.log(`   ✅ Added ${eventsToAdd.length} events to match.`)
        updatedMatches++
      } else {
        console.log(`   ⏭️ Events already exist in match.`)
      }
    }
  }

  console.log('\n=== SUMMARY ===')
  if (APPLY) console.log(`Successfully updated ${updatedMatches} matches.`)
  else console.log(`Run with --apply to write changes.`)
}

main().catch(e => { console.error(e); process.exit(1) })