'use client'
/**
 * StandingsTabs.tsx
 * The Standings tab with six sub tabs: League, Home, Away, Form (last 5), Top scorers and Goalkeepers.
 */
import { useState, Fragment } from 'react'
import type { Keeper } from '@/lib/gkStats'
import type { TeamRes } from '@/lib/teamResults'
import { zonePositions, type Tables, type Views } from '@/lib/standingsViews'

type Scorer = { name: string; team: string; count: number; group?: string }
type Sub = keyof Views | 'scorers' | 'keepers' | 'assists'
const SUBS: [Sub, string][] = [
  ['league', 'League'],
  ['home', 'Home'],
  ['away', 'Away'],
  ['form', 'Form (last 5)'],
  ['scorers', 'Top scorers'],
  ['assists', 'Assists'],
  ['keepers', 'Goalkeepers'],
]

const th =
  'px-2 py-3 text-right text-[10px] font-bold uppercase tracking-widest text-white/80 whitespace-nowrap'
const td = 'px-2 py-3 text-right font-mono text-[13px] tabular-nums whitespace-nowrap'

const CHIP: Record<string, string> = {
  W: 'bg-[#002D04] text-white',
  D: 'bg-neutral-400 text-white',
  L: 'bg-red-600 text-white',
}

function split<T extends { group?: string }>(rows: T[]): [string, T[]][] {
  const m = new Map<string, T[]>()
  for (const r of rows) m.set(r.group ?? '', [...(m.get(r.group ?? '') ?? []), r])
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
}

const parseScore = (scoreStr: string, home: boolean) => {
  if (!scoreStr) return { us: 0, them: 0 }
  const parts = scoreStr.split(/[-–:]/).map((s) => Number(s.trim()))
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return { us: 0, them: 0 }
  return home ? { us: parts[0], them: parts[1] } : { us: parts[1], them: parts[0] }
}

// Helper to strip spaces and punctuation to ensure "Gor Mahia" matches "Gor Mahia FC"
const clean = (s: string) =>
  String(s || '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()

function StatCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-sm border border-rule bg-neutral-50 p-4 dark:bg-emerald-950/30">
      <span className="text-[10px] font-bold uppercase tracking-widest text-[#0a7cff]">
        {label}
      </span>
      <div className="mt-2 text-text">{children}</div>
    </div>
  )
}

