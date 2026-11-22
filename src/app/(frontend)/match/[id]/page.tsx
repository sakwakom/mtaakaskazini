/**
 * match/[id]/page.tsx
 * One match: header, then tabs via ?tab= (Details, Stats, Line-ups, Table). Stats and Line-ups only
 * show when there is data. Table is the competition table (or the match's group) from buildTables.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { buildTables } from '@/lib/standingsViews'
import { rugbyOptsOf } from '@/lib/rugbyStandings'
import { defaultFormat, formatByValue } from '@/lib/lineupFormats'
import { STAT_DEFS, statKind } from '@/lib/matchStats'
import { AssistIcon } from '@/components/AssistIcon'
import { sportKind } from '@/lib/matchLists'
import { PublicMatchInsights } from '@/components/dataEngine/PublicMatchInsights'

export const revalidate = 60
export const metadata = { title: 'Match' }

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const nameOf = (v: any) => (v && typeof v === 'object' ? String(v.name ?? '') : '')
const logoOf = (t: any) => (t && typeof t === 'object' && t.logo && typeof t.logo === 'object' ? t.logo.url : null)
const asList = (v: any): any[] => (Array.isArray(v) ? v : [])
const HALF: Record<string, number> = { 'football-11': 45, 'football-5': 45, 'rugby-15': 40, 'rugby-7': 7, basketball: 24, hockey: 35 }
const MARK: Record<string, { t: string; c: string; label: string }> = {
  goal: { t: 'G', c: 'text-emerald-500', label: 'Goal' },
  assist: { t: 'A', c: 'text-accent', label: 'Assist' },
  'field-goal': { t: 'FG', c: 'text-emerald-500', label: 'Field goal' },
  'three-pointer': { t: '3P', c: 'text-emerald-500', label: 'Three-pointer' },
  'free-throw': { t: 'FT', c: 'text-emerald-500', label: 'Free throw' },
  penalty: { t: 'P', c: 'text-emerald-500', label: 'Penalty' },
  'own-goal': { t: 'OG', c: 'text-red-500', label: 'Own goal' },
  try: { t: 'T', c: 'text-emerald-500', label: 'Try' },
  conversion: { t: 'C', c: 'text-emerald-500', label: 'Conversion' },
  'conversion-missed': { t: 'Cx', c: 'text-red-500', label: 'Missed conversion' },
  'penalty-missed': { t: 'Px', c: 'text-red-500', label: 'Missed penalty' },
  'drop-goal': { t: 'DG', c: 'text-emerald-500', label: 'Drop goal' },
  'drop-goal-missed': { t: 'DGx', c: 'text-red-500', label: 'Missed drop goal' },
  yellow: { t: 'YC', c: 'text-yellow-500', label: 'Yellow card' },
  'second-yellow': { t: '2Y', c: 'text-red-500', label: 'Red card (second yellow)' },
  red: { t: 'RC', c: 'text-red-500', label: 'Red card' },
  sub: { t: 'SUB', c: 'text-accent', label: 'Substitution' },
}
const when = (d: string) =>
  new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })

export default async function MatchPage({ params, searchParams }: Props) {
  const { id } = await params
  const sp = await searchParams
  const mid = Number(id)
  if (!Number.isInteger(mid)) notFound()
  const payload = await getPayloadClient()
  const m: any = await payload.findByID({ collection: 'matches', id: mid, depth: 2, overrideAccess: true }).catch(() => null)
  if (!m || m.hidden) notFound()

  const comp = typeof m.competition === 'object' ? m.competition : null
  const sportSlug = comp && typeof comp.sport === 'object' ? String(comp.sport?.slug ?? '') : ''
  const lineups = (
    await payload.find({ collection: 'lineups', where: { match: { equals: mid } }, depth: 2, limit: 4, pagination: false })
  ).docs as any[]
  const fmt = formatByValue(lineups[0]?.format) ?? formatByValue(comp?.lineupFormat) ?? defaultFormat(sportSlug)
  const halfLen = HALF[fmt.value] ?? 45
  const events: any[] = asList(m.events).filter((e) => e.team === 'home' || e.team === 'away')
  const started = ['live', 'halftime', 'finished'].includes(m.status)
  const kind = statKind(sportSlug)
  const iconKind = sportKind(sportSlug)
  const entered = asList(m.teamStats)
  const qs = asList(m.periodScores)
  type SRow = { label: string; h: number; a: number; hOf?: number | null; aOf?: number | null }
  const statRows: SRow[] = []
  if (kind)
    for (const d of STAT_DEFS[kind]) {
      const r = entered.find((x) => x.key === d.key)
      if (r && (r.home != null || r.away != null))
        statRows.push({ label: d.label, h: r.home ?? 0, a: r.away ?? 0, hOf: d.of ? r.homeOf : null, aOf: d.of ? r.awayOf : null })
    }
  const evDefs: [string, string[]][] = [
    ['Goals', ['goal', 'penalty']], ['Tries', ['try']], ['Conversions', ['conversion']],
    ['Missed conversions', ['conversion-missed']], ['Penalties scored', ['penalty']],
    ['Penalties missed', ['penalty-missed']], ['Drop goals', ['drop-goal']], ['Own goals', ['own-goal']],
    ['Yellow cards', ['yellow']], ['Red cards', ['red', 'second-yellow']],
    ['Substitutions', ['sub']],
  ]
  {
    const ah = events.filter((e) => e.team === 'home' && (e.type === 'assist' || e.assistRef)).length
    const aa = events.filter((e) => e.team === 'away' && (e.type === 'assist' || e.assistRef)).length
    if (ah + aa > 0 && !statRows.some((r) => r.label === 'Assists')) statRows.push({ label: 'Assists', h: ah, a: aa })
  }
  for (const [label, types] of evDefs) {
    const h = events.filter((e) => e.team === 'home' && types.includes(e.type)).length
    const a = events.filter((e) => e.team === 'away' && types.includes(e.type)).length
    if (h + a > 0) statRows.push({ label, h, a })
  }

  const tabs: [string, string][] = [['details', 'Details']]
  const amRes = await payload.find({
    collection: 'agent-matches',
    where: {
      and: [
        { globalMatch: { equals: mid } },
        { or: [{ liveSyncApproved: { equals: true } }, { approvalStatus: { equals: 'approved' } }] },
      ],
    },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  }).catch(() => ({ docs: [] }))
  const engineStats = (amRes.docs[0] as any)?.compiledStats ?? null

  if (statRows.length || engineStats) tabs.push(['stats', 'Stats'])
  if (lineups.length) tabs.push(['lineups', 'Line-ups'])
  tabs.push(['table', 'Table'])
  const tab = tabs.some(([k]) => k === sp.tab) ? (sp.tab as string) : 'details'

  const homeName = nameOf(m.homeTeam) || m.home
  const awayName = nameOf(m.awayTeam) || m.away
  const Crest = ({ t }: { t: any }) => {
    const u = logoOf(t)
    return u ? <img src={u} alt="" className="h-12 w-12 object-contain" /> : <span className="h-12 w-12" aria-hidden="true" />
  }

  let body: React.ReactNode = null

  if (tab === 'details') {
    const sorted = [...events].sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999))
    const timed = (e: any) => typeof e.minute === 'number'
    const periods: { title: string; list: any[] }[] = []
    if (fmt.value === 'basketball') {
      const Q = 15
      for (let q = 1; q <= 4; q++)
        periods.push({
          title: `Quarter ${q}`,
          list: sorted.filter((e) => timed(e) && (q === 1 || e.minute > (q - 1) * Q) && e.minute <= q * Q),
        })
      const late = sorted.filter((e) => timed(e) && e.minute > 4 * Q)
      const otN = Math.max(0, ...late.map((e) => Math.ceil((e.minute - 4 * Q) / 5)))
      for (let o = 1; o <= otN; o++)
        periods.push({
          title: otN === 1 ? 'Overtime' : `Overtime ${o}`,
          list: late.filter((e) => Math.ceil((e.minute - 4 * Q) / 5) === o),
        })
      periods.push({ title: 'Minute not recorded', list: sorted.filter((e) => !timed(e)) })
    } else {
      periods.push({ title: 'First half', list: sorted.filter((e) => timed(e) && e.minute <= halfLen) })
      periods.push({ title: 'Second half', list: sorted.filter((e) => !(timed(e) && e.minute <= halfLen)) })
    }
    const used = [...new Set(events.map((e) => e.type))].filter((t) => MARK[t])
    const Row = ({ e }: { e: any }) => {
      const mk = MARK[e.type]
      if (!mk) return null
      const on = String(e.player ?? '').trim() || nameOf(e.playerRef) || 'Unknown'
      const off = nameOf(e.offRef)
      const cell = (
        <span className="flex flex-col">
          {e.type === 'sub' ? (
            <>
              <span className="text-red-500">{off || '?'}</span>
              <span className="text-emerald-500">{on}</span>
            </>
          ) : (
            <><span>{on}{e.type === 'own-goal' ? ' (OG)' : ''}</span>{nameOf(e.assistRef) && <span className="flex items-center gap-1 text-xs text-accent"><AssistIcon kind={iconKind} />{nameOf(e.assistRef)}</span>}</>
          )}
        </span>
      )
      const chip = <span className={`kicker font-mono ${mk.c}`} title={mk.label}>{mk.t}</span>
      const home = e.team === 'home'
      return (
        <li className="grid grid-cols-[1fr_3rem_1fr] items-center gap-2 border-b border-rule py-2 text-sm">
          <span className="flex items-center justify-end gap-2 text-right">{home && <>{cell}{chip}</>}</span>
          <span className="kicker text-center font-mono tabular-nums text-neutral-600 dark:text-neutral-300">{typeof e.minute === 'number' ? `${e.minute}'` : ''}</span>
          <span className="flex items-center gap-2">{!home && <>{chip}{cell}</>}</span>
        </li>
      )
    }
    const Half = ({ title, list }: { title: string; list: any[] }) =>
      list.length ? (
        <section className="mb-4">
          <h2 className="kicker mb-1 border border-rule bg-neutral-50 py-1 text-center dark:bg-neutral-900">{title}</h2>
          <ul>{list.map((e, i) => <Row key={i} e={e} />)}</ul>
        </section>
      ) : null
    body = events.length === 0 ? (
      <p className="kicker text-neutral-600 dark:text-neutral-300">{started ? 'No events recorded for this match.' : 'Events appear once the match starts.'}</p>
    ) : (
      <>
        {periods.map((p) => <Half key={p.title} title={p.title} list={p.list} />)}
        <div className="rounded-sm border border-rule p-3">
          <p className="kicker mb-2">Legend</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            {used.map((t) => (
              <li key={t}><span className={`kicker font-mono ${MARK[t].c}`}>{MARK[t].t}</span> {MARK[t].label}</li>
            ))}
          </ul>
        </div>
      </>
    )
  }

  if (tab === 'stats') {
    const fmtV = (v: number, of?: number | null) => (of != null ? `${v}/${of}` : String(v))
    const pctV = (v: number, of?: number | null) => (of ? `${Math.round((v / of) * 100)}%` : '')
    body = (
      <>
      <ul className="space-y-4">
        {statRows.map((r) => {
          const tot = r.h + r.a
          return (
            <li key={r.label}>
              <div className="flex items-baseline justify-between font-mono tabular-nums">
                <strong>{fmtV(r.h, r.hOf)} <span className="text-xs font-normal text-neutral-600 dark:text-neutral-300">{pctV(r.h, r.hOf)}</span></strong>
                <span className="kicker flex items-center gap-1 font-sans">{r.label === 'Assists' && <AssistIcon kind={iconKind} />}{r.label}</span>
                <strong><span className="text-xs font-normal text-neutral-600 dark:text-neutral-300">{pctV(r.a, r.aOf)}</span> {fmtV(r.a, r.aOf)}</strong>
              </div>
              <div className="mt-1 flex h-2 gap-1" aria-hidden="true">
                <div className="flex flex-1 justify-end bg-neutral-200 dark:bg-neutral-800"><div className="h-2 bg-accent transition-all duration-700 ease-out" style={{ width: `${tot ? (r.h / tot) * 100 : 0}%` }} /></div>
                <div className="flex-1 bg-neutral-200 dark:bg-neutral-800"><div className="h-2 bg-emerald-600 transition-all duration-700 ease-out" style={{ width: `${tot ? (r.a / tot) * 100 : 0}%` }} /></div>
              </div>
            </li>
          )
        })}
      </ul>
      {engineStats && <PublicMatchInsights homeName={homeName} awayName={awayName} stats={engineStats} />}
      </>
    )
  }

  if (tab === 'lineups') {
    const side = (s: 'home' | 'away') => {
      const l = lineups.find((x) => x.side === s)
      if (!l) return <p className="kicker text-neutral-600 dark:text-neutral-300">No line-up yet.</p>
      const label = (r: any) => {
        const p = r?.player && typeof r.player === 'object' ? r.player : null
        const num = p?.shirtNumber ?? p?.shirt ?? p?.number
        return `${num != null ? `${num}  ` : ''}${p?.name ?? r?.newName ?? ''}`.trim()
      }
      const starters = [
        ...(l.goalkeeper && typeof l.goalkeeper === 'object' ? [{ player: l.goalkeeper }] : []),
        ...asList(l.starting),
        ...asList(l.startingMore),
      ]
      const subs = events.filter((e) => e.team === s && e.type === 'sub').sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999))
      return (
        <div>
          <h3 className="headline mb-2 text-xl">{s === 'home' ? homeName : awayName}</h3>
          <p className="kicker mb-1">Starting</p>
          <ul className="mb-3 text-sm">{starters.map((r, i) => <li key={i} className="border-b border-rule py-1">{label(r)}</li>)}</ul>
          <p className="kicker mb-1">Substitutes</p>
          <ul className="mb-3 text-sm">{asList(l.substitutes).map((r, i) => <li key={i} className="border-b border-rule py-1">{label(r)}</li>)}</ul>
          {subs.length > 0 && (
            <>
              <p className="kicker mb-1">Substitutions</p>
              <ul className="text-sm">
                {subs.map((e, i) => (
                  <li key={i} className="flex gap-3 border-b border-rule py-1">
                    <span className="kicker w-10 font-mono tabular-nums">{typeof e.minute === 'number' ? `${e.minute}'` : ''}</span>
                    <span><span className="text-emerald-500">{String(e.player ?? '').trim() || nameOf(e.playerRef)}</span> on, <span className="text-red-500">{nameOf(e.offRef) || '?'}</span> off</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )
    }
    body = <div className="grid gap-8 md:grid-cols-2">{side('home')}{side('away')}</div>
  }

  if (tab === 'table') {
    const cmp: any = await payload
      .findByID({ collection: 'competitions', id: idOf(m.competition), depth: 1, select: { pointsWin: true, pointsDraw: true, rugbyPoints: true, entries: true } as any })
      .catch(() => null)
    const rugbyOpts = rugbyOptsOf(cmp)
    const all = (
      await payload.find({
        collection: 'matches',
        where: { and: [{ competition: { equals: idOf(m.competition) } }, { hidden: { not_equals: true } }] },
        select: { home: true, away: true, homeScore: true, awayScore: true, status: true, group: true, resultType: true, round: true, homeTries: true, awayTries: true, ...(rugbyOpts ? { events: true } : {}) } as any,
        limit: 5000,
        depth: 0,
        pagination: false,
      })
    ).docs as any[]
    let tables = buildTables(all, cmp?.pointsWin ?? 3, cmp?.pointsDraw ?? 1, rugbyOpts).league
    if (m.group) tables = tables.filter((t) => t.group === m.group)
    const mine = new Set([String(m.home ?? homeName).trim().toLowerCase(), String(m.away ?? awayName).trim().toLowerCase()])
    body = tables.length === 0 ? (
      <p className="kicker text-neutral-600 dark:text-neutral-300">No table yet.</p>
    ) : (
      <div className="space-y-6">
        {tables.map((t) => (
          <div key={t.group} className="overflow-x-auto rounded-sm border border-rule">
            {t.group && <p className="kicker border-b border-rule px-3 py-2">{t.group}</p>}
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-50 text-left text-[10px] uppercase tracking-widest dark:bg-neutral-900">
                  <th className="px-3 py-2">#</th><th className="py-2 pr-3">Team</th>
                  {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => <th key={h} className="py-2 pr-3 text-right">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {t.rows.map((r, i) => {
                  const on = mine.has(r.team.trim().toLowerCase())
                  return (
                    <tr key={r.team} className={`border-t border-rule font-mono tabular-nums ${on ? 'bg-accent/10 font-bold' : ''}`}>
                      <td className={`px-3 py-2 ${on ? 'border-l-4 border-l-accent' : ''}`}>{i + 1}</td>
                      <td className="py-2 pr-3 font-sans">{r.team}</td>
                      {[r.played, r.won, r.drawn, r.lost, r.gf, r.ga, r.gd, r.points].map((v, j) => <td key={j} className="py-2 pr-3 text-right">{v}</td>)}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    )
  }

  const odd = m.resultType && m.resultType !== 'normal' ? String(m.resultType) : ''
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-3 flex items-center justify-between gap-3">
        <Link href={`/livescores?c=${idOf(m.competition)}&tab=results`} className="kicker transition-colors hover:text-accent hover:underline">
          {comp?.name ?? 'Competition'}{m.round ? ` · ${m.round}` : ''}
        </Link>
        <span className="kicker font-mono tabular-nums text-neutral-600 dark:text-neutral-300">{m.kickoff ? when(m.kickoff) : ''}</span>
      </div>
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-ink pb-4">
        <div className="flex flex-col items-center gap-2 text-center"><Crest t={m.homeTeam} /><strong>{homeName}</strong></div>
        <div className="text-center">
          {started ? (
            <p className="headline font-mono text-4xl tabular-nums">{m.homeScore ?? 0} - {m.awayScore ?? 0}</p>
          ) : (
            <p className="kicker">vs</p>
          )}
          <p className="kicker text-neutral-600 dark:text-neutral-300">{m.status === 'finished' ? 'Full time' : m.status}</p>
          {odd && <p className="kicker text-yellow-500">{odd}</p>}
        </div>
        <div className="flex flex-col items-center gap-2 text-center"><Crest t={m.awayTeam} /><strong>{awayName}</strong></div>
      </div>
      {qs.length > 0 && (
        <div className="mb-4 overflow-x-auto rounded-sm border border-rule">
          <table className="w-full font-mono text-sm tabular-nums">
            <thead>
              <tr className="bg-neutral-50 text-[10px] uppercase tracking-widest dark:bg-neutral-900">
                <th className="px-3 py-2 text-left font-sans">Team</th>
                {qs.map((q, i) => <th key={i} className="px-3 py-2 text-right">{q.label}</th>)}
                <th className="px-3 py-2 text-right">T</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-rule">
                <td className="px-3 py-2 font-sans">{homeName}</td>
                {qs.map((q, i) => <td key={i} className="px-3 py-2 text-right">{q.home}</td>)}
                <td className="px-3 py-2 text-right font-bold">{m.homeScore ?? qs.reduce((a, q) => a + (q.home ?? 0), 0)}</td>
              </tr>
              <tr className="border-t border-rule">
                <td className="px-3 py-2 font-sans">{awayName}</td>
                {qs.map((q, i) => <td key={i} className="px-3 py-2 text-right">{q.away}</td>)}
                <td className="px-3 py-2 text-right font-bold">{m.awayScore ?? qs.reduce((a, q) => a + (q.away ?? 0), 0)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <nav aria-label="Match sections" className="mb-5 flex gap-1 overflow-x-auto">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`/match/${mid}?tab=${k}`} aria-current={tab === k ? 'page' : undefined}
            className={`kicker whitespace-nowrap border-b-4 px-3 py-3 transition-colors ${tab === k ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}>
            {l}
          </Link>
        ))}
      </nav>
      {body}
    </div>
  )
}
