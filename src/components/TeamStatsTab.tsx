/**
 * TeamStatsTab.tsx
 * Pacer Dark Theme.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ranked, teamTotals, type StatKey } from '@/lib/teamStats'

const SECTIONS: [StatKey, string, string][] = [
  ['cs', 'Clean sheets', 'Matches where the team conceded no goal.'],
  ['pensConceded', 'Penalties conceded', 'Penalties taken against the team, scored or missed.'],
  ['pensWon', 'Penalties won', 'Penalties taken by the team, scored or missed.'],
  ['yellow', 'Yellow cards', 'Plain yellow cards (a second yellow counts as a red).'],
  ['red', 'Red cards', 'Straight reds and second yellows.'],
  ['ownGoals', 'Own goals', 'Own goals scored by the team\u2019s own players.'],
]
const th =
  'py-2 pr-3 text-right font-mono text-[10px] uppercase tracking-widest text-white/40 border-b border-dotted border-white/15'

function Table({ rows, by }: { rows: ReturnType<typeof ranked>; by: StatKey }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-left">
            <th className={th + ' text-left'}>#</th>
            <th className={th + ' text-left'}>Team</th>
            <th className={th}>Played</th>
            <th className={th}>Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={r.team}
              className="border-b border-dotted border-white/10 last:border-0 hover:bg-white/5"
            >
              <td className="py-3 pr-3 font-mono text-white/40">{i + 1}</td>
              <td className="py-3 pr-3 font-semibold text-white">{r.team}</td>
              <td className={`${th} py-3 font-mono text-white/60`}>{r.played}</td>
              <td className={`${th} py-3 font-mono text-[14px] font-bold text-[#83c68e]`}>{r[by]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function TeamStatsTab({ matches }: { matches: any[] }) {
  const rows = teamTotals(matches)
  if (!rows.length)
    return (
      <p className="font-mono text-[12px] uppercase text-white/40">
        Team stats appear when matches have finished.
      </p>
    )
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {SECTIONS.map(([by, title, note]) => {
        const all = ranked(rows, by)
        const top = all.filter((r) => r[by] > 0).slice(0, 5)
        return (
          <section key={by} className="min-w-0 border border-dotted border-white/15 bg-white/5 p-5">
            <h2 className="font-display text-[20px] uppercase text-white mb-1">{title}</h2>
            <p className="mb-4 font-sans text-[12px] text-white/50">{note}</p>
            {top.length ? (
              <Table rows={top} by={by} />
            ) : (
              <p className="font-mono text-[11px] uppercase text-white/30">None yet.</p>
            )}
            {all.length > top.length && (
              <details className="mt-4">
                <summary className="font-mono text-[11px] uppercase tracking-widest cursor-pointer select-none text-[#83c68e] hover:underline">
                  Open full table ({all.length} teams)
                </summary>
                <div className="mt-4 max-h-96 overflow-y-auto">
                  <Table rows={all} by={by} />
                </div>
              </details>
            )}
          </section>
        )
      })}
    </div>
  )
}
