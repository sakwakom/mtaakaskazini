/**
 * cleanupSeed.ts - removes matches created by the first seed run (wrong gameweek numbers).
 *   Dry run : npx payload run scripts/cleanupSeed.ts
 *   Apply   : $env:APPLY = '1' ; npx payload run scripts/cleanupSeed.ts ; Remove-Item Env:APPLY
 * Only matches that are: in Eric Shirley Shield / Kenya Cup Women / KRU Championship, created after SINCE,
 * still "scheduled", with no scores. Older matches (e.g. Championship Gameweek 1) are never touched.
 * Change the cut-off with:  $env:SINCE = '2026-11-19T16:16:00+03:00'
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '../src/lib/articles'

const APPLY = process.env.APPLY === '1'
const SINCE = process.env.SINCE ?? '2026-11-19T16:16:00+03:00'
const NAMES = ['Eric Shirley Shield', 'Kenya Cup Women', 'KRU Championship']

async function main() {
  console.log(APPLY ? '*** APPLY MODE ***' : '*** DRY RUN ***', 'since', SINCE)
  const payload: any = await getPayloadClient()
  const comps = await payload.find({
    collection: 'competitions',
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const mine = (comps.docs as any[]).filter((c) => NAMES.includes(c.name))
  const nameOf = new Map<any, string>(mine.map((c) => [c.id, c.name]))
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { competition: { in: mine.map((c) => c.id) } },
        { createdAt: { greater_than: new Date(SINCE).toISOString() } },
        { status: { equals: 'scheduled' } },
        { homeScore: { exists: false } },
        { awayScore: { exists: false } },
      ],
    },
    limit: 2000,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const docs = res.docs as any[]
  const counts = new Map<string, number>()
  for (const m of docs) {
    const k = `${nameOf.get(typeof m.competition === 'object' ? m.competition.id : m.competition)} | ${m.round}`
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  for (const [k, n] of [...counts.entries()].sort()) console.log(`${n}\t${k}`)
  console.log(`\n${docs.length} match(es) ${APPLY ? 'to delete' : 'would be deleted'}.`)
  if (!APPLY) return
  let done = 0
  for (const m of docs) {
    await payload.delete({ collection: 'matches', id: m.id, overrideAccess: true })
    done++
  }
  console.log(`Deleted ${done}.`)
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
