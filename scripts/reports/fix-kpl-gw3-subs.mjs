import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// Gameweek 3 Substitutions
const SUB_DATA = [
  {
    home: 'Mombasa United', away: 'Kenya Police FC',
    subs: [
      { minute: 70, side: 'home', off: 'Laban Otieno', on: 'Neville Eshabile Amwai' },
      { minute: 70, side: 'home', off: 'Rashid Shitembezo Waziri', on: 'Rashid Athman Mayo' },
      { minute: 90, side: 'home', off: 'Rodgers Apeda Angel', on: 'Abdalrahman Mohamed Khamis' },
      { minute: 46, side: 'away', off: 'Hernest Malonga', on: 'Emmanuel Erupe' },
      { minute: 60, side: 'away', off: 'Brian Chonjo Otieno', on: 'Victor Habi' },
      { minute: 60, side: 'away', off: 'Yves Junior Koutiama', on: 'Oliver Juma Machuka' },
      { minute: 81, side: 'away', off: 'Elvis Rupia', on: 'Clinton Okeyo Kiragu' },
      { minute: 84, side: 'away', off: 'Edward Omondi', on: 'Albert Otieno' }
    ]
  },
  {
    home: '3K', away: "Murang'a Seal",
    subs: [
      { minute: 67, side: 'home', off: 'Bogoma Atiya', on: 'Samuel Wamwaya' },
      { minute: 67, side: 'home', off: 'Oscar Jama', on: 'Newton Javan Njao' },
      { minute: 67, side: 'home', off: 'Alex Mwolimu', on: 'Yigah Sully Aly' },
      { minute: 84, side: 'home', off: 'Yohan Yannick Kariuki', on: 'Nelson Mose Kihihi' },
      { minute: 84, side: 'home', off: 'Owen Kelvin Otieno', on: 'Ronald Kadona Kalume' },
      { minute: 84, side: 'home', off: 'Duncan Barasa', on: 'Ian Owiti' },
      { minute: 67, side: 'away', off: 'Elly Semyi', on: 'Elvin Barasa' },
      { minute: 67, side: 'away', off: 'Michael Owen', on: 'Lucas Maina' },
      { minute: 67, side: 'away', off: 'Lucas Maina', on: 'Michael Macharia' },
      { minute: 67, side: 'away', off: 'Ally Yusuf', on: 'Tekera Maina' },
      { minute: 67, side: 'away', off: 'Magdilwa Jeffwa Cham', on: 'Price Musebe' }
    ]
  },
  {
    home: 'AFC Leopards', away: 'Shabana FC',
    subs: [
      { minute: 61, side: 'home', off: 'Kelly Okeyo Madala', on: 'Boniface Kweyu Munyendo' },
      { minute: 61, side: 'home', off: 'Samuel Sanyenjo', on: 'Elias Muriuki Magane' },
      { minute: 72, side: 'home', off: 'Tyson Otieno', on: 'Ronald Babeto Shichenje' },
      { minute: 72, side: 'home', off: 'Aduma Kanteh', on: 'Victor Otieno' },
      { minute: 79, side: 'home', off: 'Samuel Mbeja Sena', on: 'Vincent Matiga' },
      { minute: 65, side: 'away', off: 'Derrick Otanga', on: 'Ali Hafiz Hassan' },
      { minute: 65, side: 'away', off: 'Sigmunn Maina', on: 'Derrick Oketch' },
      { minute: 65, side: 'away', off: 'Brian Ogutu', on: 'Kiprono Danson' },
      { minute: 79, side: 'away', off: 'Kevin Omondi', on: 'Derrick Otieno' }
    ]
  },
  {
    home: 'Nairobi United FC', away: 'APS Bomet',
    subs: [
      { minute: 47, side: 'home', off: 'Bernard Ouma', on: 'Duncan Odhiambo Omalla' },
      { minute: 47, side: 'home', off: 'Muhammad Shaban Jagonon', on: 'John Aviro' },
      { minute: 64, side: 'home', off: 'Mohammed Rajab Omar', on: 'Ovelia Ochieng' },
      { minute: 81, side: 'home', off: 'Joseph Seremba', on: 'Michael Kiamoro' },
      { minute: 30, side: 'away', off: 'Rodgers Kipkemoi', on: 'Francis Omondi' },
      { minute: 47, side: 'away', off: 'Felix Mandela', on: 'Boniface Mwangemi' },
      { minute: 47, side: 'away', off: 'Anthony Naibei', on: 'David Omondi' },
      { minute: 47, side: 'away', off: 'Evans Bunyanga', on: 'Festus Kipkemoi' },
      { minute: 77, side: 'away', off: 'Maxwell Mathia Muchasa', on: 'Maxwell Ruhusa' },
      { minute: 77, side: 'away', off: 'Sydney Ochieng Walungo', on: 'Philip Wasai' },
      { minute: 77, side: 'away', off: 'Curtis Wilunda Wekunda', on: 'Maxwell Ruhusa' }
    ]
  },
  {
    home: 'Ulinzi Stars', away: 'Mara Sugar',
    subs: [
      { minute: 46, side: 'home', off: 'Jacob Onyango', on: 'Maxwell Otieno Oryango' },
      { minute: 46, side: 'home', off: 'Ibrahim Shambi', on: 'Joseph Ochang' },
      { minute: 51, side: 'home', off: 'Adrian Oloo', on: 'Joseph Mwangi Muindi' },
      { minute: 82, side: 'home', off: 'Leodevist Odago', on: 'Nyambane Mose' },
      { minute: 65, side: 'away', off: 'Alex Imbusia', on: 'Tony Omondi Opundo' },
      { minute: 87, side: 'away', off: 'Godrick Kaduka', on: 'Alfins Kimani' },
      { minute: 87, side: 'away', off: 'Victor Ngume', on: 'Baron Thomas' }
    ]
  },
  {
    home: 'Gor Mahia', away: 'Bandari FC',
    subs: [
      { minute: 51, side: 'home', off: 'Ben Stanley', on: 'David Ochieng' },
      { minute: 51, side: 'home', off: 'Dennis Omondi', on: 'Ebenezer Amufah' },
      { minute: 72, side: 'home', off: 'Alpha Onyango', on: 'Frank Machaka' },
      { minute: 72, side: 'home', off: 'Musa Shariff', on: 'Patrick Ezesmbe' },
      { minute: 77, side: 'home', off: 'Paul Ochieng', on: 'Daniel Sakari' },
      { minute: 57, side: 'away', off: 'Alex Kipruto', on: 'Toga Nguono' },
      { minute: 57, side: 'away', off: 'Joseph Onyango', on: 'Darius Mwanambo' },
      { minute: 78, side: 'away', off: 'William Wadri', on: 'Derrick Nandwa' },
      { minute: 90, side: 'away', off: 'Abdulah Hassan', on: 'Hamisi Hassan Mwalbaha' }
    ]
  },
  {
    home: 'Migori Youth', away: 'Mathare United FC',
    subs: [
      { minute: 46, side: 'home', off: 'Churchill Otieno Ombori', on: 'Nehemiah Onchiri' },
      { minute: 66, side: 'home', off: 'Dennis Mugo Ogutu', on: 'Clinton Okoth' },
      { minute: 80, side: 'home', off: 'Harmstone Oboth Anyango', on: 'Philemon Nyakwaka' },
      { minute: 80, side: 'home', off: 'Christopher Kokal', on: 'Elly Awino Owande' },
      { minute: 90, side: 'home', off: 'Elly Awino Owande', on: 'Fredrick Odhiambo Oigo' },
      { minute: 46, side: 'away', off: 'Bilal Atieno', on: 'John Makwana Mark' },
      { minute: 46, side: 'away', off: 'Victor Ochami Ouma', on: 'Dennis Muti' },
      { minute: 46, side: 'away', off: 'David Sirovya', on: 'Harrison Amaremba' },
      { minute: 83, side: 'away', off: 'Bill Ashkele', on: 'Gatrick Asango' }
    ]
  },
  {
    home: 'Posta Rangers', away: 'KCB FC',
    subs: [
      { minute: 46, side: 'home', off: 'Brian Ochieng Ouma', on: 'Isaac Wasambo' },
      { minute: 46, side: 'home', off: 'Robert Karisa', on: 'Rodgers Wasega' },
      { minute: 46, side: 'home', off: 'Elvis Ochieng Ook', on: 'Teddy Dok' },
      { minute: 46, side: 'home', off: 'Elvis Noor', on: 'Mark Shaban' },
      { minute: 46, side: 'home', off: 'Brian Yakhama', on: 'Dimpol Omamo' },
      { minute: 46, side: 'home', off: 'Vincent Wasambo', on: 'Brian Marita' },
      { minute: 46, side: 'away', off: 'Brian Ouma', on: 'Fortune Oluoch' },
      { minute: 46, side: 'away', off: 'Faraj Samuel Temadayo', on: 'Baraki Hambote Amisi' },
      { minute: 46, side: 'away', off: 'Dennis Ng\'ang\'a', on: 'Evans Ochieng Mola' },
      { minute: 81, side: 'away', off: 'Humphrey Mieno', on: 'Godfrey Ojianga' },
      { minute: 85, side: 'away', off: 'Paul Kinyanjui', on: 'Frank Ndyamanyana' }
    ]
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING KPL GW3 SUBS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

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