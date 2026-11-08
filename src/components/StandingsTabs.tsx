'use client'
/**
 * StandingsTabs.tsx
 * The Standings tab with six sub tabs: League, Home, Away, Form (last 5), Top scorers and Goalkeepers.
 * Every list has one table per group (zone). Tables show club logos; the League table highlights
 * relegation in red and promotion in green ("3" means the bottom or top three, "13-14" exact places).
 * Click a club name to open its results: wins, draws and losses with date, opponent, venue and score.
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
const th = 'py-2 pr-3 text-right'
const CHIP: Record<string, string> = {
  W: 'bg-green-600 text-white',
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
      <h2 className="kicker mb-2 inline-block bg-ink px-2 py-1 text-white">{g}</h2>
    ) : null
  const res = open ? results[open.trim().toLowerCase()] : undefined

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2" role="tablist" aria-label="Table type">
        {SUBS.map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={sub === k}
            onClick={() => setSub(k)}
            className={`kicker border border-ink px-3 py-2 ${sub === k ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`}
          >
            {label}
          </button>
        ))}
      </div>
      {sub === 'home' && (
        <p className="kicker mb-3 text-neutral-500">Ranked on home results only.</p>
      )}
      {sub === 'away' && (
        <p className="kicker mb-3 text-neutral-500">Ranked on away results only.</p>
      )}
      {sub === 'form' && (
        <p className="kicker mb-3 text-neutral-500">
          Ranked on each team&apos;s last 5 finished matches.
        </p>
      )}
      {tables.length > 0 && (
        <p className="kicker mb-3 text-neutral-500">Click a club to see its results.</p>
      )}

      {open && res && (
        <div
          className="mb-6 rounded border p-4"
          style={{ borderColor: 'var(--ki-border)', background: 'var(--ki-surface-field)' }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="headline text-2xl">{open}: results</h3>
            <button type="button" onClick={() => setOpen(null)} className="kicker underline">
              Close
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {(
              [
                ['w', 'Wins'],
                ['d', 'Draws'],
                ['l', 'Losses'],
              ] as const
            ).map(([k, label]) => (
              <section key={k}>
                <h4 className="kicker mb-1 border-b border-ink pb-1">
                  {label} ({res[k].length})
                </h4>
                {res[k].length === 0 ? (
                  <p className="kicker text-neutral-500">None.</p>
                ) : (
                  <ul className="text-sm">
                    {res[k].map((x, i) => (
                      <li key={i} className="border-b border-rule py-1">
                        {x.date} &middot; {x.home ? 'v' : 'at'} {x.opp} <strong>{x.score}</strong>
                        {x.round ? (
                          <span className="text-neutral-500"> &middot; {x.round}</span>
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
            <div key={g} className="mb-6 max-h-[36rem] overflow-auto">
              <Head g={g} n={all.length} />
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Team</th>
                    <th className={th}>Goals</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s, i) => (
                    <tr key={`${s.name}${s.team}${i}`} className="border-b border-rule">
                      <td className="py-2 pr-3">{i + 1}</td>
                      <td className="py-2 pr-3 font-bold">{s.name}</td>
                      <td className="py-2 pr-3">
                        <span className="flex items-center gap-2">
                          <Logo team={s.team} />
                          {s.team}
                        </span>
                      </td>
                      <td className={`${th} font-bold`}>{s.count}</td>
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
            No goalkeeper has a recorded starting lineup in a finished match yet. Add the lineups
            first.
          </p>
        ) : (
          <>
            {split(keepers).map(([g, list], _i, all) => (
              <div key={g} className="mb-6 max-h-[36rem] overflow-auto">
                <Head g={g} n={all.length} />
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-ink text-left">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Goalkeeper</th>
                      <th className="py-2 pr-3">Team</th>
                      <th className={th}>Games</th>
                      <th className={th}>Clean sheets</th>
                      <th className={th}>Conceded</th>
                      <th className={th}>CS %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((k, i) => (
                      <tr key={`${k.name}${k.team}`} className="border-b border-rule">
                        <td className="py-2 pr-3">{i + 1}</td>
                        <td className="py-2 pr-3 font-bold">{k.name}</td>
                        <td className="py-2 pr-3">
                          <span className="flex items-center gap-2">
                            <Logo team={k.team} />
                            {k.team}
                          </span>
                        </td>
                        <td className={th}>{k.games}</td>
                        <td className={`${th} font-bold`}>{k.cs}</td>
                        <td className={th}>{k.conceded}</td>
                        <td className={th}>{k.csPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="kicker text-neutral-500">
              Counts goalkeepers who started. A match with no lineup is skipped, and a substitute
              goalkeeper is not counted.
            </p>
          </>
        ))}

      {tables.map((g) => (
        <div key={g.group} className="mb-8 overflow-x-auto">
          <Head g={g.group} n={tables.length} />
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Team</th>
                {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
                {sub === 'form' && <th className="py-2 pr-3">Form</th>}
              </tr>
            </thead>
            <tbody>
              {g.rows.map((r, i) => {
                const down =
                  sub === 'league' &&
                  zonePositions(relegated, g.rows.length, 'bottom').includes(i + 1)
                const up =
                  sub === 'league' && zonePositions(promoted, g.rows.length, 'top').includes(i + 1)
                return (
                  <tr
                    key={r.team}
                    className={`border-b border-rule ${down ? 'border-l-4 border-l-red-600 bg-red-600/10' : up ? 'border-l-4 border-l-green-600 bg-green-600/15' : ''}`}
                  >
                    <td className="py-2 pr-3">{i + 1}</td>
                    <td className="py-2 pr-3 font-bold">
                      <button
                        type="button"
                        aria-expanded={open === r.team}
                        onClick={() => setOpen(open === r.team ? null : r.team)}
                        className="flex items-center gap-2 text-left hover:underline"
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
                      <td key={n} className={th}>
                        {v}
                      </td>
                    ))}
                    <td className={`${th} font-bold`}>{r.points}</td>
                    {sub === 'form' && (
                      <td className="py-2 pr-3">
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
        <p className="kicker text-neutral-500">
          <span
            aria-hidden="true"
            className="mr-1 inline-block h-3 w-3 border-l-4 border-green-600 bg-green-600/15"
          />{' '}
          Promotion places{' '}
          <span
            aria-hidden="true"
            className="ml-3 mr-1 inline-block h-3 w-3 border-l-4 border-red-600 bg-red-600/10"
          />{' '}
          Relegation places
        </p>
      )}
    </div>
  )
}
