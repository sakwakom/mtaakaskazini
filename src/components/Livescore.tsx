import Link from 'next/link'
import { getMatchesForDate, todayNairobi, type MatchRow } from '@/lib/livescore'
import { LiveRefresh } from './LiveRefresh'

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

function StatusLabel({ m }: { m: MatchRow }) {
  if (m.status === 'live') return <span className="text-red-600">● {m.minute || 'LIVE'}</span>
  if (m.status === 'halftime') return <span className="text-red-600">● {m.minute || 'HT'}</span>
  if (m.status === 'finished') return <>Full time</>
  if (m.status === 'postponed') return <>Postponed</>
  return <>{clock(m.kickoff)}</>
}

function Row({ m }: { m: MatchRow }) {
  const showScore = !['scheduled', 'postponed'].includes(m.status) || m.homeScore !== null
  return (
    <div className="border-b border-rule py-2 text-sm">
      <div className="flex justify-between gap-2">
        <span className="truncate">{m.home}</span>
        <strong>{showScore ? (m.homeScore ?? 0) : ''}</strong>
      </div>
      <div className="flex justify-between gap-2">
        <span className="truncate">{m.away}</span>
        <strong>{showScore ? (m.awayScore ?? 0) : ''}</strong>
      </div>
      <p className="kicker mt-1 text-neutral-500">
        <StatusLabel m={m} />
        {m.note ? ` · ${m.note}` : ''}
      </p>
      {m.gate && <p className="kicker text-neutral-400">{m.gate}</p>}
    </div>
  )
}

export async function Livescore({
  date,
  sport,
  scroll = false,
  title = 'Livescore',
  showAllLink = true,
}: {
  date?: string
  sport?: string
  scroll?: boolean
  title?: string
  showAllLink?: boolean
}) {
  const day = date ?? todayNairobi()
  const matches = await getMatchesForDate(day, sport)

  const soon = Date.now() + 30 * 60 * 1000
  const needsRefresh =
    day === todayNairobi() &&
    matches.some(
      (m) =>
        ['live', 'halftime'].includes(m.status) ||
        (m.status === 'scheduled' && new Date(m.kickoff).getTime() < soon),
    )

  const groups = matches.reduce<Record<string, MatchRow[]>>((g, m) => {
    const key =
      m.sport && m.sportSlug !== 'football' ? `${m.competition} · ${m.sport}` : m.competition
    ;(g[key] ||= []).push(m)
    return g
  }, {})

  return (
    <aside>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="kicker inline-block bg-ink px-2 py-1 text-white">{title}</h3>
        {showAllLink && (
          <Link href="/livescores" className="kicker hover:underline">
            All scores →
          </Link>
        )}
      </div>
      <div className={scroll ? 'max-h-[480px] overflow-y-auto pr-2' : ''}>
        {matches.length === 0 && <p className="kicker text-neutral-500">No matches today.</p>}
        {Object.entries(groups).map(([name, list]) => (
          <section key={name} className="mb-4">
            <p className="kicker border-b border-ink pb-1">{name}</p>
            {list.map((m) => (
              <Row key={m.id} m={m} />
            ))}
          </section>
        ))}
      </div>
      {needsRefresh && <LiveRefresh seconds={60} />}
    </aside>
  )
}
