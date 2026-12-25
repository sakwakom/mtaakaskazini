/**
 * sports/players/[id]/page.tsx
 * One player's career: a row per season, competition and club, with totals. Records linked with
 * "Same person as" are combined. Only finished matches count; apps and minutes need a line-up.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { playerMinutes } from '@/lib/minutes'
import { isMinorPlayer } from '@/lib/dataEngine/minorSafeguarding'

export const revalidate = 60
export const metadata = { title: 'Player career' }

const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const nm = (v: any) => (v && typeof v === 'object' ? String(v.name ?? '') : '')
const asList = (v: any): any[] => (Array.isArray(v) ? v : [])
const th = 'py-2 pr-3 text-right'
const dateText = (d: any) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' }) : ''

function computeAgeYears(dob: Date | null): number | null {
  if (!dob || Number.isNaN(dob.getTime())) return null
  return Math.floor((Date.now() - dob.getTime()) / 31557600000)
}

type Row = {
  key: string; season: string; comp: string; club: string; rugby: boolean
  apps: number | null; minutes: number | null
  goals: number; tries: number; assists: number; yellow: number; second: number; red: number
  conv: number; pk: number; dg: number
}

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const pid = Number(id)
  if (!Number.isInteger(pid)) notFound()
  const payload = await getPayloadClient()
  const me: any = await payload
    .findByID({ collection: 'squad-players', id: pid, depth: 1, overrideAccess: false })
    .catch(() => null)
  if (!me || isMinorPlayer(me)) notFound()

  const root = idOf(me.samePerson) ?? me.id
  const linked = (
    (
      await payload.find({
        collection: 'squad-players',
        where: { or: [{ id: { equals: root } }, { samePerson: { equals: root } }] } as any,
        depth: 1,
        limit: 50,
        pagination: false,
        overrideAccess: false,
      })
    ).docs as any[]
  ).filter((r) => !isMinorPlayer(r))
  const records = linked.some((r) => r.id === me.id) ? linked : [me, ...linked]
  const ids = records.map((r) => r.id)
  const lineups = (
    await payload.find({
      collection: 'lineups',
      where: { or: [
        { goalkeeper: { in: ids } }, { 'starting.player': { in: ids } },
        { 'startingMore.player': { in: ids } }, { 'substitutes.player': { in: ids } },
      ] } as any,
      depth: 0, limit: 3000, pagination: false,
    })
  ).docs as any[]
  const withEvents = (
    await payload.find({
      collection: 'matches',
      where: { or: [{ 'events.playerRef': { in: ids } }, { 'events.assistRef': { in: ids } }] } as any,
      select: { id: true } as any, depth: 0, limit: 3000, pagination: false,
    })
  ).docs as any[]
  const matchIds = [...new Set([...lineups.map((l) => idOf(l.match)), ...withEvents.map((m) => m.id)])].filter(Boolean)
  const matches = (
    matchIds.length
      ? (
          await payload.find({
            collection: 'matches',
            where: { and: [{ id: { in: matchIds } }, { status: { equals: 'finished' } }, { hidden: { not_equals: true } }] } as any,
            select: { competition: true, home: true, away: true, status: true, events: true, kickoff: true } as any,
            depth: 0, limit: 5000, pagination: false,
          })
        ).docs
      : []
  ) as any[]
  const compIds = [...new Set(matches.map((m) => idOf(m.competition)).filter(Boolean))]
  const comps = (
    compIds.length
      ? (await payload.find({ collection: 'competitions', where: { id: { in: compIds } } as any, depth: 1, limit: 500, pagination: false })).docs
      : []
  ) as any[]
  const compById = new Map<number, any>(comps.map((c) => [c.id, c]))
  const byComp = new Map<number, any[]>()
  for (const m of matches) {
    const c = idOf(m.competition)
    byComp.set(c, [...(byComp.get(c) ?? []), m])
  }
  const rows: Row[] = []
  for (const [cid, ms] of byComp) {
    const comp = compById.get(cid)
    const rugby = /rugby/i.test(String(comp?.sport?.slug ?? ''))
    const mset = new Set(ms.map((m) => m.id))
    const pm = playerMinutes(ms, lineups.filter((l) => mset.has(idOf(l.match)))).players
    for (const r of records) {
      const key = String(r.id)
      const evs = ms.flatMap((m) => asList(m.events).filter((e) => String(idOf(e.playerRef)) === key))
      const asst = ms.flatMap((m) => asList(m.events).filter((e) => String(idOf(e.assistRef)) === key)).length
      const p = pm.get(key)
      if (!evs.length && !p && !asst) continue
      const n = (types: string[]) => evs.filter((e) => types.includes(e.type)).length
      rows.push({
        key: `${cid}|${key}`, season: String(comp?.season ?? ''), comp: String(comp?.name ?? ''), club: nm(r.team), rugby,
        apps: p ? p.apps : null, minutes: p ? p.minutes : null,
        goals: rugby ? 0 : n(['goal', 'penalty']), tries: n(['try']), assists: n(['assist']) + asst,
        yellow: n(['yellow']), second: n(['second-yellow']), red: n(['red']),
        conv: rugby ? n(['conversion']) : 0, pk: rugby ? n(['penalty']) : 0, dg: rugby ? n(['drop-goal']) : 0,
      })
    }
  }
  rows.sort((a, b) => b.season.localeCompare(a.season) || a.comp.localeCompare(b.comp))
  const sum = (f: (r: Row) => number) => rows.reduce((t, r) => t + f(r), 0)
  const anyRugby = rows.some((r) => r.rugby)
  const anyOther = rows.some((r) => !r.rugby)
  const history = asList(me.clubHistory)
  const tid = idOf(me.team)
  const nextMatch: any = tid
    ? (
        await payload
          .find({
            collection: 'matches',
            where: { and: [
              { status: { equals: 'scheduled' } },
              { hidden: { not_equals: true } },
              { kickoff: { greater_than: new Date().toISOString() } },
              { or: [{ homeTeam: { equals: tid } }, { awayTeam: { equals: tid } }] },
            ] } as any,
            sort: 'kickoff', limit: 1, depth: 0, overrideAccess: true,
          })
          .catch(() => ({ docs: [] }))
      ).docs[0] ?? null
    : null
  const dob = me.dateOfBirth ? new Date(me.dateOfBirth) : null
  const age = computeAgeYears(dob)
  return (
    <div className="mx-auto max-w-5xl">
      <Link href="/sports/players" className="kicker transition-colors hover:text-accent hover:underline">Players</Link>
      <h1 className="headline mb-1 mt-2 text-5xl leading-[0.95] text-balance">{me.name}</h1>
      <p className="kicker mb-4 text-neutral-300">{nm(me.team)}{me.position ? ` \u00b7 ${me.position}` : ''}</p>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Age', age != null ? `${age}` : ''],
          ['Born', dob ? dateText(me.dateOfBirth) : ''],
          ['Nationality', me.nationality ? String(me.nationality) : ''],
          ['Shirt', me.shirtNumber != null ? `#${me.shirtNumber}` : ''],
        ].filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="rounded-sm border border-rule p-3 text-center">
            <p className="headline font-mono text-2xl tabular-nums">{v}</p>
            <p className="kicker text-[10px]">{k}</p>
          </div>
        ))}
      </div>
      {nextMatch && (
        <section className="mb-6">
          <h2 className="kicker mb-2">Next match</h2>
          <Link href={`/match/${nextMatch.id}`} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 sm:gap-3 rounded-sm border border-rule p-3 text-sm text-center sm:text-left transition-colors hover:bg-accent/10 motion-reduce:transition-none">
            <span className="sm:text-right font-bold">{nextMatch.home}</span>
            <span className="kicker font-mono tabular-nums">{new Date(nextMatch.kickoff).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Nairobi' })}</span>
            <span className="font-bold">{nextMatch.away}</span>
          </Link>
        </section>
      )}
      <h2 className="headline mb-2 text-2xl">Matches played in competitions</h2>
      {rows.length === 0 ? (
        <p className="kicker text-neutral-600 dark:text-neutral-300">No finished matches recorded for this player yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-rule">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-neutral-50 text-left text-[10px] uppercase tracking-widest dark:bg-neutral-900">
                <th className="px-3 py-2">Season</th><th className="py-2 pr-3">Competition</th><th className="py-2 pr-3">Club</th>
                <th className={th}>Apps</th>
                {anyOther && <th className={th}>Goals</th>}
                {anyRugby && <th className={th}>Tries</th>}
                {anyRugby && <th className={th}>Conv</th>}
                {anyRugby && <th className={th}>Pens</th>}
                {anyRugby && <th className={th}>DG</th>}
                <th className={th}>Assists</th><th className={th}>Yellow</th><th className={th}>2nd yellow</th><th className={th}>Red</th>
                <th className={th}>Minutes</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {rows.map((r) => (
                <tr key={r.key} className="border-t border-rule">
                  <td className="px-3 py-2">{r.season || '-'}</td>
                  <td className="py-2 pr-3 font-sans">{r.comp}</td>
                  <td className="py-2 pr-3 font-sans">{r.club}</td>
                  <td className={th}>{r.apps ?? '-'}</td>
                  {anyOther && <td className={th}>{r.rugby ? '-' : r.goals}</td>}
                  {anyRugby && <td className={th}>{r.rugby ? r.tries : '-'}</td>}
                  {anyRugby && <td className={th}>{r.rugby ? r.conv : '-'}</td>}
                  {anyRugby && <td className={th}>{r.rugby ? r.pk : '-'}</td>}
                  {anyRugby && <td className={th}>{r.rugby ? r.dg : '-'}</td>}
                  <td className={th}>{r.assists}</td><td className={th}>{r.yellow}</td><td className={th}>{r.second}</td><td className={th}>{r.red}</td>
                  <td className={th}>{r.minutes != null ? `${r.minutes}'` : '-'}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-ink font-bold">
                <td className="px-3 py-2 font-sans" colSpan={3}>Total</td>
                <td className={th}>{sum((r) => r.apps ?? 0)}</td>
                {anyOther && <td className={th}>{sum((r) => r.goals)}</td>}
                {anyRugby && <td className={th}>{sum((r) => r.tries)}</td>}
                {anyRugby && <td className={th}>{sum((r) => r.conv)}</td>}
                {anyRugby && <td className={th}>{sum((r) => r.pk)}</td>}
                {anyRugby && <td className={th}>{sum((r) => r.dg)}</td>}
                <td className={th}>{sum((r) => r.assists)}</td><td className={th}>{sum((r) => r.yellow)}</td>
                <td className={th}>{sum((r) => r.second)}</td><td className={th}>{sum((r) => r.red)}</td>
                <td className={th}>{sum((r) => r.minutes ?? 0)}&apos;</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="kicker mt-2 text-neutral-600 dark:text-neutral-300">
        Only finished matches count. A dash for apps or minutes means no line-up was entered.
      </p>
      {history.length > 0 && (
        <section className="mt-8">
          <h2 className="headline mb-2 text-2xl">Club history</h2>
          <ul className="text-sm">
            {history.map((h: any, i: number) => (
              <li key={i} className="flex flex-wrap gap-x-4 border-b border-rule py-2">
                <strong>{nm(h.team) || String(h.team ?? '')}</strong>
                <span className="kicker text-neutral-600 dark:text-neutral-300">{h.moveType ?? ''}</span>
                <span className="kicker font-mono tabular-nums text-neutral-600 dark:text-neutral-300">
                  {[dateText(h.fromDate), dateText(h.toDate)].filter(Boolean).join(' to ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {records.length === 1 && (
        <p className="kicker mt-6 text-neutral-600 dark:text-neutral-300">
          Only one squad record is linked to this player. If he has played for other clubs, link those records with Same person as in the admin.
        </p>
      )}
    </div>
  )
}
