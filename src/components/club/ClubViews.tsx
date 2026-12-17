/**
 * ClubViews.tsx
 * The club profile header, tab bar and the seven tab views (Overview, Fixtures, Results, Standings,
 * Squad, Player stats, News). Server components that only draw what clubData.ts loaded. Whole rows and
 * cards are links (the ki-card pattern); names turn lime on hover. See ClubKit.tsx for the design rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @next/next/no-img-element */
import { Fragment } from 'react'
import Link from 'next/link'
import { shortComp } from '@/lib/abbrev'
import * as S from '@/lib/clubStats'
import { TABS, type ClubData } from '@/lib/clubData'
import {
  Crest, Empty, Flag, FormChips, MatchRow, PANEL, PanelHead, ROW_HOVER, StoryCard, TD, TH, TILE, Tile,
  clock, day, ordinal,
} from './ClubKit'

export const base = (c: ClubData) => `/sports/teams/${c.id}`

/** A link to this club with the current season and competition kept. */
export function hrefFor(c: ClubData, o: { tab?: string; stat?: string; view?: string; keepComp?: boolean } = {}) {
  const u = new URLSearchParams()
  if (o.tab && o.tab !== 'overview') u.set('tab', o.tab)
  if (c.season && c.season !== c.currentSeason) u.set('season', c.season)
  if (c.compId && o.keepComp !== false) u.set('comp', c.compId)
  if (o.stat) u.set('stat', o.stat)
  if (o.view) u.set('view', o.view)
  const q = u.toString()
  return q ? `${base(c)}?${q}` : base(c)
}

