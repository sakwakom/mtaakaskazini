/**
 * seedStreamPlatforms.ts - adds the starting list of streaming platforms. Safe to re-run: a name that
 * already exists is skipped. Run AFTER the stream-platforms migration is applied.
 *   npx payload run scripts/seedStreamPlatforms.ts
 * Websites are left blank where unsure: add them in the admin.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from '../src/lib/articles'

const LIST: [string, string][] = [
  ['YouTube', 'https://www.youtube.com'],
  ['Facebook', 'https://www.facebook.com'],
  ['X (Twitter)', 'https://x.com'],
  ['TikTok', 'https://www.tiktok.com'],
  ['Showmax', 'https://www.showmax.com'],
  ['SuperSport (DStv)', 'https://supersport.com'],
  ['KBC', 'https://www.kbc.co.ke'],
  ['Azam TV', ''],
  ['StarTimes', ''],
]

async function main() {
  const payload: any = await getPayloadClient()
  const have = await payload.find({
    collection: 'stream-platforms',
    limit: 500,
    depth: 0,
    pagination: false,
    overrideAccess: true,
  })
  const names = new Set((have.docs as any[]).map((d) => String(d.name).trim().toLowerCase()))
  let added = 0
  for (const [name, website] of LIST) {
    if (names.has(name.toLowerCase())) {
      console.log(`exists: ${name}`)
      continue
    }
    await payload.create({
      collection: 'stream-platforms',
      data: { name, active: true, ...(website ? { website } : {}) } as any,
      overrideAccess: true,
    })
    console.log(`added: ${name}`)
    added++
  }
  console.log(`${added} added.`)
}
main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
