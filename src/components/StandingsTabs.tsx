'use client'
/**
- StandingsTabs.tsx
- The Standings tab with six sub tabs: League, Home, Away, Form (last 5), Top scorers and Goalkeepers.
 */
import { useState, Fragment } from 'react'
import Link from 'next/link'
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
  'px-3 py-4 text-right text-[10px] font-mono font-normal uppercase tracking-widest text-text-sub whitespace-nowrap'
const td =
  'px-3 py-3 text-right font-mono text-[13px] tabular-nums whitespace-nowrap text-text-main'

const CHIP: Record<string, string> = {
  W: 'bg-accent text-bg',
  D: 'bg-panel border border-dotted-grid text-text-sub',
  L: 'bg-[#2a1515] text-[#ff6b61]',
}

function split<T extends { group?: string }>(rows: T[]): [string, T[]][] {
  const m = new Map<string, T[]>()
  for (const r of rows) m.set(r.group ?? '', [...(m.get(r.group ?? '') ?? []), r])
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b))
}

const parseScore = (scoreStr: string) => {
  if (!scoreStr) return { us: 0, them: 0 }
  const parts = scoreStr.split(/[-â€“:]/).map((s) => Number(s.trim()))
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return { us: 0, them: 0 }
  return { us: parts[0], them: parts[1] }
}

const clean = (s: string) =>
  String(s || '')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()

function StatCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col border border-dotted-grid bg-panel p-4">
      <span className="font-mono text-[10px] uppercase tracking-widest text-accent">{label}</span>
      <div className="mt-2 text-text-main">{children}</div>
    </div>
  )
}

