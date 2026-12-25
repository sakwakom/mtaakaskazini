/**
 * LeaderTable.tsx
 * The ranking table and the period tabs.
 */
import Link from 'next/link'
import { RANK_VIEWS, fmtMs, kes } from '@/lib/quizCore'
import type { RankRow } from '@/lib/quizRank'
import { RankBadge } from './RankBadge'

export function RankTabs({ base, current }: { base: string; current: string }) {
  const sep = base.includes('?') ? '&' : '?'
  return (
    <div className="mb-6 flex gap-2 overflow-x-auto border-b border-rule pb-px" id="rankings">
      {RANK_VIEWS.map((v) => {
        const on = v.id === current
        return (
          <Link
            key={v.id}
            href={`${base}${sep}r=${v.id}#rankings`}
            className={`kicker whitespace-nowrap border-b-2 px-4 py-3 transition-colors ${
              on
                ? 'border-accent font-bold text-text'
                : 'border-transparent text-neutral-500 hover:border-ink hover:text-text dark:hover:border-emerald-600'
            }`}
          >
            {v.label}
          </Link>
        )
      })}
    </div>
  )
}

export function LeaderTable({ rows, showWon }: { rows: RankRow[]; showWon?: boolean }) {
  if (rows.length === 0)
    return <p className="kicker text-neutral-500">No scores yet for this period.</p>

  return (
    <div className="overflow-x-auto rounded-sm border border-rule">
      <table className="w-full text-[13px]">
        <thead className="bg-neutral-50 dark:bg-neutral-900">
          <tr className="border-b border-rule text-left">
            <th className="kicker px-4 py-3 font-bold text-neutral-500">#</th>
            <th className="kicker px-4 py-3 font-bold text-neutral-500">Player</th>
            <th className="kicker px-4 py-3 text-right font-bold text-neutral-500">Points</th>
            <th className="kicker px-4 py-3 text-right font-bold text-neutral-500">Time</th>
            <th className="kicker px-4 py-3 text-right font-bold text-neutral-500">Plays</th>
            {showWon && (
              <th className="kicker px-4 py-3 text-right font-bold text-neutral-500">Prizes won</th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 50).map((r, i) => (
            <tr
              key={r.playerId}
              className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900/50 transition-colors"
            >
              <td className="px-4 py-3 font-bold tabular-nums">{i + 1}</td>
              <td className="px-4 py-3 font-bold text-text">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/quiz/u/${encodeURIComponent(r.username)}`} className="hover:underline">
                    {r.username}
                  </Link>
                  <RankBadge rank={r.rank} />
                </div>
              </td>
              <td className="px-4 py-3 text-right font-bold tabular-nums">{r.score}</td>
              <td className="px-4 py-3 text-right tabular-nums text-neutral-500">{fmtMs(r.ms)}</td>
              <td className="px-4 py-3 text-right tabular-nums text-neutral-500">{r.plays}</td>
              {showWon && (
                <td className="px-4 py-3 text-right tabular-nums">
                  {r.paid > 0 || r.gifts > 0
                    ? `${r.paid > 0 ? kes(r.paid) : ''}${r.gifts ? ` + ${r.gifts} gift${r.gifts > 1 ? 's' : ''}` : ''}`
                    : '-'}
                  {r.pending > 0 && (
                    <span className="kicker block text-accent">{kes(r.pending)} pending</span>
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
