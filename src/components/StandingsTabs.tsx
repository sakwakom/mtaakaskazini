'use client'
/**
 * StandingsTabs.tsx
 * The Standings tab with six sub tabs.
 */
import { useState } from 'react'
import type { Keeper } from '@/lib/gkStats'
import type { TeamRes } from '@/lib/teamResults'
import { zonePositions, type Tables, type Views } from '@/lib/standingsViews'

type Scorer = { name: string; team: string; count: number; group?: string }
type Sub = keyof Views | 'scorers' | 'keepers'
const SUBS: [Sub, string][] = [
  ['league', 'League'],
  ['home', 'Home'],
  ['away', 'Away'],
  ['form', 'Form (last 5)'],
  ['scorers', 'Top scorers'],
  ['keepers', 'Goalkeepers'],
]

const th =
  'px-2 py-3 text-right text-[10px] font-bold uppercase tracking-widest text-neutral-500 whitespace-nowrap'
const td = 'px-2 py-3 text-right font-mono text-[13px] tabular-nums whitespace-nowrap'

const CHIP: Record<string, string> = {
  W: 'bg-emerald-600 text-white',
  D: 'bg-neutral-400 text-white',
  L: 'bg-red-600 text-white',
}

function split<T extends { group?: string }>(rows: T[]): [string, T[]][] {
  const m = new Map<string, T[]>()
  for (const r of rows) m.set(r.group ?? '', [...(m.get(r.group ?? '') ?? []), r])
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export function StandingsTabs({
  views,
  logos,
  relegated = '',
  promoted = '',
  scorers = [],
  keepers = [],
  results = {},
}: {
  views: Views
  logos: Record<string, string>
  relegated?: string
  promoted?: string
  scorers?: Scorer[]
  keepers?: Keeper[]
  results?: Record<string, TeamRes>
}) {
  const [sub, setSub] = useState<Sub>('league')
  const [open, setOpen] = useState<string | null>(null)
  if (!views.league.length && !scorers.length && !keepers.length)
    return <p className="kicker text-neutral-500">The table appears when matches have finished.</p>

  const tables: Tables = sub === 'scorers' || sub === 'keepers' ? [] : views[sub]
  const Logo = ({ team }: { team: string }) => {
    const l = logos[team.trim().toLowerCase()]
    return l ? (
      <img src={l} alt="" className="h-5 w-5 object-contain" />
    ) : (
      <span aria-hidden="true" className="inline-block h-5 w-5" />
    )
  }
  const Head = ({ g, n }: { g: string; n: number }) =>
    g && n > 1 ? (
      <h2 className="kicker mb-3 inline-block border-b-2 border-accent pb-1 font-bold text-text">
        {g}
      </h2>
    ) : null
  const res = open ? results[open.trim().toLowerCase()] : undefined

  return (
    <div>
      <div
        className="mb-6 flex gap-2 overflow-x-auto border-b border-rule pb-px"
        role="tablist"
        aria-label="Table type"
      >
        {SUBS.map(([k, label]) => {
          const on = sub === k
          return (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSub(k)}
              className={`kicker whitespace-nowrap border-b-2 px-4 py-3 transition-colors ${
                on
                  ? 'border-accent font-bold text-text'
                  : 'border-transparent text-neutral-500 hover:border-ink hover:text-text dark:hover:border-emerald-600'
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {sub === 'home' && (
        <p className="kicker mb-4 text-neutral-500">Ranked on home results only.</p>
      )}
      {sub === 'away' && (
        <p className="kicker mb-4 text-neutral-500">Ranked on away results only.</p>
      )}
      {sub === 'form' && (
        <p className="kicker mb-4 text-neutral-500">
          Ranked on each team&apos;s last 5 finished matches.
        </p>
      )}
      {tables.length > 0 && (
        <p className="kicker mb-4 text-neutral-500">Click a club to see its results.</p>
      )}

      {open && res && (
        <div className="mb-8 rounded-sm border border-rule bg-paper p-5 shadow-sm dark:bg-neutral-900/50">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="headline text-2xl text-text">{open}: results</h3>
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="kicker font-bold text-accent hover:underline"
            >
              Close
            </button>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {(
              [
                ['w', 'Wins'],
                ['d', 'Draws'],
                ['l', 'Losses'],
              ] as const
            ).map(([k, label]) => (
              <section key={k}>
                <h4 className="kicker mb-2 border-b border-rule pb-1 font-bold text-neutral-500">
                  {label} ({res[k].length})
                </h4>
                {res[k].length === 0 ? (
                  <p className="kicker text-neutral-500">None.</p>
                ) : (
                  <ul className="text-[13px]">
                    {res[k].map((x, i) => (
                      <li
                        key={i}
                        className="border-b border-rule py-2 last:border-0 text-neutral-600 dark:text-neutral-300"
                      >
                        <span className="font-mono text-[11px] text-neutral-400">{x.date}</span>{' '}
                        &middot; {x.home ? 'v' : 'at'} {x.opp}{' '}
                        <strong className="text-text">{x.score}</strong>
                        {x.round ? (
                          <span className="text-neutral-400"> &middot; {x.round}</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      )}

      {sub === 'scorers' &&
        (scorers.length === 0 ? (
          <p className="kicker text-neutral-500">No goals recorded yet.</p>
        ) : (
          split(scorers).map(([g, list], _i, all) => (
            <div key={g} className="mb-8 overflow-x-auto rounded-sm border border-rule">
              <Head g={g} n={all.length} />
              <table className="w-full text-[13px]">
                <thead className="bg-neutral-50 dark:bg-neutral-900">
                  <tr className="border-b border-rule text-left">
                    <th className={th}>#</th>
                    <th className={`${th} text-left`}>Player</th>
                    <th className={`${th} text-left`}>Team</th>
                    <th className={th}>Goals</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s, i) => (
                    <tr
                      key={`${s.name}${s.team}${i}`}
                      className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                    >
                      <td className="px-2 py-3 tabular-nums text-neutral-500">{i + 1}</td>
                      <td className="px-2 py-3 font-bold text-text">{s.name}</td>
                      <td className="px-2 py-3">
                        <span className="flex items-center gap-2">
                          <Logo team={s.team} />
                          {s.team}
                        </span>
                      </td>
                      <td className={`${td} font-bold text-text`}>{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ))}

      {sub === 'keepers' &&
        (keepers.length === 0 ? (
          <p className="kicker text-neutral-500">
            No goalkeeper has a recorded starting lineup in a finished match yet.
          </p>
        ) : (
          <>
            {split(keepers).map(([g, list], _i, all) => (
              <div key={g} className="mb-8 overflow-x-auto rounded-sm border border-rule">
                <Head g={g} n={all.length} />
                <table className="w-full text-[13px]">
                  <thead className="bg-neutral-50 dark:bg-neutral-900">
                    <tr className="border-b border-rule text-left">
                      <th className={th}>#</th>
                      <th className={`${th} text-left`}>Goalkeeper</th>
                      <th className={`${th} text-left`}>Team</th>
                      <th className={th}>Games</th>
                      <th className={th}>Clean sheets</th>
                      <th className={th}>Conceded</th>
                      <th className={th}>CS %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((k, i) => (
                      <tr
                        key={`${k.name}${k.team}`}
                        className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900/50"
                      >
                        <td className="px-2 py-3 tabular-nums text-neutral-500">{i + 1}</td>
                        <td className="px-2 py-3 font-bold text-text">{k.name}</td>
                        <td className="px-2 py-3">
                          <span className="flex items-center gap-2">
                            <Logo team={k.team} />
                            {k.team}
                          </span>
                        </td>
                        <td className={td}>{k.games}</td>
                        <td className={`${td} font-bold text-text`}>{k.cs}</td>
                        <td className={td}>{k.conceded}</td>
                        <td className={td}>{k.csPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="kicker text-neutral-500">
              Counts goalkeepers who started. A match with no lineup is skipped.
            </p>
          </>
        ))}

      {tables.map((g) => (
        <div key={g.group} className="mb-8 overflow-x-auto rounded-sm border border-rule">
          <Head g={g.group} n={tables.length} />
          <table className="w-full text-[13px]">
            <thead className="bg-neutral-50 dark:bg-neutral-900">
              <tr className="border-b border-rule text-left">
                <th className={th}>#</th>
                <th className={`${th} text-left`}>Team</th>
                {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
                {sub === 'form' && <th className={`${th} text-left`}>Form</th>}
              </tr>
            </thead>
            <tbody>
              {g.rows.map((r, i) => {
                const down =
                  sub === 'league' &&
                  zonePositions(relegated, g.rows.length, 'bottom').includes(i + 1)
                const up =
                  sub === 'league' && zonePositions(promoted, g.rows.length, 'top').includes(i + 1)

                // FIXED: Background covers the whole row, border is on the first TD, opacity increased
                return (
                  <tr
                    key={r.team}
                    className={`border-b border-rule last:border-0 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/50 ${
                      down
                        ? 'bg-red-500/10 dark:bg-red-500/15'
                        : up
                          ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                          : ''
                    }`}
                  >
                    <td
                      className={`px-2 py-3 tabular-nums ${
                        down
                          ? 'border-l-4 border-l-red-600 font-bold text-red-700 dark:text-red-400'
                          : up
                            ? 'border-l-4 border-l-emerald-600 font-bold text-emerald-700 dark:text-emerald-400'
                            : 'border-l-4 border-l-transparent text-neutral-500'
                      }`}
                    >
                      {i + 1}
                    </td>
                    <td className="px-2 py-3 font-bold text-text">
                      <button
                        type="button"
                        aria-expanded={open === r.team}
                        onClick={() => setOpen(open === r.team ? null : r.team)}
                        className="flex items-center gap-2 text-left hover:text-accent transition-colors"
                      >
                        <Logo team={r.team} />
                        {r.team}
                      </button>
                    </td>
                    {[
                      r.played,
                      r.won,
                      r.drawn,
                      r.lost,
                      r.gf,
                      r.ga,
                      r.gd > 0 ? `+${r.gd}` : r.gd,
                    ].map((v, n) => (
                      <td key={n} className={td}>
                        {v}
                      </td>
                    ))}
                    <td className={`${td} font-bold text-text`}>{r.points}</td>
                    {sub === 'form' && (
                      <td className="px-2 py-3">
                        <span className="flex gap-1">
                          {(r.form ?? '').split('').map((c, k) => (
                            <span
                              key={k}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-sm text-[10px] font-bold ${CHIP[c]}`}
                            >
                              {c}
                            </span>
                          ))}
                        </span>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ))}

      {sub === 'league' && (relegated || promoted) && (
        <p className="kicker mt-4 flex items-center gap-4 text-neutral-500">
          <span className="flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 border-l-4 border-emerald-600 bg-emerald-600/10"
            />{' '}
            Promotion
          </span>
          <span className="flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 border-l-4 border-red-600 bg-red-600/10"
            />{' '}
            Relegation
          </span>
        </p>
      )}
    </div>
  )
}
