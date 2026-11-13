import 'dotenv/config'
import { getPayload } from 'payload'
import config from '../../src/payload.config.ts'

const APPLY = process.argv.includes('--apply')
const payload = await getPayload({ config })

async function main() {
  console.log(APPLY ? '=== FIXING POSITIONS (APPLY) ===\n' : '=== AUDITING POSITIONS (DRY RUN) ===\n')
  console.log('Add --apply to make changes.\n')

  const lineupsRes = await payload.find({
    collection: 'lineups',
    limit: 2000,
    depth: 2,
  })

  let gkForcedFix = 0
  let outfieldGkFix = 0

  for (const l of lineupsRes.docs) {
    const matchLabel = typeof l.match === 'object' ? `${l.match.home} vs ${l.match.away}` : `Match ${l.match}`
    const sideLabel = l.side === 'home' ? 'Home' : 'Away'

    // 1. Check the Goalkeeper slot
    const gk = l.goalkeeper
    if (gk && typeof gk === 'object') {
      if (gk.position !== 'GK') {
        console.log(`[GOALKEEPER SLOT] ${matchLabel} (${sideLabel}): ${gk.name} is playing GK but squad position is "${gk.position || 'blank'}"`)
        gkForcedFix++
        if (APPLY) {
          try {
            await payload.update({
              collection: 'squad-players',
              id: gk.id,
              data: { position: 'GK' },
              context: { skipHooks: true }
            })
            console.log(`  ✅ Updated ${gk.name} position to GK`)
          } catch (e) {
            console.log(`  ❌ Failed to update ${gk.name}: ${e.message}`)
          }
        }
      }
    }

    // 2. Check the Outfield Starters
    const starters = l.starting || []
    for (const row of starters) {
      const p = row.player
      if (p && typeof p === 'object') {
        if (p.position === 'GK') {
          console.log(`[OUTFIELD STARTER] ${matchLabel} (${sideLabel}): ${p.name} is in starting XI but squad position is "GK"`)
          outfieldGkFix++
          if (APPLY) {
            try {
              await payload.update({
                collection: 'squad-players',
                id: p.id,
                data: { position: 'CB' }, // Defaulting to CB for outfield
                context: { skipHooks: true }
              })
              console.log(`  ✅ Updated ${p.name} position to CB`)
            } catch (e) {
              console.log(`  ❌ Failed to update ${p.name}: ${e.message}`)
            }
          }
        }
      }
    }
  }

  console.log('\n=== SUMMARY ===')
  console.log(`Forced Goalkeepers found: ${gkForcedFix}`)
  console.log(`Goalkeepers in Outfield found: ${outfieldGkFix}`)
  
  if (!APPLY && (gkForcedFix > 0 || outfieldGkFix > 0)) {
    console.log('\nRun the script with --apply to fix these squad positions.')
  }
}
main().catch(e => { console.error(e); process.exit(1) })