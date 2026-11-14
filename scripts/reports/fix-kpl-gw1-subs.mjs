import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

const SUB_DATA = [
  {
    home: 'AFC Leopards', away: 'Bandari FC',
    subs: [
      { minute: 57, side: 'home', off: 'Ronald Babeto Shichenje', on: 'Aduma Kantech' },
      { minute: 67, side: 'home', off: 'Teddy Lwangu', on: 'Kelly Okeyo Madala' },
      { minute: 77, side: 'home', off: 'Tyson Otieno', on: 'Eric Maaman Futecho' },
      { minute: 82, side: 'home', off: 'Samuel Kinyenjo', on: 'Elvis Masaki Kiragu' },
      { minute: 57, side: 'away', off: 'Darius Mwanambo', on: 'Alex Kipruto' },
      { minute: 67, side: 'away', off: 'William Wadri', on: 'James Izocilidi' },
      { minute: 74, side: 'away', off: 'Abdallah Hassan', on: 'Amin Ngoha' },
      { minute: 82, side: 'away', off: 'Lawrence Ouma', on: 'Said Yunis' }
    ]
  },
  {
    home: 'Mombasa United', away: 'Kakamega Homeboyz',
    subs: [
      { minute: 46, side: 'home', off: 'Shaun Tune', on: 'Adenyi Maghadamu' },
      { minute: 56, side: 'home', off: 'Adenyi Maghadamu', on: 'Nelson Dieto Amanga' },
      { minute: 66, side: 'home', off: 'Chrisian Marambo Labado', on: 'Brian Ochiambo' },
      { minute: 76, side: 'home', off: 'Barrack Obama Otieno', on: 'Lazarus Ochiambo' },
      { minute: 82, side: 'home', off: 'Jackson Wazoe', on: 'Rashid Athman Mayo' },
      { minute: 47, side: 'away', off: 'Boniface Omondi', on: 'Samuel Odaro' },
      { minute: 66, side: 'away', off: 'Lennox Katiaki Rimani', on: 'Rodgers Otieno' },
      { minute: 67, side: 'away', off: 'Timothy Lumasi Nydaya', on: 'Boniface Sydanto' },
      { minute: 87, side: 'away', off: 'Charles Saramu Momanyi', on: 'Rodgers Ouma' }
    ]
  },
  {
    home: 'Gor Mahia', away: "Murang'a Seal",
    subs: [
      { minute: 60, side: 'home', off: 'Alpha Onyango', on: 'Austine Odhiambo' },
      { minute: 60, side: 'home', off: 'Musa Shariff', on: 'Frank Odhiambo' },
      { minute: 65, side: 'home', off: 'Jackson Owino', on: 'Alpha Onyango' },
      { minute: 63, side: 'away', off: 'Thadeus Kitema', on: 'Michael Owen' },
      { minute: 65, side: 'away', off: 'Gideon Onyoni', on: 'Joseph Lepage' },
      { minute: 72, side: 'away', off: 'Michael Ochieng', on: 'Valen Mata' },
      { minute: 88, side: 'away', off: 'Aliy Yusuf', on: 'Brian Omondi' }
    ]
  },
  {
    home: 'Ulinzi Stars', away: 'Tusker FC',
    subs: [
      { minute: 54, side: 'home', off: 'Jacob Onyango', on: 'Maxwell Otieno Oryango' },
      { minute: 54, side: 'home', off: 'Joseph Mwangi Muindi', on: 'Adrian Oloo' },
      { minute: 57, side: 'home', off: 'Shamai Shambi', on: 'Joseph Ochang' },
      { minute: 79, side: 'home', off: 'Bill Ochieng', on: 'Teddy Dok' },
      { minute: 81, side: 'home', off: 'Stephen Nyongesa Muramgo', on: 'Lawrence Odago' },
      { minute: 57, side: 'away', off: 'Stephen Ochieno Omondi', on: 'Abdoulie Joof' },
      { minute: 73, side: 'away', off: 'John Otieno', on: 'Thomas Omenda Tela' },
      { minute: 77, side: 'away', off: 'Alvin Mang-eni', on: 'Victor Mbonna Chikwereka' },
      { minute: 88, side: 'away', off: 'Ian Simiyu', on: 'Stephen Oryang' }
    ]
  },
  {
    home: 'Nairobi United FC', away: 'KCB FC',
    subs: [
      { minute: 60, side: 'home', off: 'Michael Kiamoro', on: 'Dennis Odhiambo Ochieng' },
      { minute: 72, side: 'home', off: 'Mutua Kitua', on: 'Geoffrey Onyango' },
      { minute: 73, side: 'home', off: 'Ovela Ochieng', on: 'Charles Mbusi Wabala' },
      { minute: 80, side: 'home', off: 'Mark Kithome', on: 'Godfrey Onyango' },
      { minute: 89, side: 'home', off: 'Joseph Seremba', on: 'Kevin Okumu' },
      { minute: 72, side: 'away', off: 'Frank Ndyamanyana', on: 'Evans Ochieng Mola' },
      { minute: 72, side: 'away', off: 'Isaac Kiowenda', on: 'Paul Kinyanjui' },
      { minute: 80, side: 'away', off: 'Richard Omondi', on: 'Fortune Oluoch' },
      { minute: 84, side: 'away', off: 'Humphrey Mieno', on: 'Godfrey Ojianga' },
      { minute: 89, side: 'away', off: 'Faraj Samuel Temadayo', on: 'Talib Hamisi Abas' }
    ]
  },
  {
    home: 'Migori Youth', away: 'Kenya Police FC',
    subs: [
      { minute: 47, side: 'home', off: 'Fredrick Odhiambo Oigo', on: 'Elly Awno Owande' },
      { minute: 47, side: 'home', off: 'Christopher Kokal', on: 'Nehemiah Onchiri' },
      { minute: 62, side: 'home', off: 'Michael Isabwa', on: 'Dennis Mugo Ogutu' },
      { minute: 62, side: 'home', off: 'Fredrick Simiyu', on: 'John Juma Ogada' },
      { minute: 72, side: 'home', off: 'Philemon Nyakwaka', on: 'Clinton Okoth' },
      { minute: 60, side: 'away', off: 'Samuel Bounah Quansah', on: 'Eston Esiye' },
      { minute: 73, side: 'away', off: 'Victor Akwanyi', on: 'Bronson Sserumira' },
      { minute: 81, side: 'away', off: 'Hernest Malonga', on: 'Elvis Rupia' },
      { minute: 85, side: 'away', off: 'Clinton Okeyo Kiragu', on: 'Yves Junior Koutiama' },
      { minute: 88, side: 'away', off: 'Edward Omondi', on: 'Albert Otieno' }
    ]
  },
  {
    home: '3K', away: 'Mara Sugar',
    subs: [
      { minute: 69, side: 'home', off: 'Ronald Kadona Kalume', on: 'Michael Amwayi' },
      { minute: 69, side: 'home', off: 'Benard Ng\'etch', on: 'Nelly Mose Kihihi' },
      { minute: 72, side: 'home', off: 'Oscar Jama', on: 'Newton Javan Njao' },
      { minute: 72, side: 'home', off: 'Amir Nuhu', on: 'Dennis Barasa' },
      { minute: 73, side: 'home', off: 'Alex Mwolimu', on: 'Victor Mateve' },
      { minute: 75, side: 'home', off: 'Samuel Wamwaya', on: 'Eugene Atiya' },
      { minute: 52, side: 'away', off: 'Victor Ngume', on: 'Ianel Wafola' },
      { minute: 67, side: 'away', off: 'Godrick Kaduka', on: 'David Omondi' },
      { minute: 72, side: 'away', off: 'David Omondi', on: 'Joseph Okwenda' },
      { minute: 88, side: 'away', off: 'Alex Imbusia', on: 'Lameck Imaya' }
    ]
  },
  {
    home: 'Posta Rangers', away: 'Shabana',
    subs: [
      { minute: 62, side: 'home', off: 'Oliver Maloba', on: 'Rodgers Wasega' },
      { minute: 62, side: 'home', off: 'Brian Ochieng Ouma', on: 'Isaak Otieno' },
      { minute: 74, side: 'home', off: 'Mark Shaban', on: 'Brian Yakhama' },
      { minute: 74, side: 'home', off: 'Elvis Noor', on: 'Vincent Wasambo' },
      { minute: 64, side: 'away', off: 'Kevin Omondi', on: 'Derrick Otieno' },
      { minute: 68, side: 'away', off: 'Derrick Otanga', on: 'Ali Hafiz Hassan' },
      { minute: 76, side: 'away', off: 'Sigmunn Maina', on: 'Dennis Oalo' },
      { minute: 87, side: 'away', off: 'Ali Hafiz Hassan', on: 'Brian Michira' }
    ]
  },
  {
    home: 'Mathare United FC', away: 'APS Bomet',
    subs: [
      { minute: 45, side: 'home', off: 'Ian Omondi', on: 'Hillary Kiprotich' },
      { minute: 45, side: 'home', off: 'Victor Ochami Ouma', on: 'Isaac Omweri' },
      { minute: 81, side: 'home', off: 'Eli Asikele', on: 'Patrick Asango' },
      { minute: 83, side: 'home', off: 'David Sirovya', on: 'Harrison Amarembe' },
      { minute: 84, side: 'home', off: 'Bilal Ahmed', on: 'Omar Ochieng' },
      { minute: 62, side: 'away', off: 'Cosmas Abuta', on: 'Francis Omondi' },
      { minute: 79, side: 'away', off: 'Edward Mwasebe', on: 'Benard Mwangemi' },
      { minute: 79, side: 'away', off: 'Evans Bunyanga', on: 'Rodgers Kipkemoi' },
      { minute: 89, side: 'away', off: 'Maxwell Ruhusa', on: 'Sydney Ochieng Walungo' }
    ]
  }
]

const cleanName = (s) => String(s || '').trim().toLowerCase().replace(/[^a-z0-9 ]/g, '')

async function main() {
  console.log(APPLY ? '=== APPLYING KPL GW1 SUBS ===\n' : '=== DRY RUN (add --apply to write) ===\n')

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
          offPlayer = { id: -1, name: sub.off } // Dummy for dry run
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