
import { getPayloadClient } from '@/lib/articles'

export async function OfferTicker() {
  const payload = await getPayloadClient()
  const now = new Date().toISOString()

  const { docs } = await payload.find({
    collection: 'offers',
    where: {
      and: [
        { active: { equals: true } },
        { or: [{ expiresAt: { exists: false } }, { expiresAt: { greater_than_equal: now } }] },
      ],
    },
    sort: '-createdAt',
    limit: 8,
  })
  if (docs.length === 0) return null

  return (
    <details className="group border-b border-rule bg-neutral-50">
      <summary className="kicker mx-auto flex max-w-[1400px] cursor-pointer list-none items-center justify-between px-4 py-2 md:px-8 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="text-accent">Offers</span> · {docs[0].text}
        </span>
        <span className="transition group-open:rotate-180">▾</span>
      </summary>
      <ul className="mx-auto max-w-[1400px] space-y-2 px-4 pb-3 md:px-8">
        {docs.map((o) => (
          <li key={o.id} className="text-sm">
            {o.url ? (
              <a href={o.url} target="_blank" rel="sponsored noopener noreferrer" className="underline">
                {o.text}
              </a>
            ) : (
              o.text
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}