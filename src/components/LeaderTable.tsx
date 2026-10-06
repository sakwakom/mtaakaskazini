/**
 * LeaderTable.tsx
 * The ranking table (position, username, points, total time, plays and, for the overall
 * table, prize money won) and the period tabs (Today, Yesterday, This week, Last week, This
 * month, Last month, Overall). Shows usernames only.
 */
import Link from 'next/link'
import { RANK_VIEWS, fmtMs, kes } from '@/lib/quizCore'
import type { RankRow } from '@/lib/quizRank'

export function RankTabs({ base, current }: { base: string; current: string }) {
  return (
    <div className="mb-4 flex gap-2 overflow-x-auto pb-1" id="rankings">
      {RANK_VIEWS.map((v) => (
        <Link
          key={v.id}
          href={`${base}?r=${v.id}#rankings`}
          className={`kicker whitespace-nowrap border border-ink px-3 py-2 ${v.id === current ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`}
        >
          {v.label}
        </Link>
      ))}
    </div>
  )
}

export function LeaderTable({ rows, showWon }: { rows: RankRow[]; showWon?: boolean }) {
  if (rows.length === 0)
    return <p className="kicker text-neutral-500">No scores yet for this period.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink text-left">
            <th className="py-1 pr-3">#</th>
            <th className="py-1 pr-3">Player</th>
            <th className="py-1 pr-3 text-right">Points</th>
            <th className="py-1 pr-3 text-right">Time</th>
            <th className="py-1 pr-3 text-right">Plays</th>
            {showWon && <th className="py-1 text-right">Prizes won</th>}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 50).map((r, i) => (
            <tr key={r.playerId} className="border-b border-rule">
              <td className="py-2 pr-3 font-bold">{i + 1}</td>
              <td className="py-2 pr-3">{r.username}</td>
              <td className="py-2 pr-3 text-right font-bold">{r.score}</td>
              <td className="py-2 pr-3 text-right">{fmtMs(r.ms)}</td>
              <td className="py-2 pr-3 text-right">{r.plays}</td>
              {showWon && (
                <td className="py-2 text-right">
                  {r.paid > 0 || r.gifts > 0
                    ? `${r.paid > 0 ? kes(r.paid) : ''}${r.gifts ? ` + ${r.gifts} gift${r.gifts > 1 ? 's' : ''}` : ''}`
                    : '-'}
                  {r.pending > 0 && (
                    <span className="kicker block text-neutral-500">{kes(r.pending)} pending</span>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
