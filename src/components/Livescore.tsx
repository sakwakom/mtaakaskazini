/**
 * Livescore.tsx
 * The livescore block for a day (or a sport). Each match is centred, with each team on its own
 * line: a logo slot, a bold team name and the score. A small gap separates the two teams. The
 * status line shows the minute while live, the kickoff time before, and Full time afterwards.
 * The block refreshes every minute only while something is live or about to start.
 */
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

function Logo({ src, name }: { src: string | null; name: string }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center">
      {src ? (
        <img src={src} alt="" className="h-6 w-6 object-contain" />
      ) : (
        <span aria-hidden="true" className="kicker text-neutral-400">
          {name.slice(0, 1)}
        </span>
      )}
    </span>
  )
}

function TeamLine({ name, logo, score }: { name: string; logo: string | null; score: string }) {
  return (
    <div className="flex items-center justify-center gap-2">
      <Logo src={logo} name={name} />
      <span className="min-w-0 flex-1 truncate text-right font-bold">{name}</span>
      <strong className="w-6 shrink-0 text-center">{score}</strong>
    </div>
  )
}

function Row({ m }: { m: MatchRow }) {
  const showScore = !['scheduled', 'postponed'].includes(m.status) || m.homeScore !== null
  return (
    <div className="border-b border-rule py-3 text-sm">
      <div className="mx-auto max-w-xs">
        <TeamLine
          name={m.home}
          logo={m.homeLogo}
          score={showScore ? String(m.homeScore ?? 0) : ''}
        />
        <div className="h-2" aria-hidden="true" />
        <TeamLine
          name={m.away}
          logo={m.awayLogo}
          score={showScore ? String(m.awayScore ?? 0) : ''}
        />
      </div>
      <p className="kicker mt-2 text-center text-neutral-500">
        <StatusLabel m={m} />
        {m.round ? ` · ${m.round}` : ''}
        {m.note ? ` · ${m.note}` : ''}
      </p>
      {m.gate && <p className="kicker text-center text-neutral-400">{m.gate}</p>}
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
            <p className="kicker border-b border-ink pb-1 text-center">{name}</p>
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