export function StandingsTabs({
  views,
  logos,
  relegated = '',
  promoted = '',
  scorers = [],
  keepers = [],
  assists = [],
  showTabs = {},
  rugby = false,
  results = {},
  matches = [],
}: {
  views: Views
  logos: Record<string, string>
  relegated?: string
  promoted?: string
  scorers?: Scorer[]
  keepers?: Keeper[]
  assists?: Scorer[]
  showTabs?: Record<string, boolean | null | undefined>
  rugby?: boolean
  results?: Record<string, TeamRes>
  matches?: any[]
}) {
  const [sub, setSub] = useState<Sub>('league')
  const [open, setOpen] = useState<string | null>(null)

  if (!views.league.length && !scorers.length && !keepers.length)
    return <p className="kicker text-neutral-500">The table appears when matches have finished.</p>

  const vis = (k: Sub) =>
    k === 'scorers' ? showTabs.scorers !== false : k === 'keepers' ? showTabs.gkcleansheets !== false : k === 'assists' ? showTabs.assists === true : true
  const subs = SUBS.filter(([k]) => vis(k)).map(
    ([k, l]) => [k, k === 'scorers' && rugby ? 'Top try scorers' : l] as [Sub, string],
  )
  const tables: Tables = sub === 'scorers' || sub === 'keepers' || sub === 'assists' ? [] : views[sub]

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
      <h2 className="kicker mb-3 inline-block border-b-2 border-[#0a7cff] pb-1 font-bold text-text">
        {g}
      </h2>
    ) : null

  const renderExpandedContent = (teamName: string, res: TeamRes) => {
    const wList = res.w || []
    const dList = res.d || []
    const lList = res.l || []

    const all = [...wList, ...dList, ...lList]
    const totalMatches = all.length

    const homeW = wList.filter((m) => m.home).length
    const homeD = dList.filter((m) => m.home).length
    const homeL = lList.filter((m) => m.home).length

    const awayW = wList.filter((m) => !m.home).length
    const awayD = dList.filter((m) => !m.home).length
    const awayL = lList.filter((m) => !m.home).length

    const cs = all.filter((m) => parseScore(m.score, m.home).them === 0).length
    const scoredIn = all.filter((m) => parseScore(m.score, m.home).us > 0).length

    const teamKey = clean(teamName)

    // Next Match Logic: very robust string matching
    const nextMatch = matches
      .filter((m) => {
        const homeName = String(m.home || '').trim()
        const awayName = String(m.away || '').trim()
        if (clean(homeName) !== teamKey && clean(awayName) !== teamKey) return false
        return m.status === 'scheduled'
      })
      .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())[0]

    const isHome = nextMatch ? clean(nextMatch.home) === teamKey : false
    const oppName = nextMatch ? (isHome ? nextMatch.away : nextMatch.home) : ''

    return (
      <div className="p-6 border-b border-rule bg-paper">
        <div className="mb-6 flex items-center justify-between border-b border-rule pb-4">
          <div className="flex items-center gap-3">
            <Logo team={teamName} />
            <h3 className="headline text-3xl text-text">{teamName}</h3>
          </div>
          <button
            type="button"
            onClick={() => setOpen(null)}
            className="kicker font-bold text-[#0a7cff] hover:underline"
          >
            Close
          </button>
        </div>

        <div className="grid gap-8 md:grid-cols-[1fr_1fr]">
          <div className="space-y-6">
            {(
              [
                ['w', 'Wins', wList],
                ['d', 'Draws', dList],
                ['l', 'Losses', lList],
              ] as const
            ).map(([k, label, list]) => (
              <section key={k}>
                <h4 className="kicker mb-2 border-b border-rule pb-1 font-bold text-neutral-500">
                  {label} ({list.length})
                </h4>
                {list.length === 0 ? (
                  <p className="kicker text-neutral-400">None.</p>
                ) : (
                  <ul className="text-[13px]">
                    {list.map((x, i) => (
                      <li
                        key={i}
                        className="border-b border-rule py-2 last:border-0 flex items-center justify-between gap-4"
                      >
                        <span className="text-neutral-500 font-mono text-[11px]">{x.date}</span>
                        <span className="flex-1 truncate text-text">
                          {x.home ? 'v' : 'at'} <strong className="font-bold">{x.opp}</strong>
                        </span>
                        <span className="font-mono font-bold text-white bg-[#0a7cff] px-2 py-0.5 rounded-sm">
                          {x.score}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="Home">
                <div className="flex items-baseline gap-2">
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{homeW}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">W</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{homeD}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">D</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{homeL}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">L</span>
                  </span>
                </div>
              </StatCard>

              <StatCard label="Away">
                <div className="flex items-baseline gap-2">
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{awayW}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">W</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{awayD}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">D</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-bold">{awayL}</span>
                    <span className="text-[10px] font-bold text-neutral-500 uppercase">L</span>
                  </span>
                </div>
              </StatCard>

              <StatCard label="Clean sheets">
                <div className="text-2xl font-bold">{cs}</div>
              </StatCard>

              <StatCard label="Scored in">
                <div className="text-2xl font-bold">
                  {scoredIn}{' '}
                  <span className="text-sm font-normal text-neutral-500">of {totalMatches}</span>
                </div>
              </StatCard>
            </div>

            <div className="rounded-sm border border-rule bg-neutral-50 p-4 dark:bg-emerald-950/30">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#0a7cff]">
                Next match
              </span>
              {nextMatch ? (
                <div className="mt-2 text-sm text-text">
                  <div className="font-bold flex flex-wrap items-center gap-2">
                    <span className="kicker text-neutral-500 mr-1">{isHome ? 'v' : 'at'}</span>
                    {oppName}
                  </div>
                  <div className="mt-1 text-[11px] text-neutral-500">
                    {new Date(nextMatch.kickoff).toLocaleDateString('en-GB', {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                      timeZone: 'Africa/Nairobi',
                    })}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-[13px] text-neutral-500 italic">
                  No scheduled match found.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div
        className="mb-6 flex gap-2 overflow-x-auto border-b border-rule pb-px"
        role="tablist"
        aria-label="Table type"
      >
        {subs.map(([k, label]) => {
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
                  ? 'border-[#0a7cff] font-bold text-text'
                  : 'border-transparent text-neutral-500 hover:border-ink hover:text-text'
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

      {sub === 'scorers' &&
        (scorers.length === 0 ? (
          <p className="kicker text-neutral-500">No goals recorded yet.</p>
        ) : (
          split(scorers).map(([g, list], _i, all) => (
            <div key={g} className="mb-8 overflow-x-auto rounded-sm border border-rule">
              <Head g={g} n={all.length} />
              <table className="w-full text-[13px]">
                <thead className="bg-[#002D04] text-white">
                  <tr className="border-b border-[#002D04] text-left">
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

      {sub === 'assists' &&
        (assists.length === 0 ? (
          <p className="kicker text-neutral-500">No assists recorded yet.</p>
        ) : (
          split(assists).map(([g, list], _i, all) => (
            <div key={g} className="mb-8 overflow-x-auto rounded-sm border border-rule">
              <Head g={g} n={all.length} />
              <table className="w-full text-[13px]">
                <thead className="bg-[#002D04] text-white">
                  <tr className="border-b border-[#002D04] text-left">
                    <th className={th}>#</th>
                    <th className={`${th} text-left`}>Player</th>
                    <th className={`${th} text-left`}>Team</th>
                    <th className={th}>Assists</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s, i) => (
                    <tr key={`${s.name}${s.team}${i}`} className="border-b border-rule last:border-0 hover:bg-neutral-50 dark:hover:bg-neutral-900/50">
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
          <p className="kicker text-neutral-500">No goalkeeper has a recorded a cleansheet yet.</p>
        ) : (
          <>
            {split(keepers).map(([g, list], _i, all) => (
              <div key={g} className="mb-8 overflow-x-auto rounded-sm border border-rule">
                <Head g={g} n={all.length} />
                <table className="w-full text-[13px]">
                  <thead className="bg-[#002D04] text-white">
                    <tr className="border-b border-[#002D04] text-left">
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
            <thead className="bg-[#002D04] text-white">
              <tr className="border-b border-[#002D04] text-left">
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
                const isOpen = open === r.team
                const res = isOpen ? results[r.team.trim().toLowerCase()] : undefined
                const colSpan = sub === 'form' ? 11 : 10

                return (
                  <Fragment key={r.team}>
                    <tr
                      className={`border-b border-rule transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/50 ${down ? 'bg-red-500/10 dark:bg-red-500/15' : up ? 'bg-emerald-500/10 dark:bg-emerald-500/15' : ''}`}
                    >
                      <td
                        className={`px-2 py-3 tabular-nums ${down ? 'border-l-4 border-l-red-600 font-bold text-red-700 dark:text-red-400' : up ? 'border-l-4 border-l-emerald-600 font-bold text-emerald-700 dark:text-emerald-400' : 'border-l-4 border-l-transparent text-neutral-500'}`}
                      >
                        {i + 1}
                      </td>
                      <td className="px-2 py-3 font-bold text-text">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpen(isOpen ? null : r.team)}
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
                    {isOpen && res && (
                      <tr className="bg-paper">
                        <td colSpan={colSpan} className="p-0">
                          {renderExpandedContent(r.team, res)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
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
