/**
 * TeamStatsTab.tsx
 * The Team stats tab of a competition: for each statistic (clean sheets, penalties conceded,
 * penalties won, yellow cards, red cards, own goals) a top 5 table, and a "Full table" toggle that
 * opens every team. Only finished matches count. Red cards include second yellows. Server component,
 * the toggle is a native details element.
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
const th = 'py-2 pr-3 text-right'

function Table({ rows, by }: { rows: ReturnType<typeof ranked>; by: StatKey }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-ink text-left">
          <th className="py-2 pr-3">#</th>
          <th className="py-2 pr-3">Team</th>
          <th className={th}>Played</th>
          <th className={th}>Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.team} className="border-b border-rule">
            <td className="py-2 pr-3">{i + 1}</td>
            <td className="py-2 pr-3 font-bold">{r.team}</td>
            <td className={th}>{r.played}</td>
            <td className={`${th} font-bold`}>{r[by]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function TeamStatsTab({ matches }: { matches: any[] }) {
  const rows = teamTotals(matches)
  if (!rows.length)
    return <p className="kicker text-neutral-500">Team stats appear when matches have finished.</p>
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {SECTIONS.map(([by, title, note]) => {
        const all = ranked(rows, by)
        const top = all.filter((r) => r[by] > 0).slice(0, 5)
        return (
          <section
            key={by}
            className="rounded-md border p-4"
            style={{ background: 'var(--ki-surface-field)', borderColor: 'var(--ki-border)' }}
          >
            <h2 className="headline mb-1 text-xl">{title}</h2>
            <p className="mb-3 text-xs text-neutral-500">{note}</p>
            {top.length ? (
              <Table rows={top} by={by} />
            ) : (
              <p className="kicker text-neutral-500">None yet.</p>
            )}
            {all.length > top.length && (
              <details className="mt-3">
                <summary className="kicker cursor-pointer select-none text-accent">
                  Open full table ({all.length} teams)
                </summary>
                <div className="mt-2 max-h-96 overflow-y-auto">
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
