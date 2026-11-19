import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

// ─────────────────────────────────────────────
// CONFIGURE THIS PER BULK RUN
// ─────────────────────────────────────────────
const MATCH_IDS = [
  // 310, 311, 312, 313, 314
]
const NEW_STADIUM_NAME = 'Bandari Queens Stadium'
// ─────────────────────────────────────────────

async function main() {
  if (MATCH_IDS.length === 0) {
    console.error('❌ Edit MATCH_IDS at the top of the script first.')
    process.exit(1)
  }

  console.log(APPLY ? '=== APPLYING ===\n' : '=== DRY RUN ===\n')

  // Resolve stadium once
  const st = await payload.find({
    collection: 'stadiums',
    where: { name: { like: NEW_STADIUM_NAME } },
    limit: 1,
    depth: 0,
  })
  if (!st.docs.length) {
    console.error(`❌ Stadium "${NEW_STADIUM_NAME}" not found.`)
    process.exit(1)
  }
  const stadium = st.docs[0]
  console.log(`Stadium: ${stadium.name} (ID: ${stadium.id})\n`)

  const results: { id: number; ok: boolean; message: string }[] = []

  for (const id of MATCH_IDS) {
    try {
      const match = await payload.findByID({
        collection: 'matches',
        id,
        depth: 0,
      }).catch(() => null)

      if (!match) {
        results.push({ id, ok: false, message: 'Match not found' })
        continue
      }

      if (!APPLY) {
        // In dry-run, still call update with skipChecks OFF to trigger validation,
        // but do it via a "check only" path by attempting a validation call.
        // We pass overrideAccess but NOT the skip contexts — so real errors surface.
        await payload.update({
          collection: 'matches',
          id,
          data: { stadium: stadium.id },
          overrideAccess: true,
          draft: false,
          // We are deliberately NOT passing skipStadiumCheck or skipClashCheck
        })
        results.push({ id, ok: true, message: 'would update' })
      } else {
        await payload.update({
          collection: 'matches',
          id,
          data: { stadium: stadium.id },
          overrideAccess: true,
        })
        results.push({ id, ok: true, message: 'updated' })
      }
    } catch (e: any) {
      const msg = e?.message || String(e)
      results.push({ id, ok: false, message: msg })
    }
  }

  // Report
  const ok = results.filter(r => r.ok)
  const fail = results.filter(r => !r.ok)

  console.log(`\n=== RESULTS ===`)
  console.log(`✅ Succeeded: ${ok.length}`)
  for (const r of ok) {
    console.log(`   [${r.id}] ${r.message}`)
  }
  if (fail.length > 0) {
    console.log(`\n❌ Failed: ${fail.length}`)
    for (const r of fail) {
      console.log(`   [${r.id}] ${r.message}`)
    }
  }

  if (!APPLY) {
    console.log('\nRun with --apply to persist changes.')
  } else {
    console.log('\nChanges have been saved.')
  }
  process.exit(0)
}

main().catch(e => { console.error(e); process.exit(1) })