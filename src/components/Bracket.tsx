/**
 * Bracket.tsx
 * The knockout bracket for a competition: one column per stage (Preliminary round to the Final, with
 * Play-offs before the Semi-finals), the third-place match beside the Final and any unrecognised
 * rounds at the end (league rounds are never shown). Each tie shows both teams and the score, or the
 * kickoff before it is played. A two-legged tie is one box showing the aggregate with its legs below.
 * A shoot-out or kicking competition shows as "(4-3 pens)". A level tie with no shoot-out entered says
 * "winner not entered" and nobody is marked as the winner. The winner is in bold. On phones the
 * columns scroll sideways.
 */
import type { BracketMatch } from '@/lib/bracket'
import { buildBracket } from '@/lib/bracket'

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

function Tie({ m }: { m: BracketMatch }) {
  const twoLegs = (m.legs?.length ?? 0) > 1
  const inPlay = m.status === 'live' || m.status === 'halftime'
  const scored = m.status === 'finished' || inPlay || (twoLegs && m.homeScore != null)
  const side = (name: string, score: number | null, won: boolean, from: string | null) => (
    <div className="flex items-center justify-between gap-2">
      <span className={`min-w-0 truncate ${won ? 'font-bold' : ''}`}>
        {name}
        {!name && from && <span className="kicker text-neutral-500">Winner of {from}</span>}
      </span>
      {scored && <strong className="shrink-0">{score ?? 0}</strong>}
    </div>
  )
  const pens =
    m.pensHome != null && m.pensAway != null && m.pensHome !== m.pensAway
      ? ` (${m.pensHome}-${m.pensAway} pens)`
      : ''
  const label =
    m.status === 'finished'
      ? twoLegs
        ? 'Aggregate'
        : 'Full time'
      : inPlay
        ? 'In play'
        : when(m.kickoff)

  return (
    <div className="border border-rule p-3 text-sm">
      <div className="space-y-1">
        {side(m.home, m.homeScore, m.winner !== null && m.winner === m.home, m.from.home)}
        {side(m.away, m.awayScore, m.winner !== null && m.winner === m.away, m.from.away)}
      </div>
      <p className="kicker mt-2 text-neutral-500">
        {label}
        {pens}
        {m.note ? ` \u00b7 ${m.note}` : ''}
      </p>
      {twoLegs && (
        <ul className="kicker mt-1 space-y-0.5 text-neutral-500">
          {m.legs!.map((l) => (
            <li key={l.id}>
              {l.leg ? `Leg ${l.leg}` : 'Leg'}: {l.home} {l.homeScore ?? '-'}-{l.awayScore ?? '-'}{' '}
              {l.away}
            </li>
          ))}
        </ul>
      )}
      {m.needsWinner && <p className="kicker mt-1 text-neutral-500">Level: winner not entered</p>}
    </div>
  )
}

export function Bracket({ matches }: { matches: any[] }) {
  const b = buildBracket(matches)
  if (!b.hasKnockout && b.other.length === 0) {
    return <p className="kicker text-neutral-500">No knockout rounds yet.</p>
  }

  const columns: { key: string; label: string; list: BracketMatch[] }[] = b.stages.map((s) => ({
    key: s.key as string,
    label: s.label,
    list: s.matches,
  }))
  if (b.third.length) columns.push({ key: 'third', label: 'Third place', list: b.third })
  if (b.other.length) columns.push({ key: 'other', label: 'Other rounds', list: b.other })

  return (
    <div className="flex gap-6 overflow-x-auto pb-4">
      {columns.map((c) => (
        <section key={c.key} className="w-64 shrink-0" aria-label={c.label}>
          <h3 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">{c.label}</h3>
          <div className="flex flex-col justify-around gap-4">
            {c.list.map((m) => (
              <Tie key={m.id} m={m} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
