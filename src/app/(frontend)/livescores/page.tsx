import Link from 'next/link'
import { Livescore } from '@/components/Livescore'
import { getPayloadClient } from '@/lib/articles'
import { shiftDate, todayNairobi } from '@/lib/livescore'

export const dynamic = 'force-dynamic'

export default async function LivescoresPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; sport?: string }>
}) {
  const sp = await searchParams
  const today = todayNairobi()
  const date = sp.date && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today
  const sport = sp.sport || undefined

  const payload = await getPayloadClient()
  const sports = await payload.find({ collection: 'sports', limit: 50, sort: 'name', depth: 0 })

  const href = (d: string, s?: string) => `/livescores?date=${d}${s ? `&sport=${s}` : ''}`
  const pill = (active: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${active ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-4 border-b border-ink pb-3 text-5xl md:text-6xl">Livescores</h1>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link href={href(date)} className={pill(!sport)}>
          All sports
        </Link>
        {sports.docs.map((s) => (
          <Link key={s.id} href={href(date, s.slug)} className={pill(sport === s.slug)}>
            {s.name}
          </Link>
        ))}
      </div>

      <div className="mb-6 flex items-center justify-between">
        <Link
          href={href(shiftDate(date, -1), sport)}
          className="kicker border border-ink px-3 py-2"
        >
          ← Prev
        </Link>
        <span className="kicker">{date === today ? 'Today' : date}</span>
        <Link href={href(shiftDate(date, 1), sport)} className="kicker border border-ink px-3 py-2">
          Next →
        </Link>
      </div>

      <Livescore date={date} sport={sport} title="Matches" showAllLink={false} />
    </div>
  )
}
