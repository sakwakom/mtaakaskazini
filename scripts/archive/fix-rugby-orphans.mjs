import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const payload = await getPayload({ config })

async function run() {
  console.log('Fixing missing rugby team links...')
  
  // 1. Link Kabras RFC to their stadium
  const kabrasRes = await payload.find({ collection: 'teams', where: { name: { equals: 'Kabras RFC' } } })
  const kabras = kabrasRes.docs[0]
  const stadiumRes = await payload.find({ collection: 'stadiums', where: { name: { equals: 'Kakamega ASK Showground (Bull Ring)' } } })
  const kakamega = stadiumRes.docs[0]

  if (kabras && kakamega) {
    const current = (kakamega.homeTeams || []).map(x => typeof x === 'object' ? x.id : x)
    if (!current.includes(kabras.id)) {
      await payload.update({
        collection: 'stadiums', id: kakamega.id,
        data: { homeTeams: [...current, kabras.id] },
        overrideAccess: true, context: { skipHooks: true }
      })
      console.log('✅ Linked: Kabras RFC -> Kakamega ASK Showground (Bull Ring)')
    } else {
      console.log('⏭️ Already linked: Kabras RFC')
    }
  } else {
    console.log('⚠️ Could not find Kabras RFC or Kakamega ASK Showground')
  }

  // 2. Create and Link Mwamba RFC (since it was missing)
  const mwambaRes = await payload.find({ collection: 'teams', where: { name: { equals: 'Mwamba RFC' } } })
  let mwamba = mwambaRes.docs[0]
  
  if (!mwamba) {
    const sportRes = await payload.find({ collection: 'sports', where: { name: { like: 'Rugby' } } })
    const sportId = sportRes.docs[0]?.id
    
    mwamba = await payload.create({
      collection: 'teams',
      data: { name: 'Mwamba RFC', gender: 'men', county: 'Nairobi', country: 'Kenya', sport: sportId, active: true },
      overrideAccess: true, context: { skipHooks: true }
    })
    console.log('✅ Created: Mwamba RFC')
  }

  const goanRes = await payload.find({ collection: 'stadiums', where: { name: { equals: 'Goan Institute' } } })
  const goan = goanRes.docs[0]

  if (mwamba && goan) {
    const current = (goan.homeTeams || []).map(x => typeof x === 'object' ? x.id : x)
    if (!current.includes(mwamba.id)) {
      await payload.update({
        collection: 'stadiums', id: goan.id,
        data: { homeTeams: [...current, mwamba.id] },
        overrideAccess: true, context: { skipHooks: true }
      })
      console.log('✅ Linked: Mwamba RFC -> Goan Institute')
    } else {
      console.log('⏭️ Already linked: Mwamba RFC')
    }
  }

  process.exit(0)
}

run()
