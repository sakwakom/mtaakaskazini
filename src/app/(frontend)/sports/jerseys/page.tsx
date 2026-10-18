/**
 * sports/jerseys/page.tsx
 * /sports/jerseys: a catalogue of kits with photo, club, brand and prices. Filters (all optional):
 * brand, type (replica, fan jersey or kids, taken from the prices filled in) and club search.
 * Prices show as KES with commas; "Where to buy" appears when a link was given.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { safeHttp } from '@/lib/events'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Jerseys',
  description: 'Club jerseys: replica, fan and kids prices and where to buy.',
  path: '/sports/jerseys',
})

const TYPES = [
  ['replica', 'Replica', 'replicaPrice'],
  ['fan', 'Fan jersey', 'fanPrice'],
  ['kids', 'Kids', 'kidsPrice'],
] as const
const sel = 'w-full border border-ink p-2 text-sm'

export default async function JerseysPage({
  searchParams,
}: {
  searchParams: Promise<{ brand?: string; type?: string; q?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const brands = (
    await payload.find({ collection: 'jersey-brands', sort: 'name', limit: 200, depth: 0 })
  ).docs as any[]

  const brand = brands.find((b) => String(b.id) === sp.brand)
  const type = TYPES.find(([k]) => k === sp.type)
  const q = (sp.q ?? '').trim().slice(0, 60)
  const and: Where[] = [{ active: { not_equals: false } }]
  if (brand) and.push({ brand: { equals: brand.id } })
  if (type) and.push({ [type[2]]: { exists: true } })
  if (q) and.push({ club: { like: q } })

  const jerseys = (
    await payload.find({ collection: 'jerseys', where: { and }, sort: 'club', limit: 60, depth: 1 })
  ).docs as any[]

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Jerseys</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Club kits with replica, fan and kids prices, and where to buy them.
      </p>

      <form action="/sports/jerseys" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <input name="q" defaultValue={q} placeholder="Search club" className={sel} />
        <select name="brand" defaultValue={brand?.id ?? ''} className={sel} aria-label="Brand">
          <option value="">All brands</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        <select name="type" defaultValue={type?.[0] ?? ''} className={sel} aria-label="Type">
          <option value="">All types</option>
          {TYPES.map(([k, l]) => (
            <option key={k} value={k}>
              {l}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {(q || brand || type) && (
            <Link href="/sports/jerseys" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {jerseys.length === 0 ? (
        <p className="kicker">No jerseys match.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {jerseys.map((j) => {
            const img = typeof j.image === 'object' && j.image ? j.image.url : null
            const buy = safeHttp(j.buyUrl)
            return (
              <article key={j.id} className="border border-rule p-3">
                {img && (
                  <img
                    src={img}
                    alt={`${j.club} ${j.kit ?? ''} jersey`.trim()}
                    className="mb-3 aspect-square w-full object-contain"
                  />
                )}
                <p className="kicker text-neutral-500">
                  {typeof j.brand === 'object' && j.brand ? j.brand.name : ''}
                  {j.season ? ` · ${j.season}` : ''}
                </p>
                <h2 className="headline text-2xl">
                  {j.club}
                  {j.kit ? ` ${j.kit}` : ''}
                </h2>
                <ul className="mt-2 text-sm">
                  {TYPES.filter(([, , f]) => j[f] != null).map(([k, l, f]) => (
                    <li key={k} className="flex justify-between border-b border-rule py-1">
                      <span>{l}</span>
                      <strong>{kesText(j[f])}</strong>
                    </li>
                  ))}
                </ul>
                {buy && (
                  <a
                    href={buy}
                    target="_blank"
                    rel="nofollow sponsored noopener noreferrer"
                    className="kicker mt-3 inline-block border border-ink px-3 py-2 hover:bg-ink hover:text-white"
                  >
                    Where to buy
                  </a>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
