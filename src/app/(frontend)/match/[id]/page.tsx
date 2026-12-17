/**
 * match/[id]/page.tsx
 *  polished match page in Pacer dark theme.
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
const logoOf = (t: any) =>
  t && typeof t === 'object' && t.logo && typeof t.logo === 'object' ? t.logo.url : null
const asList = (v: any): any[] => (Array.isArray(v) ? v : [])
const HALF: Record<string, number> = {
  'football-11': 45,
  'football-5': 45,
  'rugby-15': 40,
  'rugby-7': 7,
  basketball: 24,
  hockey: 35,
}

const MARK: Record<string, { t: string; c: string; label: string }> = {
  goal: { t: 'G', c: 'text-[#83c68e]', label: 'Goal' },
  assist: { t: 'A', c: 'text-[#83c68e]', label: 'Assist' },
  'field-goal': { t: 'FG', c: 'text-[#83c68e]', label: 'Field goal' },
  'three-pointer': { t: '3P', c: 'text-[#83c68e]', label: 'Three-pointer' },
  'free-throw': { t: 'FT', c: 'text-[#83c68e]', label: 'Free throw' },
  penalty: { t: 'P', c: 'text-[#83c68e]', label: 'Penalty' },
  'own-goal': { t: 'OG', c: 'text-red-400', label: 'Own goal' },
  try: { t: 'T', c: 'text-[#83c68e]', label: 'Try' },
  conversion: { t: 'C', c: 'text-[#83c68e]', label: 'Conversion' },
  'conversion-missed': { t: 'Cx', c: 'text-red-400', label: 'Missed conversion' },
  'penalty-missed': { t: 'Px', c: 'text-red-400', label: 'Missed penalty' },
  'drop-goal': { t: 'DG', c: 'text-[#83c68e]', label: 'Drop goal' },
  'drop-goal-missed': { t: 'DGx', c: 'text-red-400', label: 'Missed drop goal' },
  yellow: { t: 'YC', c: 'text-yellow-400', label: 'Yellow card' },
  'second-yellow': { t: '2Y', c: 'text-red-400', label: 'Red card (second yellow)' },
  red: { t: 'RC', c: 'text-red-400', label: 'Red card' },
  sub: { t: 'SUB', c: 'text-[#83c68e]', label: 'Substitution' },
}

function PlayerLink({ r, children }: { r: any; children: React.ReactNode }) {
  const pid = r && typeof r === 'object' ? r.id : r
  return pid ? (
    <Link href={`/sports/players/${pid}`} className="transition-colors hover:text-[#83c68e] hover:underline">{children}</Link>
  ) : (
    <>{children}</>
  )
}
const SVG = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
function EvIcon({ type, kind, fallback }: { type: string; kind: any; fallback: string }) {
  if (type === 'goal' || type === 'penalty' || type === 'own-goal')
    return (
      <svg {...SVG} className="h-4 w-4 shrink-0"><circle cx="12" cy="12" r="9" /><path d="M12 8l3.5 2.5-1.3 4h-4.4l-1.3-4z" /></svg>
    )
  if (type === 'yellow' || type === 'red' || type === 'second-yellow')
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-4 shrink-0"><rect x="6" y="3" width="12" height="18" rx="1" fill={type === 'yellow' ? '#eab308' : '#ef4444'} /></svg>
    )
  if (type === 'sub')
    return (
      <svg {...SVG} className="h-4 w-4 shrink-0"><path d="M7 20V4M3 8l4-4 4 4" stroke="#10b981" /><path d="M17 4v16M13 16l4 4 4-4" stroke="#ef4444" /></svg>
    )
  if (type === 'assist') return <AssistIcon kind={kind} />
  return <span className="font-mono text-[10px] font-bold">{fallback}</span>
}
const when = (d: string) =>
  new Date(d).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })

export default async function MatchPage({ params, searchParams }: Props) {
  const { id } = await params
  const sp = await searchParams
  const mid = Number(id)
  if (!Number.isInteger(mid)) notFound()
  const payload = await getPayloadClient()
  const m: any = await payload
    .findByID({ collection: 'matches', id: mid, depth: 2, overrideAccess: true })
    .catch(() => null)
  if (!m || m.hidden) notFound()

  const comp = typeof m.competition === 'object' ? m.competition : null
  const sportSlug = comp && typeof comp.sport === 'object' ? String(comp.sport?.slug ?? '') : ''
  const lineups = (
    await payload.find({
      collection: 'lineups',
      where: { match: { equals: mid } },
      depth: 2,
      limit: 4,
      pagination: false,
    })
  ).docs as any[]
  const fmt =
    formatByValue(lineups[0]?.format) ??
    formatByValue(comp?.lineupFormat) ??
    defaultFormat(sportSlug)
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
        statRows.push({
          label: d.label,
          h: r.home ?? 0,
          a: r.away ?? 0,
          hOf: d.of ? r.homeOf : null,
          aOf: d.of ? r.awayOf : null,
        })
    }
  const evDefs: [string, string[]][] = [
    ['Goals', ['goal', 'penalty']],
    ['Tries', ['try']],
    ['Conversions', ['conversion']],
    ['Missed conversions', ['conversion-missed']],
    ['Penalties scored', ['penalty']],
    ['Penalties missed', ['penalty-missed']],
    ['Drop goals', ['drop-goal']],
    ['Own goals', ['own-goal']],
    ['Yellow cards', ['yellow']],
    ['Red cards', ['red', 'second-yellow']],
    ['Substitutions', ['sub']],
  ]
  {
    const ah = events.filter(
      (e) => e.team === 'home' && (e.type === 'assist' || e.assistRef),
    ).length
    const aa = events.filter(
      (e) => e.team === 'away' && (e.type === 'assist' || e.assistRef),
    ).length
    if (ah + aa > 0 && !statRows.some((r) => r.label === 'Assists'))
      statRows.push({ label: 'Assists', h: ah, a: aa })
  }
  for (const [label, types] of evDefs) {
    const h = events.filter((e) => e.team === 'home' && types.includes(e.type)).length
    const a = events.filter((e) => e.team === 'away' && types.includes(e.type)).length
    if (h + a > 0) statRows.push({ label, h, a })
  }

  const tabs: [string, string][] = [['details', 'Details']]
  const amRes = await payload
    .find({
      collection: 'agent-matches',
      where: {
        and: [
          { globalMatch: { equals: mid } },
          {
            or: [
              { liveSyncApproved: { equals: true } },
              { approvalStatus: { equals: 'approved' } },
            ],
          },
        ],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => ({ docs: [] }))
  const engineStats = (amRes.docs[0] as any)?.compiledStats ?? null

  const hId = idOf(m.homeTeam)
  const aId = idOf(m.awayTeam)
  const h2h: any[] =
    hId && aId
      ? (
          await payload
            .find({
              collection: 'matches',
              where: { and: [
                { status: { equals: 'finished' } },
                { hidden: { not_equals: true } },
                { id: { not_equals: mid } },
                { or: [
                  { and: [{ homeTeam: { equals: hId } }, { awayTeam: { equals: aId } }] },
                  { and: [{ homeTeam: { equals: aId } }, { awayTeam: { equals: hId } }] },
                ] },
              ] } as any,
              sort: '-kickoff', limit: 50, depth: 1, pagination: false, overrideAccess: true,
            })
            .catch(() => ({ docs: [] }))
        ).docs
      : []
  if (statRows.length || engineStats) tabs.push(['stats', 'Stats'])
  if (lineups.length || !started) tabs.push(['lineups', 'Line-ups'])
  if (h2h.length) tabs.push(['h2h', 'H2H'])
  tabs.push(['table', 'Table'])
  const tab = tabs.some(([k]) => k === sp.tab) ? (sp.tab as string) : 'details'

  const homeName = nameOf(m.homeTeam) || m.home
  const awayName = nameOf(m.awayTeam) || m.away
  const Crest = ({ t, size = 80 }: { t: any; size?: number }) => {
    const u = logoOf(t)
    const img = u ? (
      <img src={u} alt="" style={{ width: size, height: size }} className="object-contain" />
    ) : (
      <span style={{ width: size, height: size }} aria-hidden="true" />
    )
    const tid = idOf(t)
    return tid ? (
      <Link
        href={`/sports/teams/${tid}`}
        aria-label={`${nameOf(t) || 'Team'} club page`}
        title={`${nameOf(t) || 'Team'} club page`}
      >
        {img}
      </Link>
    ) : (
      img
    )
  }

  const TeamLink = ({ t, children }: { t: any; children: React.ReactNode }) => {
    const tid = idOf(t)
    return tid ? (
      <Link href={`/sports/teams/${tid}`} className="transition-colors hover:text-[#83c68e]">
        {children}
      </Link>
    ) : (
      <>{children}</>
    )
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
          list: sorted.filter(
            (e) => timed(e) && (q === 1 || e.minute > (q - 1) * Q) && e.minute <= q * Q,
          ),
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
      periods.push({
        title: 'First half',
        list: sorted.filter((e) => timed(e) && e.minute <= halfLen),
      })
      periods.push({
        title: 'Second half',
        list: sorted.filter((e) => !(timed(e) && e.minute <= halfLen)),
      })
    }
    const used = [...new Set(events.map((e) => e.type))].filter((t) => MARK[t])
    const Row = ({ e }: { e: any }) => {
      const mk = MARK[e.type]
      if (!mk) return null
      const on = String(e.player ?? '').trim() || nameOf(e.playerRef) || 'Unknown'
      const off = nameOf(e.offRef)
      const cell = (
        <span className="flex flex-col leading-tight">
          {e.type === 'sub' ? (
            <>
              <span className="text-red-400 text-sm"><PlayerLink r={e.offRef}>{off || '?'}</PlayerLink></span>
              <span className="text-[#83c68e] text-sm"><PlayerLink r={e.playerRef}>{on}</PlayerLink></span>
            </>
          ) : (
            <>
              <span className="text-white text-sm"><PlayerLink r={e.playerRef}>{on}</PlayerLink>{e.type === 'own-goal' ? ' (OG)' : ''}</span>
              {nameOf(e.assistRef) && (
                <span className="flex items-center gap-1 text-[11px] text-[#83c68e]/70">
                  <AssistIcon kind={iconKind} /><PlayerLink r={e.assistRef}>{nameOf(e.assistRef)}</PlayerLink>
                </span>
              )}
            </>
          )}
        </span>
      )
      const chip = (<span className={`${mk.c} inline-flex items-center`} title={mk.label} aria-label={mk.label}><EvIcon type={e.type} kind={iconKind} fallback={mk.t} /></span>)
      const home = e.team === 'home'
      return (
        <li className="grid grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] sm:grid-cols-[1fr_3.5rem_1fr] items-center gap-1.5 sm:gap-2 border-b border-dotted border-white/10 py-3 last:border-0">
          <span className="flex min-w-0 items-center justify-end gap-1.5 sm:gap-2 text-right">
            {home && (
              <>
                {cell}
                {chip}
              </>
            )}
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums text-white/40 text-center">
            {typeof e.minute === 'number' ? `${e.minute}'` : ''}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            {!home && (
              <>
                {chip}
                {cell}
              </>
            )}
          </span>
        </li>
      )
    }
    const Half = ({ title, list }: { title: string; list: any[] }) =>
      list.length ? (
        <section className="mb-6">
          <h2 className="type-mono text-white/40 border-b border-dotted border-white/15 py-2 mb-2">
            {title}
          </h2>
          <ul>
            {list.map((e, i) => (
              <Row key={i} e={e} />
            ))}
          </ul>
        </section>
      ) : null
    body =
      events.length === 0 ? (
        <p className="type-mono text-white/50">
          {started ? 'No events recorded for this match.' : 'Events appear once the match starts.'}
        </p>
      ) : (
        <>
          {periods.map((p) => (
            <Half key={p.title} title={p.title} list={p.list} />
          ))}
          <div className="mt-6 border border-dotted border-white/15 p-4">
            <p className="type-mono text-white/40 mb-3">Legend</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {used.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className={`${MARK[t].c} inline-flex items-center`}><EvIcon type={t} kind={iconKind} fallback={MARK[t].t} /></span>
                  <span className="type-body text-white/60">{MARK[t].label}</span>
                </li>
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
        <ul className="space-y-6">
          {statRows.map((r) => {
            const tot = r.h + r.a
            const hPct = tot ? (r.h / tot) * 100 : 0
            const aPct = tot ? (r.a / tot) * 100 : 0
            return (
              <li key={r.label}>
                {/* Values row */}
                <div className="flex items-baseline justify-between mb-2">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[18px] font-bold tabular-nums text-white">
                      {fmtV(r.h, r.hOf)}
                    </span>
                    {pctV(r.h, r.hOf) && (
                      <span className="font-mono text-[11px] text-white/40">
                        {pctV(r.h, r.hOf)}
                      </span>
                    )}
                  </div>
                  <span className="type-mono text-white/50 text-center flex items-center gap-1">
                    {r.label === 'Assists' && <AssistIcon kind={iconKind} />}
                    {r.label}
                  </span>
                  <div className="flex items-baseline gap-2">
                    {pctV(r.a, r.aOf) && (
                      <span className="font-mono text-[11px] text-white/40">
                        {pctV(r.a, r.aOf)}
                      </span>
                    )}
                    <span className="font-mono text-[18px] font-bold tabular-nums text-white">
                      {fmtV(r.a, r.aOf)}
                    </span>
                  </div>
                </div>
                {/* Split bar: home grows from center-left, away grows from center-right */}
                <div className="flex h-3 gap-1" aria-hidden="true">
                  <div className="flex flex-1 justify-end bg-white/10">
                    <div
                      className="h-full bg-[#83c68e] transition-all duration-700 ease-out"
                      style={{ width: `${hPct}%` }}
                    />
                  </div>
                  <div className="flex flex-1 bg-white/10">
                    <div
                      className="h-full bg-white/70 transition-all duration-700 ease-out"
                      style={{ width: `${aPct}%` }}
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        {engineStats && (
          <PublicMatchInsights homeName={homeName} awayName={awayName} stats={engineStats} />
        )}
      </>
    )
  }

  if (tab === 'lineups') {
    const side = (s: 'home' | 'away') => {
      const l = lineups.find((x) => x.side === s)
      if (!l) return <p className="type-mono text-white/40">Line-up not announced yet.</p>
      const label = (r: any) => {
        const p = r?.player && typeof r.player === 'object' ? r.player : null
        const num = p?.shirtNumber ?? p?.shirt ?? p?.number
        return `${num != null ? `${num}` : ''}|${p?.name ?? r?.newName ?? ''}`.trim()
      }
      const renderPlayer = (r: any, i: number) => {
        const raw = label(r)
        const [num, name] = raw.split('|')
        return (
          <li
            key={i}
            className="flex items-center gap-3 border-b border-dotted border-white/10 py-2 last:border-0"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center font-mono text-[11px] font-bold text-[#101a14] bg-[#83c68e] rounded-sm">
              {num || '—'}
            </span>
            <span className="type-body text-white"><PlayerLink r={r?.player}>{name}</PlayerLink></span>
          </li>
        )
      }
      const starters = [
        ...(l.goalkeeper && typeof l.goalkeeper === 'object' ? [{ player: l.goalkeeper }] : []),
        ...asList(l.starting),
        ...asList(l.startingMore),
      ]
      const subs = events
        .filter((e) => e.team === s && e.type === 'sub')
        .sort((a, b) => (a.minute ?? 999) - (b.minute ?? 999))
      return (
        <div className="border border-dotted border-white/15 p-5">
          <div className="mb-4 flex items-center gap-3 pb-3 border-b border-dotted border-white/15">
            <Crest t={s === 'home' ? m.homeTeam : m.awayTeam} size={40} />
            <h3 className="type-title text-white">
              <TeamLink t={s === 'home' ? m.homeTeam : m.awayTeam}>{s === 'home' ? homeName : awayName}</TeamLink>
            </h3>
          </div>
          <p className={`type-mono mb-2 ${l.complete === true ? 'text-[#83c68e]' : 'text-yellow-500'}`}>{l.complete === true ? 'Confirmed lineup' : 'Draft lineup'}</p>
          <p className="type-mono text-white/40 mb-2">Starting XI</p>
          <ul className="mb-6">{starters.map(renderPlayer)}</ul>
          <p className="type-mono text-white/40 mb-2">Substitutes</p>
          <ul className="mb-4">{asList(l.substitutes).map(renderPlayer)}</ul>
          {subs.length > 0 && (
            <>
              <p className="type-mono text-white/40 mb-2">Substitutions</p>
              <ul>
                {subs.map((e, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 border-b border-dotted border-white/10 py-2 last:border-0"
                  >
                    <span className="font-mono text-[11px] tabular-nums text-white/40 w-10">
                      {typeof e.minute === 'number' ? `${e.minute}'` : ''}
                    </span>
                    <span className="type-body text-white/60">
                      <span className="text-[#83c68e]"><PlayerLink r={e.playerRef}>{String(e.player ?? '').trim() || nameOf(e.playerRef)}</PlayerLink></span>{' '}
                      on, <span className="text-red-400">{nameOf(e.offRef) || '?'}</span> off
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )
    }
    body = (
      <div className="grid gap-6 md:grid-cols-2">
        {side('home')}
        {side('away')}
      </div>
    )
  }

  if (tab === 'h2h') {
    let hw = 0
    let aw = 0
    let dr = 0
    for (const x of h2h) {
      const hg = Number(x.homeScore ?? 0)
      const ag = Number(x.awayScore ?? 0)
      if (hg === ag) { dr++; continue }
      const winner = hg > ag ? idOf(x.homeTeam) : idOf(x.awayTeam)
      if (String(winner) === String(hId)) hw++
      else aw++
    }
    const tile = (n: number, label: string) => (
      <div className="border border-dotted border-white/15 p-3 text-center">
        <p className="font-mono text-3xl font-bold tabular-nums text-white">{n}</p>
        <p className="type-mono text-white/40">{label}</p>
      </div>
    )
    body = (
      <>
        <div className="mb-5 grid grid-cols-1 sm:grid-cols-3 gap-3">{tile(hw, `${homeName} wins`)}{tile(dr, 'Draws')}{tile(aw, `${awayName} wins`)}</div>
        <ul>
          {h2h.map((x) => (
            <li key={x.id}>
              <Link href={`/match/${x.id}`} title={nameOf(x.competition)} className="grid grid-cols-[4rem_minmax(0,1fr)_auto_minmax(0,1fr)] sm:grid-cols-[5.5rem_1fr_auto_1fr] items-center gap-2 sm:gap-3 border-b border-dotted border-white/10 px-2 py-3 text-xs sm:text-sm transition-colors hover:bg-accent/10 motion-reduce:transition-none">
                <span className="font-mono text-[10px] sm:text-[11px] tabular-nums text-white/40">{x.kickoff ? new Date(x.kickoff).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }) : ''}</span>
                <span className="truncate text-right">{x.home}</span>
                <strong className="font-mono tabular-nums whitespace-nowrap">{x.homeScore ?? 0} - {x.awayScore ?? 0}</strong>
                <span className="truncate">{x.away}</span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    )
  }

  if (tab === 'table') {
    const cmp: any = await payload
      .findByID({
        collection: 'competitions',
        id: idOf(m.competition),
        depth: 1,
        select: { pointsWin: true, pointsDraw: true, rugbyPoints: true, entries: true } as any,
      })
      .catch(() => null)
    const rugbyOpts = rugbyOptsOf(cmp)
    const all = (
      await payload.find({
        collection: 'matches',
        where: {
          and: [{ competition: { equals: idOf(m.competition) } }, { hidden: { not_equals: true } }],
        },
        select: {
          home: true,
          away: true,
          homeScore: true,
          awayScore: true,
          status: true,
          group: true,
          resultType: true,
          round: true,
          homeTries: true,
          awayTries: true,
          ...(rugbyOpts ? { events: true } : {}),
        } as any,
        limit: 5000,
        depth: 0,
        pagination: false,
      })
    ).docs as any[]
    let tables = buildTables(all, cmp?.pointsWin ?? 3, cmp?.pointsDraw ?? 1, rugbyOpts).league
    if (m.group) tables = tables.filter((t) => t.group === m.group)
    const mine = new Set([
      String(m.home ?? homeName)
        .trim()
        .toLowerCase(),
      String(m.away ?? awayName)
        .trim()
        .toLowerCase(),
    ])
    body =
      tables.length === 0 ? (
        <p className="type-mono text-white/50">No table yet.</p>
      ) : (
        <div className="space-y-6">
          {tables.map((t) => (
            <div key={t.group} className="overflow-x-auto border border-dotted border-white/15">
              {t.group && (
                <p className="type-mono text-white/40 border-b border-dotted border-white/15 px-4 py-2">
                  {t.group}
                </p>
              )}
              <table className="w-full">
                <thead>
                  <tr className="border-b border-dotted border-white/15 bg-white/5 text-left">
                    <th className="px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
                      #
                    </th>
                    <th className="py-3 pr-4 font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
                      Team
                    </th>
                    {['P', 'W', 'D', 'L', 'GF', 'GA', 'GD', 'Pts'].map((h) => (
                      <th
                        key={h}
                        className="py-3 pr-4 text-right font-mono text-[10px] font-bold uppercase tracking-widest text-white/40"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {t.rows.map((r, i) => {
                    const on = mine.has(r.team.trim().toLowerCase())
                    return (
                      <tr
                        key={r.team}
                        className={`border-t border-dotted border-white/10 ${on ? 'bg-[#83c68e]/10' : ''}`}
                      >
                        <td
                          className={`px-4 py-3 font-mono text-[12px] tabular-nums ${on ? 'border-l-2 border-l-[#83c68e] text-[#83c68e] font-bold' : 'text-white/40'}`}
                        >
                          {i + 1}
                        </td>
                        <td
                          className={`py-3 pr-4 type-body ${on ? 'text-white font-semibold' : 'text-white/80'}`}
                        >
                          {r.team}
                        </td>
                        {[r.played, r.won, r.drawn, r.lost, r.gf, r.ga, r.gd, r.points].map(
                          (v, j) => (
                            <td
                              key={j}
                              className={`py-3 pr-4 text-right font-mono text-[12px] tabular-nums ${j === 7 ? 'font-bold text-white' : 'text-white/60'}`}
                            >
                              {v}
                            </td>
                          ),
                        )}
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

  const stadium = m.stadium && typeof m.stadium === 'object' ? m.stadium : null
  const venueName = String(stadium?.name || m.venue || '').trim()
  const platName = nameOf(m.ticketPlatform)
  const ticketHref = /^https?:\/\//i.test(String(m.ticketUrl ?? '')) ? String(m.ticketUrl) : ''
  const info = (
    <dl className={`mb-5 grid border border-dotted border-white/15 ${started ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
      <div className="p-3"><dt className="type-mono text-white/40">Venue</dt><dd className="mt-1 text-sm">{venueName || 'To be confirmed'}</dd></div>
      <div className="border-t border-dotted border-white/15 p-3 sm:border-l sm:border-t-0"><dt className="type-mono text-white/40">Date and time</dt><dd className="mt-1 font-mono text-sm tabular-nums">{m.kickoff ? when(m.kickoff) : 'To be confirmed'}</dd></div>
      {!started && (
        <div className="border-t border-dotted border-white/15 p-3 sm:border-l sm:border-t-0"><dt className="type-mono text-white/40">Tickets</dt><dd className="mt-1 text-sm">
          {m.freeEntry ? 'Free entry' : ticketHref ? <a href={ticketHref} target="_blank" rel="noopener noreferrer" className="text-[#83c68e] transition-colors hover:underline">Buy tickets{platName ? ` (${platName})` : ''}</a> : 'Not listed'}
        </dd></div>
      )}
    </dl>
  )
  const formOf = async (tid: any): Promise<{ id: any; l: string }[]> => {
    if (!tid || !m.kickoff) return []
    const r: any = await payload
      .find({
        collection: 'matches',
        where: { and: [
          { competition: { equals: idOf(m.competition) } },
          { status: { equals: 'finished' } },
          { hidden: { not_equals: true } },
          { kickoff: { less_than: m.kickoff } },
          { or: [{ homeTeam: { equals: tid } }, { awayTeam: { equals: tid } }] },
        ] } as any,
        sort: '-kickoff', limit: 7, depth: 0, pagination: false, overrideAccess: true,
      })
      .catch(() => ({ docs: [] }))
    return (r.docs as any[])
      .map((x) => {
        const isHome = String(idOf(x.homeTeam)) === String(tid)
        const gf = Number((isHome ? x.homeScore : x.awayScore) ?? 0)
        const ga = Number((isHome ? x.awayScore : x.homeScore) ?? 0)
        return { id: x.id, l: gf > ga ? 'W' : gf < ga ? 'L' : 'D' }
      })
      .reverse()
  }
  const [hForm, aForm] = started ? [[], []] : await Promise.all([formOf(hId), formOf(aId)])
  const chipColour: Record<string, string> = { W: 'bg-emerald-500', D: 'bg-yellow-500', L: 'bg-red-500' }
  const formCol = (name: string, list: { id: any; l: string }[]) => (
    <div className="border border-dotted border-white/15 p-3">
      <p className="type-mono mb-2 text-white/40">{name} form</p>
      {list.length ? (
        <div className="flex gap-1">
          {list.map((x) => (
            <Link key={x.id} href={`/match/${x.id}`} className={`inline-flex h-6 w-6 items-center justify-center rounded-sm font-mono text-[11px] font-bold text-black transition-opacity hover:opacity-80 motion-reduce:transition-none ${chipColour[x.l]}`}>{x.l}</Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-white/50">No finished matches yet in this competition.</p>
      )}
      <p className="type-mono mt-2 text-[10px] text-white/40">Last {list.length || 7} in {comp?.name ?? 'this competition'}</p>
    </div>
  )
  const formBlock = <div className="mb-5 grid gap-3 sm:grid-cols-2">{formCol(homeName, hForm)}{formCol(awayName, aForm)}</div>
  const odd = m.resultType && m.resultType !== 'normal' ? String(m.resultType) : ''
  return (
    <div className="mx-auto max-w-4xl py-8">
      {/* Back link + meta */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <Link
          href={`/livescores?c=${idOf(m.competition)}&tab=results`}
          className="type-mono text-white/50 hover:text-[#83c68e] transition-colors"
        >
          ← {comp?.name ?? 'Competition'}
          {m.round ? ` · ${m.round}` : ''}
        </Link>
        <span className="type-mono text-white/40 tabular-nums">
          {m.kickoff ? when(m.kickoff) : ''}
        </span>
      </div>

      {/* Hero header */}
      <div className="mb-10 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-6 border-b border-dotted border-white/15 pb-8 sm:pb-10">
        <div className="flex min-w-0 flex-col items-center gap-3 sm:gap-4 text-center">
          <Crest t={m.homeTeam} size={64} />
          <p className="type-title text-white leading-tight text-sm sm:text-base break-words w-full">
            <TeamLink t={m.homeTeam}>{homeName}</TeamLink>
          </p>
        </div>
        <div className="text-center px-2 sm:px-4 shrink-0">
          {started ? (
            <p
              className="font-display tabular-nums text-white"
              style={{ fontSize: 'clamp(32px, 6vw, 56px)', lineHeight: 1 }}
            >
              {m.homeScore ?? 0}
              <span className="text-white/20 mx-1 sm:mx-2">–</span>
              {m.awayScore ?? 0}
            </p>
          ) : (
            <p
              className="font-display text-white/30"
              style={{ fontSize: 'clamp(24px, 4vw, 36px)', lineHeight: 1 }}
            >
              VS
            </p>
          )}
          <p className="type-mono text-white/50 mt-2 sm:mt-3">
            {m.status === 'finished' ? 'Full time' : m.status}
          </p>
          {odd && <p className="type-mono text-yellow-400 mt-1">{odd}</p>}
        </div>
        <div className="flex min-w-0 flex-col items-center gap-3 sm:gap-4 text-center">
          <Crest t={m.awayTeam} size={64} />
          <p className="type-title text-white leading-tight text-sm sm:text-base break-words w-full">
            <TeamLink t={m.awayTeam}>{awayName}</TeamLink>
          </p>
        </div>
      </div>

      {/* Period scores */}
      {qs.length > 0 && (
        <div className="mb-8 overflow-x-auto border border-dotted border-white/15">
          <table className="w-full">
            <thead>
              <tr className="border-b border-dotted border-white/15 bg-white/5">
                <th className="px-4 py-2 text-left font-mono text-[10px] font-bold uppercase tracking-widest text-white/40">
                  Team
                </th>
                {qs.map((q, i) => (
                  <th
                    key={i}
                    className="px-3 py-2 text-right font-mono text-[10px] font-bold uppercase tracking-widest text-white/40"
                  >
                    {q.label}
                  </th>
                ))}
                <th className="px-4 py-2 text-right font-mono text-[10px] font-bold uppercase tracking-widest text-white/80">
                  T
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-dotted border-white/10">
                <td className="px-4 py-2 type-body text-white">{homeName}</td>
                {qs.map((q, i) => (
                  <td
                    key={i}
                    className="px-3 py-2 text-right font-mono text-[13px] tabular-nums text-white/70"
                  >
                    {q.home}
                  </td>
                ))}
                <td className="px-4 py-2 text-right font-mono text-[13px] tabular-nums font-bold text-white">
                  {m.homeScore ?? qs.reduce((a, q) => a + (q.home ?? 0), 0)}
                </td>
              </tr>
              <tr className="border-t border-dotted border-white/10">
                <td className="px-4 py-2 type-body text-white">{awayName}</td>
                {qs.map((q, i) => (
                  <td
                    key={i}
                    className="px-3 py-2 text-right font-mono text-[13px] tabular-nums text-white/70"
                  >
                    {q.away}
                  </td>
                ))}
                <td className="px-4 py-2 text-right font-mono text-[13px] tabular-nums font-bold text-white">
                  {m.awayScore ?? qs.reduce((a, q) => a + (q.away ?? 0), 0)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {/* Tabs */}
      <nav
        aria-label="Match sections"
        className="mb-6 flex flex-wrap gap-1 border-b border-dotted border-white/15 pb-px"
      >
        {tabs.map(([k, l]) => (
          <Link
            key={k}
            href={`/match/${mid}?tab=${k}`}
            aria-current={tab === k ? 'page' : undefined}
            className={`type-mono px-4 py-3 transition-colors ${
              tab === k
                ? 'bg-[#83c68e] text-[#101a14] font-bold'
                : 'text-white/50 hover:text-white hover:bg-white/5'
            }`}
          >
            {l}
          </Link>
        ))}
      </nav>

      {(tab === 'details' || (tab === 'lineups' && !started)) && info}
      {tab === 'details' && !started && formBlock}
      {body}
    </div>
  )
}