type StatusInfo = { status: string; reason: string; outRound: string | null }
const BADGE: Record<string, [string, string]> = {
  qualified: ['Qualified', 'border border-dotted-grid text-accent'],
  champion: ['Champion', 'bg-accent text-bg'],
  'runner-up': ['Runner-up', 'border border-dotted-grid text-accent'],
  out: ['Out', 'text-[#ff6b61] border border-[#ff6b61]/40'],
  tbc: ['To be confirmed', 'border border-dotted-grid text-text-sub italic'],
}
function StatusBadge({ s }: { s?: StatusInfo }) {
  const b = s ? BADGE[s.status] : undefined
  if (!s || !b) return null
  return (
    <span
      title={s.outRound ? `${s.reason} (${s.outRound})` : s.reason}
      className={`ml-1 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest ${b[1]}`}
    >
      {b[0]}
    </span>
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
  goalkeepers = true,
  results = {},
  matches = [],
  statuses = {},
  links = {},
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
  goalkeepers?: boolean
  results?: Record<string, TeamRes>
  matches?: any[]
  statuses?: Record<string, StatusInfo>
  links?: Record<string, string>
}) {
  const [sub, setSub] = useState<Sub>('league')
  const [open, setOpen] = useState<string | null>(null)

  if (!views.league.length && !scorers.length && !keepers.length)
    return (
      <p className="font-mono text-[13px] text-text-sub uppercase">
        The table appears when matches have finished.
      </p>
    )

  const vis = (k: Sub) =>
    k === 'scorers'
      ? showTabs.scorers !== false
      : k === 'keepers'
        ? showTabs.gkcleansheets !== false && goalkeepers && !rugby
        : k === 'assists'
          ? showTabs.assists === true
          : true
  const subs = SUBS.filter(([k]) => vis(k)).map(
    ([k, l]) => [k, k === 'scorers' && rugby ? 'Top try scorers' : l] as [Sub, string],
  )
  const tables: Tables =
    sub === 'scorers' || sub === 'keepers' || sub === 'assists' ? [] : views[sub]

  const Logo = ({ team }: { team: string }) => {
    const l = logos[team.trim().toLowerCase()]
    return l ? (
      <img src={l} alt="" className="h-5 w-5 object-contain opacity-90" />
    ) : (
      <span aria-hidden="true" className="inline-block h-5 w-5" />
    )
  }

  const Head = ({ g, n }: { g: string; n: number }) =>
    g && n > 1 ? (
      <h2 className="font-mono text-[13px] uppercase tracking-widest text-accent mb-4 inline-block pb-1">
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

    const cs = all.filter((m) => parseScore(m.score).them === 0).length
    const scoredIn = all.filter((m) => parseScore(m.score).us > 0).length

    const teamKey = clean(teamName)

    const isSameTeam = (name1: string, name2: string) => {
      const c1 = clean(name1)
      const c2 = clean(name2)
      return c1 === c2 || c1.includes(c2) || c2.includes(c1)
    }

    const now = Date.now()
    const nextMatch = matches
      .filter((m) => {
        if (m.status !== 'scheduled' && m.status !== 'live' && m.status !== 'halftime') return false
        if (new Date(m.kickoff).getTime() < now - 3 * 3600_000) return false
        return isSameTeam(m.home, teamName) || isSameTeam(m.away, teamName)
      })
      .sort((a, b) => new Date(a.kickoff).getTime() - new Date(b.kickoff).getTime())[0]

    const isHome = nextMatch ? clean(nextMatch.home) === teamKey : false
    const oppName = nextMatch ? (isHome ? nextMatch.away : nextMatch.home) : ''

    return (
      <div className="p-6 border-b border-dotted-grid bg-bg">
        <div className="mb-6 flex items-center justify-between border-b border-dotted-grid pb-4">
          <div className="flex items-center gap-3">
            <Logo team={teamName} />
            <h3 className="font-display text-[24px] text-text-main uppercase">{teamName}</h3>
          </div>
          <div className="flex items-center gap-4">
            {links[teamName.trim().toLowerCase()] && (
              <Link
                href={links[teamName.trim().toLowerCase()]}
                className="font-mono text-[11px] uppercase tracking-widest text-accent hover:underline"
              >
                Club page
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="font-mono text-[11px] uppercase tracking-widest text-accent hover:underline"
            >
              Close
            </button>
          </div>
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
                <h4 className="font-mono text-[10px] uppercase tracking-widest text-text-sub mb-2 border-b border-dotted-grid pb-1">
                  {label} ({list.length})
                </h4>
                {list.length === 0 ? (
                  <p className="font-mono text-[11px] text-text-muted">None.</p>
                ) : (
                  <ul className="text-[13px]">
                    {list.map((x, i) => (
                      <li
                        key={i}
                        className="border-b border-dotted-grid py-2 last:border-0 flex items-center justify-between gap-4"
                      >
                        <span className="text-text-sub font-mono text-[11px]">{x.date}</span>
                        <span className="flex-1 truncate text-text-main">
                          {x.home ? 'v' : 'at'} <strong className="font-semibold">{x.opp}</strong>
                        </span>
                        <span className="font-mono text-[12px] font-bold text-bg bg-accent px-2 py-0.5">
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
                    <span className="text-2xl font-mono">{homeW}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">W</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-mono">{homeD}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">D</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-mono">{homeL}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">L</span>
                  </span>
                </div>
              </StatCard>

              <StatCard label="Away">
                <div className="flex items-baseline gap-2">
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-mono">{awayW}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">W</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-mono">{awayD}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">D</span>
                  </span>
                  <span className="flex items-baseline gap-0.5">
                    <span className="text-2xl font-mono">{awayL}</span>
                    <span className="text-[10px] font-mono text-text-sub uppercase">L</span>
                  </span>
                </div>
              </StatCard>

              <StatCard label="Clean sheets">
                <div className="text-2xl font-mono">{cs}</div>
              </StatCard>

              <StatCard label="Scored in">
                <div className="text-2xl font-mono">
                  {scoredIn}{' '}
                  <span className="text-sm font-normal text-text-sub">of {totalMatches}</span>
                </div>
              </StatCard>
            </div>

            <div className="border border-dotted-grid bg-panel p-4">
              <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
                Next match
              </span>
              {nextMatch ? (
                <div className="mt-2 text-sm text-text-main">
                  <div className="font-semibold flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-text-sub mr-1">
                      {isHome ? 'v' : 'at'}
                    </span>
                    {oppName}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-text-sub">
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
                <p className="mt-1 font-mono text-[12px] text-text-muted italic">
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
      {/* Tabs */}
      <div
        className="mb-6 flex gap-6 overflow-x-auto border-b border-dotted-grid pb-px"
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
              className={`font-mono text-[13px] uppercase tracking-widest whitespace-nowrap pb-3 pt-2 transition-colors relative ${
                on ? 'text-accent' : 'text-text-sub hover:text-text-main'
              }`}
            >
              {label}
              {on && <span className="absolute bottom-[-1px] left-0 right-0 h-[1px] bg-accent" />}
            </button>
          )
        })}
      </div>

      {sub === 'home' && (
        <p className="font-mono text-[12px] text-text-sub mb-4 uppercase">
          Ranked on home results only.
        </p>
      )}
      {sub === 'away' && (
        <p className="font-mono text-[12px] text-text-sub mb-4 uppercase">
          Ranked on away results only.
        </p>
      )}
      {sub === 'form' && (
        <p className="font-mono text-[12px] text-text-sub mb-4 uppercase">
          Ranked on each team&apos;s last 5 finished matches.
        </p>
      )}
      {tables.length > 0 && (
        <p className="font-mono text-[12px] text-text-sub mb-4 uppercase">
          Click a club to see its results.
        </p>
      )}

      {sub === 'scorers' &&
        (scorers.length === 0 ? (
          <p className="font-mono text-[13px] text-text-sub">No goals recorded yet.</p>
        ) : (
          split(scorers).map(([g, list], _i, all) => (
            <div key={g} className="mb-8 overflow-x-auto border border-dotted-grid bg-bg">
              <Head g={g} n={all.length} />
              <table className="w-full text-[13px]">
                <thead className="bg-panel border-b border-dotted-grid">
                  <tr className="text-left">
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
                      className="border-b border-dotted-grid last:border-0 hover:bg-panel"
                    >
                      <td className="px-3 py-3 font-mono text-text-sub">{i + 1}</td>
                      <td className="px-3 py-3 font-semibold text-text-main">{s.name}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2 text-text-main">
                          <Logo team={s.team} />
                          {s.team}
                        </span>
                      </td>
                      <td className={`${td} font-bold text-accent`}>{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ))}

      {sub === 'assists' &&
        (assists.length === 0 ? (
          <p className="font-mono text-[13px] text-text-sub">No assists recorded yet.</p>
        ) : (
          split(assists).map(([g, list], _i, all) => (
            <div key={g} className="mb-8 overflow-x-auto border border-dotted-grid bg-bg">
              <Head g={g} n={all.length} />
              <table className="w-full text-[13px]">
                <thead className="bg-panel border-b border-dotted-grid">
                  <tr className="text-left">
                    <th className={th}>#</th>
                    <th className={`${th} text-left`}>Player</th>
                    <th className={`${th} text-left`}>Team</th>
                    <th className={th}>Assists</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s, i) => (
                    <tr
                      key={`${s.name}${s.team}${i}`}
                      className="border-b border-dotted-grid last:border-0 hover:bg-panel"
                    >
                      <td className="px-3 py-3 font-mono text-text-sub">{i + 1}</td>
                      <td className="px-3 py-3 font-semibold text-text-main">{s.name}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2 text-text-main">
                          <Logo team={s.team} />
                          {s.team}
                        </span>
                      </td>
                      <td className={`${td} font-bold text-accent`}>{s.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))
        ))}

      {sub === 'keepers' &&
        (keepers.length === 0 ? (
          <p className="font-mono text-[13px] text-text-sub">
            No goalkeeper has a recorded a cleansheet yet.
          </p>
        ) : (
          <>
            {split(keepers).map(([g, list], _i, all) => (
              <div key={g} className="mb-8 overflow-x-auto border border-dotted-grid bg-bg">
                <Head g={g} n={all.length} />
                <table className="w-full text-[13px]">
                  <thead className="bg-panel border-b border-dotted-grid">
                    <tr className="text-left">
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
                        className="border-b border-dotted-grid last:border-0 hover:bg-panel"
                      >
                        <td className="px-3 py-3 font-mono text-text-sub">{i + 1}</td>
                        <td className="px-3 py-3 font-semibold text-text-main">{k.name}</td>
                        <td className="px-3 py-3">
                          <span className="flex items-center gap-2 text-text-main">
                            <Logo team={k.team} />
                            {k.team}
                          </span>
                        </td>
                        <td className={td}>{k.games}</td>
                        <td className={`${td} font-bold text-accent`}>{k.cs}</td>
                        <td className={td}>{k.conceded}</td>
                        <td className={td}>{k.csPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <p className="font-mono text-[12px] text-text-sub mt-4 uppercase">
              Counts goalkeepers who started. A match with no lineup is skipped.
            </p>
          </>
        ))}

      {tables.map((g) => (
        <div key={g.group} className="mb-8 overflow-x-auto border border-dotted-grid bg-bg">
          <Head g={g.group} n={tables.length} />
          <table className="w-full text-[13px]">
            <thead className="bg-panel border-b border-dotted-grid">
              <tr className="text-left">
                <th className={th}>#</th>
                <th className={`${th} text-left`}>Team</th>
                {(rugby ? ['P', 'W', 'D', 'L', 'PF', 'PA', 'PD', 'TF', 'B', 'Pts'] : ['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts']).map((h) => (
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
                const colSpan = (sub === 'form' ? 11 : 10) + (rugby ? 2 : 0)

                return (
                  <Fragment key={r.team}>
                    <tr
                      className={`border-b border-dotted-grid transition-colors hover:bg-panel ${
                        down ? 'bg-[#2a1515]/30' : up ? 'bg-[#102010]/30' : ''
                      }`}
                    >
                      <td
                        className={`px-3 py-3 font-mono ${
                          down
                            ? 'border-l-2 border-l-red-500 font-bold text-red-500'
                            : up
                              ? 'border-l-2 border-l-emerald-500 font-bold text-emerald-500'
                              : 'border-l-2 border-l-transparent text-text-sub'
                        }`}
                      >
                        {i + 1}
                      </td>
                      <td className="px-3 py-3 font-semibold text-text-main">
                        <div className="flex items-center gap-2">
                          {links[r.team.trim().toLowerCase()] ? (
                            <Link
                              href={links[r.team.trim().toLowerCase()]}
                              aria-label={`${r.team} club page`}
                              title="Club page"
                              className="-m-1 shrink-0 p-1"
                            >
                              <Logo team={r.team} />
                            </Link>
                          ) : (
                            <Logo team={r.team} />
                          )}
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpen(isOpen ? null : r.team)}
                            className="flex items-center gap-2 text-left hover:text-accent transition-colors"
                          >
                            {r.team}
                            {sub === 'league' && <StatusBadge s={statuses[r.team.trim().toLowerCase()]} />}
                          </button>
                        </div>
                      </td>
                      {[
                        r.played,
                        r.won,
                        r.drawn,
                        r.lost,
                        r.gf,
                        r.ga,
                        r.gd > 0 ? `+${r.gd}` : r.gd,
                        ...(rugby ? [(r as any).tf ?? 0, (r as any).bonus ?? 0] : []),
                      ].map((v, n) => (
                        <td key={n} className={td}>
                          {v}
                        </td>
                      ))}
                      <td className={`${td} font-bold text-accent`}>{r.points}</td>
                      {sub === 'form' && (
                        <td className="px-3 py-3">
                          <span className="flex gap-1">
                            {(r.form ?? '').split('').map((c, k) => (
                              <span
                                key={k}
                                className={`inline-flex h-5 w-5 items-center justify-center font-mono text-[10px] font-bold ${CHIP[c]}`}
                              >
                                {c}
                              </span>
                            ))}
                          </span>
                        </td>
                      )}
                    </tr>
                    {isOpen && res && (
                      <tr>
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
        <p className="font-mono text-[11px] text-text-sub mt-4 flex items-center gap-6 uppercase">
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 border-l-2 border-emerald-500 bg-emerald-500/10"
            />{' '}
            Promotion
          </span>
          <span className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 border-l-2 border-red-500 bg-red-500/10"
            />{' '}
            Relegation
          </span>
        </p>
      )}
    </div>
  )
}
