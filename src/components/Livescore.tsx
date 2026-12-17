/**
 * Livescore.tsx
 * Pacer Dark Theme.
 */
import Link from 'next/link'
import { getMatchesForDate, todayNairobi, type MatchRow } from '@/lib/livescore'
import { BuyTicketButton } from './BuyTicketButton'
import { LiveRefresh } from './LiveRefresh'

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Nairobi',
  })

function StatusLabel({ m }: { m: MatchRow }) {
  if (m.status === 'live') return <span className="text-red-500">● {m.minute || 'LIVE'}</span>
  if (m.status === 'halftime') return <span className="text-red-500">● {m.minute || 'HT'}</span>
  if (m.status === 'finished') return <span className="text-white/40">Full time</span>
  if (m.status === 'postponed') return <span className="text-white/40">Postponed</span>
  return <span className="text-[#83c68e]">{clock(m.kickoff)}</span>
}

function Logo({ src, name }: { src: string | null; name: string }) {
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center">
      {src ? (
        <img src={src} alt="" className="h-6 w-6 object-contain" />
      ) : (
        <span aria-hidden="true" className="font-mono text-[10px] text-white/40">
          {name.slice(0, 1)}
        </span>
      )}
    </span>
  )
}

function TeamLine({ name, logo, score }: { name: string; logo: string | null; score: string }) {
  return (
    <div className="flex items-center justify-center gap-3">
      <Logo src={logo} name={name} />
      <span className="min-w-0 flex-1 truncate text-right font-semibold text-white">{name}</span>
      <strong className="w-6 shrink-0 text-center font-mono text-[14px] text-[#83c68e]">
        {score}
      </strong>
    </div>
  )
}

function Row({ m }: { m: MatchRow }) {
  const showScore = !['scheduled', 'postponed'].includes(m.status) || m.homeScore !== null
  return (
    <div className="ki-card border-b border-dotted border-white/10 py-4 text-[13px] transition-colors hover:bg-accent/10 motion-reduce:transition-none">
      <p className="font-mono text-[10px] uppercase tracking-widest mb-3 text-center text-white/40">
        {m.round ? `${m.round} · ` : ''}
        {shortDate(m.kickoff)}
      </p>
      <Link href={`/match/${m.id}`} className="ki-card-main mx-auto block max-w-xs">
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
      </Link>
      {(m.derby || m.relegation) && (
        <p className="font-mono text-[10px] uppercase tracking-widest mt-2 text-center text-[#83c68e]">
          {[m.derby && 'Derby', m.relegation && 'Relegation battle'].filter(Boolean).join(' · ')}
        </p>
      )}
      <p className="font-mono text-[10px] uppercase tracking-widest mt-2 text-center">
        <StatusLabel m={m} />
        {m.note ? <span className="text-white/40"> · {m.note}</span> : ''}
      </p>
      {m.gate && (
        <p className="font-mono text-[10px] uppercase tracking-widest text-center text-white/30 mt-1">
          {m.gate}
        </p>
      )}
      {m.offers.map((o) => (
        <p
          key={o}
          className="font-mono text-[10px] uppercase tracking-widest text-center text-[#83c68e] mt-1"
        >
          {o}
        </p>
      ))}
      {m.fixtureNote && (
        <p className="mt-2 text-center font-mono text-[11px] text-white/40">{m.fixtureNote}</p>
      )}
      {m.ticket && (
        <div className="mt-3 flex justify-center">
          <BuyTicketButton
            matchId={m.id}
            ticket={m.ticket}
            source="livescores"
            name={`${m.home} v ${m.away}`}
          />
        </div>
      )}
    </div>
  )
}

export async function Livescore({
  date,
  sport,
  scroll = false,
  title = 'Livescore',
  showAllLink = true,
  list,
}: {
  list?: 'main' | 'other'
  date?: string
  sport?: string
  scroll?: boolean
  title?: string
  showAllLink?: boolean
}) {
  const day = date ?? todayNairobi()
  const matches = await getMatchesForDate(day, sport, list)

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
    <aside className="min-w-0 text-white">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dotted border-white/15 pb-2">
        <h3 className="font-mono text-[11px] uppercase tracking-widest bg-[#83c68e] text-[#101a14] px-2 py-1 font-bold">
          {title}
        </h3>
        {showAllLink && (
          <Link
            href="/livescores"
            className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e] hover:underline"
          >
            All scores →
          </Link>
        )}
      </div>
      <div className={scroll ? 'max-h-[480px] overflow-y-auto pr-2' : ''}>
        {matches.length === 0 && (
          <p className="font-mono text-[12px] uppercase text-white/40">
            {day === todayNairobi() ? 'No matches today.' : 'No matches on this day.'}
          </p>
        )}
        {Object.entries(groups).map(([name, list]) => (
          <section key={name} className="mb-6">
            <p className="font-mono text-[10px] uppercase tracking-widest border-b border-dotted border-white/15 pb-2 text-center text-[#83c68e] mb-2">
              {name}
            </p>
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