/* ------------------------------------------------------------------ header */
export function ClubHeader({ c }: { c: ClubData }) {
  const t: any = c.team
  const meta = [t.country, t.gender === 'women' ? "Women's team" : t.gender === 'men' ? "Men's team" : '', t.sport?.name].filter(Boolean).join(' \u00b7 ')
  const pos = c.table
  const cu = c.callUps
  return (
    <>
      <header className={`${PANEL} bg-[linear-gradient(90deg,rgba(131,198,142,0.15),transparent)]`}>
        <div className="flex items-center gap-[16px] p-[8px]">
          <div className={`${TILE} shrink-0`}>
            <Crest src={c.logo} name={c.name} size={80} />
          </div>
          <div className="min-w-0">
            <h1 className="type-display text-white">{c.name}</h1>
            {meta && <p className="type-mono text-white/60">{meta}</p>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-[8px] md:grid-cols-3 lg:grid-cols-5">
          <Tile label="Squad size" value={c.squadSize || '-'} sub="players registered" href={c.squadSize ? hrefFor(c, { tab: 'squad' }) : undefined} />
          <Tile
            label="League position"
            value={pos ? `${ordinal(pos.pos)} of ${pos.total}` : '-'}
            sub={pos ? `${c.league?.name} \u00b7 ${pos.row.points} pts` : 'No league table yet'}
            href={pos ? hrefFor(c, { tab: 'standings' }) : undefined}
          />
          <Tile
            label="In this league"
            value={c.inLeague.years ? `${c.inLeague.years} season${c.inLeague.years === 1 ? '' : 's'}` : '-'}
            sub={c.inLeague.since ? `since ${c.inLeague.since}` : undefined}
          />
          <Tile
            label="National team call-ups"
            value={cu.count ? `${cu.count} player${cu.count === 1 ? '' : 's'}` : 'None'}
            sub={c.currentSeason ? `${c.currentSeason} \u00b7 see call-ups` : undefined}
            href={`/sports/national-teams/callups${cu.topTeam ? `?team=${cu.topTeam}` : ''}`}
          />
          <Tile
            label="Stadium"
            value={c.stadium ? c.stadium.name : '-'}
            sub={c.stadium ? (c.stadium.capacity ? `${c.stadium.capacity.toLocaleString('en-GB')} seats` : c.stadium.designated ? 'Home ground' : 'Most used ground') : 'Not recorded'}
            href={c.stadium ? `/sports/stadiums?team=${encodeURIComponent(c.name)}` : undefined}
          />
        </div>
      </header>
      {c.honours.length > 0 && (
        <section className={`${PANEL} mt-[16px]`} aria-label="Trophy history">
          <PanelHead title="Trophy history" />
          <ul className="flex flex-wrap gap-[8px]">
            {c.honours.map((h: any, i: number) => (
              <li key={i} className={TILE}>
                <p className="type-body text-white">{h.trophy}</p>
                <p className="type-title text-accent">
                  {h.titles ? `x${h.titles}` : ''}
                </p>
                {h.years && <p className="type-mono text-white/60">{h.years}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/* ---------------------------------------------------------------- tab bar */
export function TabBar({ c }: { c: ClubData }) {
  return (
    <nav className="my-[16px] flex gap-[4px] overflow-x-auto border-b border-white/[0.13] pb-px" aria-label="Club pages">
      {TABS.map(([k, label]) => (
        <Link
          key={k}
          href={hrefFor(c, { tab: k })}
          aria-current={c.tab === k ? 'page' : undefined}
          className={`type-mono whitespace-nowrap px-[16px] py-[12px] transition-colors motion-reduce:transition-none ${
            c.tab === k ? '' : 'text-white/60 hover:bg-accent/10 hover:text-white'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}

/** Season (and optionally competition) picker. A plain GET form, so it works without scripts. */
export function Filters({ c, withComp }: { c: ClubData; withComp?: boolean }) {
  return (
    <form action={base(c)} className="mb-[16px] flex flex-wrap items-center gap-[8px]">
      {c.tab !== 'overview' && <input type="hidden" name="tab" value={c.tab} />}
      <select name="season" defaultValue={c.season} aria-label="Season">
        {c.seasons.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {withComp && (
        <select name="comp" defaultValue={c.compId} aria-label="Competition">
          <option value="">All competitions</option>
          {c.seasonComps.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      )}
      <button className="btn-cta">Apply</button>
    </form>
  )
}

/* --------------------------------------------------------------- overview */
function MiniTable({ c }: { c: ClubData }) {
  const pos = c.table
  if (!pos) return null
  const rows = S.windowRows(pos.rows, pos.pos)
  const link = (team: string) => c.teamLinks[team.trim().toLowerCase()]
  return (
    <section className={PANEL}>
      <PanelHead title="League standings" sub={`${c.league?.name} \u00b7 ${c.season}`} href={hrefFor(c, { tab: 'standings' })} label="Full standings" />
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <th className={`${TH} text-left`}>#</th>
              <th className={`${TH} text-left`}>Team</th>
              <th className={TH}>P</th>
              <th className={TH}>GD</th>
              <th className={TH}>Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ row, pos: p }, i) => {
              const me = p === pos.pos
              const l = link(row.team)
              return (
                <Fragment key={p}>
                  {i > 0 && p - rows[i - 1].pos > 1 && (
                    <tr key={`gap${p}`} aria-hidden="true">
                      <td colSpan={5} className="type-mono px-[8px] text-center text-white/60">...</td>
                    </tr>
                  )}
                  <tr className={`border-t border-white/[0.13] ${me ? 'border-l-4 border-l-accent bg-accent/15' : ROW_HOVER}`}>
                    <td className={`${TD} text-left ${me ? 'font-bold' : ''}`}>{p}</td>
                    <td className="type-body px-[8px] py-[8px]">
                      <span className="flex items-center gap-[8px]">
                        <Crest src={l?.logo} name={row.team} />
                        {l?.id && !me ? (
                          <Link href={`/sports/teams/${l.id}`} className="truncate hover:text-accent hover:underline">{row.team}</Link>
                        ) : (
                          <span className={`truncate ${me ? 'font-bold' : ''}`}>{row.team}</span>
                        )}
                      </span>
                    </td>
                    <td className={TD}>{row.played}</td>
                    <td className={TD}>{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                    <td className={`${TD} font-bold`}>{row.points}</td>
                  </tr>
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function ScorersByCompetition({ c }: { c: ClubData }) {
  const label = c.rugby ? 'Tries' : 'Goals'
  const cols = c.scorers.comps.slice(0, 4)
  const rows = c.scorers.rows.slice(0, 8)
  return (
    <section className={PANEL}>
      <PanelHead title={label} sub={`${c.season} \u00b7 by competition`} href={hrefFor(c, { tab: 'stats' })} label="Player stats" />
      {rows.length === 0 ? (
        <Empty>No {label.toLowerCase()} recorded for {c.season} yet.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className={`${TH} text-left`}>#</th>
                <th className={`${TH} text-left`}>Player</th>
                {cols.map((x) => (
                  <th key={x.id} className={TH} title={x.name}>
                    {shortComp(x.name)}
                  </th>
                ))}
                <th className={TH}>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.key} className={`ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                  <td className={`${TD} text-left`}>{i + 1}</td>
                  <td className="type-body px-[8px] py-[8px]">
                    {r.id ? (
                      <Link href={`/sports/players/${r.id}`} className="ki-card-main font-semibold text-white hover:text-accent">{r.name}</Link>
                    ) : (
                      <span className="font-semibold">{r.name}</span>
                    )}
                  </td>
                  {cols.map((x) => (
                    <td key={x.id} className={TD}>{r.by[x.id] ?? '-'}</td>
                  ))}
                  <td className={`${TD} font-bold`}>{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export function Overview({ c }: { c: ClubData }) {
  const next = S.nextUp(c.matches)
  const last = S.recent(c.matches, 5)
  const club = { id: c.id, name: c.name }
  const oppIsHome = next && String(next.homeTeam) !== String(c.id)
  return (
    <div className="grid gap-[16px]">
      <section className={PANEL}>
        <PanelHead title="Upcoming fixture" href={hrefFor(c, { tab: 'fixtures' })} label="All fixtures" />
        {next ? (
          <div className={`${TILE} ki-card ${ROW_HOVER}`}>
            <Link href={`/match/${next.id}`} className="ki-card-main grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-[16px] p-[8px]">
              <span className="flex flex-col items-center gap-[8px] text-center">
                <Crest src={c.crests[String(next.homeTeam)]} name={String(next.home)} size={48} />
                <span className="type-body font-semibold text-white">{next.home}</span>
              </span>
              <span className="text-center">
                <span className="type-title block tabular-nums text-white">
                  {next.status === 'live' || next.status === 'halftime' ? `${next.homeScore ?? 0} - ${next.awayScore ?? 0}` : clock(next.kickoff)}
                </span>
                <span className="type-mono block text-white/60">
                  {next.status === 'live' ? 'Live' : next.status === 'halftime' ? 'Half time' : day(next.kickoff)}
                </span>
              </span>
              <span className="flex flex-col items-center gap-[8px] text-center">
                <Crest src={c.crests[String(next.awayTeam)]} name={String(next.away)} size={48} />
                <span className="type-body font-semibold text-white">{next.away}</span>
              </span>
            </Link>
            <p className="type-mono px-[8px] pb-[8px] text-center text-white/60">
              {[shortComp(c.compName(next)), next.round, oppIsHome ? 'Away' : 'Home'].filter(Boolean).join(' \u00b7 ')}
            </p>
          </div>
        ) : (
          <Empty>No upcoming fixture for {c.season}.</Empty>
        )}
      </section>

      <section className={PANEL}>
        <PanelHead title="Results" sub={`Latest ${c.name} matches`} />
        {c.form && (
          <div className="px-[8px] pb-[8px]">
            <FormChips form={c.form} />
          </div>
        )}
        {last.length ? (
          <ul className="grid gap-[4px]">
            {last.map((m) => (
              <MatchRow key={m.id} m={m} club={club} crests={c.crests} />
            ))}
          </ul>
        ) : (
          <Empty>No finished matches in {c.season}.</Empty>
        )}
        {last.length > 0 && (
          <Link href={hrefFor(c, { tab: 'results' })} className="type-mono mt-[8px] block rounded-[4px] bg-white/[0.06] px-[16px] py-[12px] text-center text-white transition-colors hover:bg-accent/10 hover:text-accent motion-reduce:transition-none">
            View all results
          </Link>
        )}
      </section>

      <ScorersByCompetition c={c} />
      <MiniTable c={c} />
    </div>
  )
}

/* --------------------------------------------------- fixtures and results */
function MatchList({ c, list, empty }: { c: ClubData; list: any[]; empty: string }) {
  const club = { id: c.id, name: c.name }
  if (!list.length) return <section className={PANEL}><Empty>{empty}</Empty></section>
  const groups = new Map<string, any[]>()
  for (const m of list) {
    const k = c.compName(m) || 'Competition'
    groups.set(k, [...(groups.get(k) ?? []), m])
  }
  return (
    <div className="grid gap-[16px]">
      {[...groups].map(([name, ms]) => (
        <section key={name} className={PANEL}>
          <PanelHead title={name} sub={`${ms.length} match${ms.length === 1 ? '' : 'es'}`} />
          <ul className="grid gap-[4px]">
            {ms.map((m) => (
              <MatchRow key={m.id} m={m} club={club} crests={c.crests} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

export function Fixtures({ c }: { c: ClubData }) {
  const list = c.matches
    .filter((m) => m.status !== 'finished')
    .sort(S.byKickoff)
  return (
    <>
      <Filters c={c} withComp />
      <MatchList c={c} list={list} empty={`No upcoming fixtures for ${c.season}.`} />
    </>
  )
}

export function Results({ c }: { c: ClubData }) {
  const list = c.matches.filter((m) => m.status === 'finished').sort((a, b) => S.byKickoff(b, a))
  return (
    <>
      <Filters c={c} withComp />
      <MatchList c={c} list={list} empty={`No finished matches for ${c.season}.`} />
    </>
  )
}

/* -------------------------------------------------------------- standings */
const VIEWS: [string, string][] = [['league', 'League'], ['home', 'Home'], ['away', 'Away'], ['form', 'Form (last 5)']]

export function Standings({ c, view }: { c: ClubData; view?: string }) {
  const v = VIEWS.some(([k]) => k === view) ? String(view) : 'league'
  const tables: { group: string; rows: any[] }[] = c.views?.[v] ?? []
  const me = new Set([c.name.trim().toLowerCase()])
  return (
    <>
      <Filters c={c} />
      {!c.league || !tables.length ? (
        <section className={PANEL}><Empty>No league table for {c.season}.</Empty></section>
      ) : (
        <>
          <p className="type-mono mb-[8px] text-white/60">{c.league.name} &middot; {c.season}</p>
          <nav className="mb-[16px] flex flex-wrap gap-[4px]" aria-label="Table view">
            {VIEWS.map(([k, label]) => (
              <Link
                key={k}
                href={hrefFor(c, { tab: 'standings', view: k === 'league' ? undefined : k })}
                aria-current={v === k ? 'page' : undefined}
                className={`type-mono px-[12px] py-[8px] ${v === k ? '' : 'bg-white/[0.06] text-white hover:bg-accent/10 hover:text-accent'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="grid gap-[16px]">
            {tables.map((t) => (
              <section key={t.group} className={PANEL}>
                {t.group && <PanelHead title={t.group} />}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className={`${TH} text-left`}>#</th>
                        <th className={`${TH} text-left`}>Team</th>
                        {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
                          <th key={h} className={TH}>{h}</th>
                        ))}
                        {v === 'form' && <th className={TH}>Form</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {t.rows.map((r, i) => {
                        const mine = me.has(String(r.team).trim().toLowerCase())
                        const l = c.teamLinks[String(r.team).trim().toLowerCase()]
                        return (
                          <tr key={r.team} className={`border-t border-white/[0.13] ${mine ? 'border-l-4 border-l-accent bg-accent/15' : ROW_HOVER}`}>
                            <td className={`${TD} text-left ${mine ? 'font-bold' : ''}`}>{i + 1}</td>
                            <td className="type-body px-[8px] py-[8px]">
                              <span className="flex items-center gap-[8px]">
                                <Crest src={l?.logo} name={r.team} />
                                {l?.id && !mine ? (
                                  <Link href={`/sports/teams/${l.id}`} className="hover:text-accent hover:underline">{r.team}</Link>
                                ) : (
                                  <span className={mine ? 'font-bold' : ''}>{r.team}</span>
                                )}
                              </span>
                            </td>
                            <td className={TD}>{r.played}</td>
                            <td className={TD}>{r.won}</td>
                            <td className={TD}>{r.drawn}</td>
                            <td className={TD}>{r.lost}</td>
                            <td className={TD}>{r.gf}</td>
                            <td className={TD}>{r.ga}</td>
                            <td className={TD}>{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                            <td className={`${TD} font-bold`}>{r.points}</td>
                            {v === 'form' && <td className={TD}><FormChips form={String(r.form ?? '')} /></td>}
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ squad */
export function Squad({ c }: { c: ClubData }) {
  const groups = S.groupSquad(c.squad)
  return (
    <>
      <Filters c={c} />
      {c.coaches.length > 0 && (
        <section className={`${PANEL} mb-[16px]`}>
          <PanelHead title="Coach" />
          <ul>
            {c.coaches.map((k: any) => (
              <li key={k.id} className="px-[8px] py-[12px]">
                <p className="type-body font-semibold text-white">{k.name}</p>
                {k.nationality && (
                  <p className="type-mono text-white/60"><Flag nationality={k.nationality} withName /></p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {groups.length === 0 ? (
        <section className={PANEL}>
          <Empty>
            {c.season === c.currentSeason
              ? 'No players are registered to this club yet.'
              : `No squad can be built for ${c.season}: no line-ups or club history are recorded for it.`}
          </Empty>
        </section>
      ) : (
        <div className="grid gap-[16px]">
          {groups.map((g) => (
            <section key={g.label} className={PANEL}>
              <PanelHead title={g.label} sub={`${g.players.length}`} />
              <ul>
                {g.players.map((p: any) => (
                  <li key={p.id} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                    <Link href={`/sports/players/${p.id}`} className="ki-card-main block px-[8px] py-[12px]">
                      <span className="type-body block font-semibold text-white transition-colors group-hover:text-accent motion-reduce:transition-none">
                        {p.name}
                      </span>
                      <span className="type-mono flex items-center gap-[8px] text-white/60">
                        {p.shirtNumber != null && <span className="tabular-nums">#{p.shirtNumber}</span>}
                        <Flag nationality={p.nationality} withName />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

/* ----------------------------------------------------------- player stats */
export function Stats({ c, stat }: { c: ClubData; stat?: string }) {
  const defs = c.rugby ? S.RUGBY_STATS : S.FOOTBALL_STATS
  const full = defs.find((d) => d.key === stat)
  const posOf = (id: string | null) => (id ? String(c.known.get(id)?.position ?? '') : '')
  const nameCell = (s: S.PStat) =>
    s.id ? (
      <Link href={`/sports/players/${s.id}`} className="ki-card-main font-semibold text-white group-hover:text-accent">{s.name}</Link>
    ) : (
      <span className="font-semibold">{s.name}</span>
    )
  return (
    <>
      <Filters c={c} withComp />
      {full ? (
        <section className={PANEL}>
          <PanelHead title={full.label} sub={`${c.season}${c.compId ? ` \u00b7 ${c.seasonComps.find((x) => x.id === c.compId)?.name}` : ' \u00b7 all competitions'}`} href={hrefFor(c, { tab: 'stats' })} label="Back to all stats" />
          {(() => {
            const rows = S.top(c.stats, full.key, 200)
            return rows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={`${TH} text-left`}>#</th>
                      <th className={`${TH} text-left`}>Player</th>
                      <th className={TH}>Pos</th>
                      <th className={TH}>Apps</th>
                      <th className={TH}>{full.short}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.stat.key} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                        <td className={`${TD} text-left`}>{r.rank}</td>
                        <td className="type-body px-[8px] py-[8px]">{nameCell(r.stat)}</td>
                        <td className={TD}>{posOf(r.stat.id) || '-'}</td>
                        <td className={TD}>{r.stat.apps || '-'}</td>
                        <td className={`${TD} font-bold`}>{r.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>Nothing recorded for this statistic yet.</Empty>
            )
          })()}
        </section>
      ) : (
        <div className="grid gap-[16px] md:grid-cols-2">
          {defs.map((d) => {
            const rows = S.top(c.stats, d.key, 3)
            if (!rows.length) return null
            return (
              <section key={d.key} className={`${PANEL} min-w-0`}>
                <PanelHead title={d.label} href={hrefFor(c, { tab: 'stats', stat: d.key })} label={`All ${d.label.toLowerCase()}`} />
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr>
                        <th className={`${TH} text-left`}>#</th>
                        <th className={`${TH} text-left`}>Player</th>
                        <th className={TH}>Apps</th>
                        <th className={TH}>{d.short}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.stat.key} className={`group ki-card border-t border-white/[0.13] ${ROW_HOVER}`}>
                          <td className={`${TD} text-left`}>{r.rank}</td>
                          <td className="type-body px-[8px] py-[8px]">
                            {nameCell(r.stat)}
                            {posOf(r.stat.id) && <span className="type-mono block text-white/60">{posOf(r.stat.id)}</span>}
                          </td>
                          <td className={TD}>{r.stat.apps || '-'}</td>
                          <td className={`${TD} font-bold`}>{r.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )
          })}
          {!defs.some((d) => S.top(c.stats, d.key, 1).length) && (
            <section className={PANEL}><Empty>No player statistics for {c.season} yet.</Empty></section>
          )}
        </div>
      )}
      <p className="type-mono mt-[16px] text-white/60">
        Only finished matches count. Appearances, minutes and clean sheets need a line-up; a dash means none was entered.
      </p>
    </>
  )
}

/* ------------------------------------------------------------------- news */
export function News({ c }: { c: ClubData }) {
  return c.stories.length ? (
    <div className="grid gap-[16px] md:grid-cols-2">
      {c.stories.map((a) => (
        <StoryCard key={a.id} a={a} />
      ))}
    </div>
  ) : (
    <section className={PANEL}>
      <Empty>No stories are tagged &ldquo;{c.tagTitle}&rdquo; yet. Add the tag to an article in the admin and it appears here.</Empty>
    </section>
  )
}

export function LatestStories({ c }: { c: ClubData }) {
  if (!c.stories.length) return null
  return (
    <section className="mt-[32px]" aria-label={`Latest ${c.name} stories`}>
      <div className="mb-[8px] flex items-end justify-between gap-[8px]">
        <h2 className="type-title text-white">Latest {c.name} stories</h2>
        <Link href={hrefFor(c, { tab: 'news' })} className="type-mono text-accent hover:underline">
          All news
        </Link>
      </div>
      <div className="grid gap-[16px] md:grid-cols-3">
        {c.stories.slice(0, 3).map((a) => (
          <StoryCard key={a.id} a={a} />
        ))}
      </div>
    </section>
  )
}

