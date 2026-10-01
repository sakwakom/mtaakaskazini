
import { getPayloadClient } from '@/lib/articles'

export async function AdSlot({ slot, className = '' }: { slot: string; className?: string }) {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()

  const { docs } = await payload.find({
    collection: 'ads',
    where: {
      and: [
        { slot: { equals: slot } },
        { active: { equals: true } },
        { or: [{ startDate: { exists: false } }, { startDate: { less_than_equal: now } }] },
        { or: [{ endDate: { exists: false } }, { endDate: { greater_than_equal: now } }] },
      ],
    },
    limit: 10,
    depth: 1,
  })

  if (docs.length === 0) return null
  const ad = docs[Math.floor(Math.random() * docs.length)] // rotate if several
  const img = typeof ad.image === 'object' && ad.image ? ad.image.url : null
  if (!img) return null

  return (
    <aside className={`my-6 ${className}`} aria-label="Advertisement">
      <p className="kicker mb-1 text-center text-neutral-400">Advertisement</p>
      <a href={ad.url} target="_blank" rel="sponsored noopener noreferrer">
        <img src={img} alt={ad.alt || ad.name} className="mx-auto max-w-full" />
      </a>
    </aside>
  )
}