/**
 * SportsSidebar.tsx (server component)
 * The left sidebar of /sports: the next set of matches (the next match day, even if it is not today),
 * the most recent results, and the top 5 of the Kenya Premier League and the Women Premier League.
 * LeagueTop5 is also used on the Analyst home. Competition names are matched by the two patterns
 * below, using the latest season found.
 */
import Link from 'next/link'
import { leagueTop5, nextMatches, type Side } from '@/lib/sportsSide'

export const KPL = /^kenya premier league/i
export const WPL = /women'?s? premier league/i

const clock = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const shortDay = (d: string) =>
  new Date(`${d}T12:00:00+03:00`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'Africa/Nairobi',
  })
const box = { background: 'var(--ki-surface-field)', borderColor: 'var(--ki-border)' } as const

function Box({
  title,
  href,
  hint,
  children,
}: {
  title: string
  href?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="mb-5 rounded-md border p-3" style={box}>
      <div className="mb-2 flex items-baseline justify-between gap-2 border-b border-rule pb-1">
        <h2 className="kicker">{title}</h2>
        {href && (
          <Link href={href} className="kicker text-accent hover:underline">
            All &rarr;
          </Link>
        )}
      </div>
      {hint && <p className="kicker mb-2 text-neutral-500">{hint}</p>}
      {children}
    </section>
  )
}

function Row({ m, results }: { m: Side; results?: boolean }) {
  const score = m.homeScore != null && m.awayScore != null
  return (
    <li className="border-b border-rule py-2 text-sm last:border-0">
      <Link href={`/livescores?date=${m.day}`} className="block hover:underline">
        <span className="kicker block truncate text-neutral-500">
          {m.competition}
          {results ? ` · ${shortDay(m.day)}` : ''}
        </span>
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-bold">
            {m.home} v {m.away}
          </span>
          <span className={`shrink-0 tabular-nums ${m.live ? 'text-red-600' : ''}`}>
            {m.live ? '● LIVE' : score ? `${m.homeScore}-${m.awayScore}` : clock(m.kickoff)}
          </span>
        </span>
      </Link>
    </li>
  )
}

export async function LeagueTop5({ pattern, label }: { pattern: RegExp; label: string }) {
  const t = await leagueTop5(pattern)
  return (
    <Box title={t ? t.name : label} href={t ? `/livescores?c=${t.id}&tab=standings` : undefined}>
      {!t || t.rows.length === 0 ? (
        <p className="kicker text-neutral-500">The table appears when matches have finished.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1 pr-2">#</th>
                <th className="py-1 pr-2">Team</th>
                <th className="py-1 pr-2 text-right">P</th>
                <th className="py-1 pr-2 text-right">GD</th>
                <th className="py-1 text-right">Pts</th>
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r, i) => (
                <tr key={r.team} className="border-b border-rule">
                  <td className="py-1 pr-2">{i + 1}</td>
                  <td className="max-w-[9rem] truncate py-1 pr-2 font-bold">{r.team}</td>
                  <td className="py-1 pr-2 text-right">{r.played}</td>
                  <td className="py-1 pr-2 text-right">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                  <td className="py-1 text-right font-bold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Box>
  )
}

export async function SportsSidebar() {
  const next = await nextMatches(8)
  return (
    <div>
      <Box
        title="Next matches"
        href={next ? `/livescores?date=${next.day}` : '/livescores'}
        hint={next ? shortDay(next.day) : undefined}
      >
        {!next ? (
          <p className="kicker text-neutral-500">No upcoming matches yet.</p>
        ) : (
          <>
            <ul>
              {next.rows.map((m) => (
                <Row key={m.id} m={m} />
              ))}
            </ul>
            {next.more > 0 && (
              <Link
                href={`/livescores?date=${next.day}`}
                className="kicker mt-1 block text-accent hover:underline"
              >
                +{next.more} more
              </Link>
            )}
          </>
        )}
      </Box>
      <LeagueTop5 pattern={KPL} label="Kenya Premier League" />
      <LeagueTop5 pattern={WPL} label="Women Premier League" />
    </div>
  )
}
