/**
 * cron/seed-injury-types/route.ts
 * One-off: adds the common injury types to the list (existing ones are skipped). Protected by
 * CRON_SECRET. Delete this file afterwards.
 */
import { getPayloadClient } from '@/lib/articles'

export const dynamic = 'force-dynamic'
const TYPES = [
  'Hamstring strain',
  'Groin strain',
  'Calf strain',
  'Quadriceps strain',
  'Hip flexor strain',
  'Back strain',
  'Ankle sprain',
  'Knee ligament (ACL)',
  'Knee ligament (MCL)',
  'Meniscus tear',
  'Achilles tendon injury',
  'Thigh contusion',
  'Concussion',
  'Shoulder dislocation',
  'Broken collarbone',
  'Broken leg',
  'Broken foot',
  'Metatarsal fracture',
  'Broken arm or wrist',
  'Rib injury',
  'Facial fracture',
  'Illness',
  'Muscle fatigue',
  'Other injury',
]

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`)
    return new Response('Unauthorized', { status: 401 })
  const payload = await getPayloadClient()
  const have = new Set(
    (
      (
        await payload.find({
          collection: 'injury-types',
          limit: 500,
          depth: 0,
          pagination: false,
          overrideAccess: true,
        })
      ).docs as any[]
    ).map((d) => String(d.name).toLowerCase()),
  )
  const created: string[] = []
  for (const name of TYPES)
    if (!have.has(name.toLowerCase())) {
      await payload.create({
        collection: 'injury-types',
        data: { name } as any,
        overrideAccess: true,
      })
      created.push(name)
    }
  return Response.json({ created, skipped: TYPES.length - created.length })
}
