/**
 * sports/coaches/records/page.tsx
 * Coach records by tenure: for every stint, the team's results while that coach was in charge:
 * played, won, drawn, lost, goals for and against, clean sheets, points per game, home and away
 * records, and the league position at the end of the tenure (or today). Filters: team, coach and
 * role (head coach and caretaker, head coach only, assistants). A tenure with fewer than 5 matches
 * is marked as a small sample. See lib/coachRecord.ts for the rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { KpiStrip } from '@/components/KpiStrip'
import { SubTabs, COACH_TABS } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { daysBetween, nairobiToday, toStints } from '@/lib/coachStats'
import { tenureOf, type Split } from '@/lib/coachRecord'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Coach records by tenure',
  description:
    'Wins, draws, losses, clean sheets, home and away records and league finish for each coach\u2019s time in charge.',
  path: '/sports/coaches/records',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const wdl = (s: Split) => (s.p ? `${s.w}-${s.d}-${s.l}` : '-')
const ROLES: Record<string, string[]> = {
  head: ['head-coach', 'caretaker'],
  'head-coach': ['head-coach'],
  assistant: ['assistant'],
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const stintsRes = await payload.find({
    collection: 'coach-stints',
    limit: 20000,
    pagination: false,
    depth: 2,
  })
  const all = toStints(stintsRes.docs as any[]).stints
  const roleKey = ROLES[sp.role ?? ''] ? (sp.role as string) : 'head'
  const teams = [...new Map(all.map((s) => [s.teamId, s.team])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  )
  const coaches = [...new Map(all.map((s) => [s.coachId, s.coach])).entries()].sort((a, b) =>
    a[1].localeCompare(b[1]),
  )
  const team = teams.find(([id]) => String(id) === sp.team)?.[0]
  const coach = coaches.find(([id]) => String(id) === sp.coach)?.[0]
  const list = all
    .filter(
      (s) =>
        ROLES[roleKey].includes(s.role) &&
        (!team || s.teamId === team) &&
        (!coach || s.coachId === coach),
    )
    .sort((a, b) => b.start.localeCompare(a.start))
    .slice(0, 60)

  const teamIds = [...new Set(list.map((s) => s.teamId))]
  const matches = teamIds.length
    ? ((
        await payload.find({
          collection: 'matches',
          where: {
            and: [
              { status: { equals: 'finished' } },
              { or: [{ homeTeam: { in: teamIds } }, { awayTeam: { in: teamIds } }] },
            ],
          },
          select: {
            homeTeam: true,
            awayTeam: true,
            homeScore: true,
            awayScore: true,
            status: true,
            kickoff: true,
            competition: true,
          },
          limit: 20000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const compIds = [
    ...new Set(
      matches
        .map((m) => Number(typeof m.competition === 'object' ? m.competition?.id : m.competition))
        .filter(Boolean),
    ),
  ]
  const comps = new Map<number, any>(
    compIds.length
      ? (
          (
            await payload.find({
              collection: 'competitions',
              where: { id: { in: compIds } },
              limit: 500,
              depth: 0,
            })
          ).docs as any[]
        ).map((c) => [c.id as number, c])
      : [],
  )
  const leagueIds = [...comps.values()].filter((c) => c.format === 'league').map((c) => c.id)
  const leagueMatches = leagueIds.length
    ? ((
        await payload.find({
          collection: 'matches',
          where: { and: [{ competition: { in: leagueIds } }, { status: { equals: 'finished' } }] },
          select: {
            home: true,
            away: true,
            homeScore: true,
            awayScore: true,
            status: true,
            kickoff: true,
            competition: true,
          },
          limit: 20000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []

  const today = nairobiToday()
  const rows = list.map((s) => tenureOf(s, matches, leagueMatches, comps))
  const best = [...rows]
    .filter((r) => r.rec.p >= 5 && r.ppg !== null)
    .sort((a, b) => (b.ppg as number) - (a.ppg as number))[0]
  const q = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      team: team ? String(team) : undefined,
      coach: coach ? String(coach) : undefined,
      role: roleKey === 'head' ? undefined : roleKey,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    return `/sports/coaches/records${u.toString() ? `?${u}` : ''}`
  }

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Coach records by tenure
      </h1>
      <SubTabs tabs={COACH_TABS} current="records" label="Coach pages" />
      <form
        action="/sports/coaches/records"
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <select name="team" defaultValue={team ?? ''} className={sel} aria-label="Team">
          <option value="">All teams</option>
          {teams.map(([id, n]) => (
            <option key={id} value={id}>
              {n}
            </option>
          ))}
        </select>
        <select name="coach" defaultValue={coach ?? ''} className={sel} aria-label="Coach">
          <option value="">All coaches</option>
          {coaches.map(([id, n]) => (
            <option key={id} value={id}>
              {n}
            </option>
          ))}
        </select>
        <select name="role" defaultValue={roleKey} className={sel} aria-label="Role">
          <option value="head">Head coaches and caretakers</option>
          <option value="head-coach">Head coaches only</option>
          <option value="assistant">Assistants</option>
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {(team || coach || roleKey !== 'head') && (
            <Link href="/sports/coaches/records" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {rows.length === 0 ? (
        <p className="kicker">
          No coach stints match. Add stints in the admin under Scores, Coach stints.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Tenures shown', value: rows.length },
              { label: 'Matches in charge', value: rows.reduce((n, r) => n + r.rec.p, 0) },
              { label: 'Best points per game', value: best ? best.ppg! : '-' },
              { label: 'Best tenure', value: best ? best.stint.coach : '-' },
            ]}
          />
          <ChartCard
            id="ppg"
            title="Points per game by tenure"
            what="How many points per match each coach earned while in charge, using the competition's own points for a win and a draw."
            how="A longer bar means a better record. Tenures with fewer than 5 matches are left out, because a short spell can look better or worse than it was."
            quick={
              best
                ? `${best.stint.coach} at ${best.stint.team}: ${best.ppg} points per game over ${best.rec.p} matches.`
                : undefined
            }
            rows={rows
              .filter((r) => r.rec.p >= 5 && r.ppg !== null)
              .sort((a, b) => (b.ppg as number) - (a.ppg as number))
              .map((r) => ({
                label: `${r.stint.coach} (${r.stint.team})`,
                value: r.ppg as number,
                note: `${r.rec.w}-${r.rec.d}-${r.rec.l} · ${r.rec.p} matches`,
              }))}
            empty="No tenure has 5 finished matches yet."
          />
          <section className="mb-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Coach</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2 pr-3">Tenure</th>
                  <th className={th}>Days</th>
                  <th className={th}>P</th>
                  <th className={th}>W-D-L</th>
                  <th className={th}>GF-GA</th>
                  <th className={th}>CS</th>
                  <th className={th}>PPG</th>
                  <th className={th}>Home W-D-L</th>
                  <th className={th}>Away W-D-L</th>
                  <th className="py-2 pr-3">League position at the end</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.stint.id} className="border-b border-rule align-top">
                    <td className="py-2 pr-3 font-bold">{r.stint.coach}</td>
                    <td className="py-2 pr-3">
                      <Link
                        href={`/sports/coaches?team=${r.stint.teamId}#team-history`}
                        className="underline"
                      >
                        {r.stint.team}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3">
                      {r.stint.start} to {r.stint.end ?? 'now'}
                      {r.stint.role === 'caretaker' ? ' (caretaker)' : ''}
                    </td>
                    <td className={th}>{daysBetween(r.stint.start, r.stint.end ?? today)}</td>
                    <td className={th}>
                      {r.rec.p}
                      {r.rec.p > 0 && r.rec.p < 5 ? '*' : ''}
                    </td>
                    <td className={th}>{wdl(r.rec)}</td>
                    <td className={th}>{r.rec.p ? `${r.rec.gf}-${r.rec.ga}` : '-'}</td>
                    <td className={th}>{r.rec.cs}</td>
                    <td className={`${th} font-bold`}>{r.ppg ?? '-'}</td>
                    <td className={th}>{wdl(r.rec.home)}</td>
                    <td className={th}>{wdl(r.rec.away)}</td>
                    <td className="py-2 pr-3">
                      {r.finishes.length
                        ? r.finishes.map((f) => `${f.pos} of ${f.of} (${f.competition})`).join(', ')
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="kicker mt-2 text-neutral-500">
              A tenure runs from the start day up to, not including, the day the coach left, so the
              match on the handover day belongs to the new coach. * means fewer than 5 matches. The
              league position is the team&apos;s table position the day the coach left, or today for
              a coach in post, in league competitions only. Showing the latest 60 tenures.{' '}
              <Link href={q({})} className="underline">
                Link to this view
              </Link>
              .
            </p>
          </section>
        </>
      )}
    </div>
  )
}
