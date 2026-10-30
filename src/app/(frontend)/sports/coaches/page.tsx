/**
 * sports/coaches/page.tsx
 * /sports/coaches: coach tracking from the Coach stints entered in the admin. Filters: sport,
 * men's or women's teams, season (1 July to 30 June), role view (head coaches and caretakers,
 * permanent head coaches only, or assistants) and sort order. Shows a summary, the FREQUENCY OF
 * CHANGES per team (changes, dismissals, coaches used, average days served by those who left), the
 * coaches still in post with days served so far, the dismissed coaches with days served, why coaches
 * left, and changes per season. Days are exact calendar days with calendar months and days beside
 * them. Choosing a team (?team=ID) lists every stint it has had. See lib/coachStats.ts for the
 * exact definitions.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { COACH_ROLES, END_REASONS, labelOf } from '@/lib/coachLists'
import {
  ROLE_VIEWS,
  changesByTeam,
  changesPerSeason,
  departuresByReason,
  fired,
  nairobiToday,
  ongoing,
  scopeSummary,
  seasonWindow,
  seasonsOf,
  sortTenure,
  stats,
  teamHistory,
  toStints,
  type Scope,
  type TenureRow,
} from '@/lib/coachStats'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Coaches',
  description:
    'Coaching changes by team, how long coaches have served, who is still in post and who was dismissed.',
  path: '/sports/coaches',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const LIMIT = 200
const n1 = (x: number) => String(Math.round(x * 10) / 10)
const dmy = (day: string | null) =>
  day
    ? new Date(`${day}T12:00:00+03:00`).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'Africa/Nairobi',
      })
    : '-'

function StatLine({ label, s }: { label: string; s: ReturnType<typeof stats> }) {
  if (!s) return null
  return (
    <p className="kicker mb-3 text-neutral-500">
      {label}: {s.n} · average {n1(s.mean)} days · median {n1(s.median)} · shortest {s.min} ·
      longest {s.max}
    </p>
  )
}

function Tenure({
  rows,
  kind,
  season,
  teamLink,
}: {
  rows: TenureRow[]
  kind: 'ongoing' | 'fired'
  season: boolean
  teamLink: (id: number) => string
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink text-left">
            <th className="py-2 pr-3">#</th>
            <th className="py-2 pr-3">Coach</th>
            <th className="py-2 pr-3">Team</th>
            <th className="py-2 pr-3">Role</th>
            <th className="py-2 pr-3">Started</th>
            {kind === 'fired' && <th className="py-2 pr-3">Dismissed</th>}
            <th className={th}>{kind === 'ongoing' ? 'Days served so far' : 'Days served'}</th>
            <th className="py-2 pr-3">Months and days</th>
            {season && <th className={th}>Days in season</th>}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, LIMIT).map((r, i) => (
            <tr key={r.id} className="border-b border-rule">
              <td className="py-2 pr-3">{i + 1}</td>
              <td className="py-2 pr-3 font-bold">{r.coach}</td>
              <td className="py-2 pr-3">
                <Link href={teamLink(r.teamId)} className="underline">
                  {r.team}
                </Link>
              </td>
              <td className="py-2 pr-3">{labelOf(COACH_ROLES, r.role)}</td>
              <td className="py-2 pr-3">{dmy(r.start)}</td>
              {kind === 'fired' && <td className="py-2 pr-3">{dmy(r.end)}</td>}
              <td className="py-2 pr-3 text-right font-bold">{r.days}</td>
              <td className="py-2 pr-3">{r.span}</td>
              {season && <td className="py-2 pr-3 text-right">{r.inSeason ?? '-'}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > LIMIT && (
        <p className="kicker mt-2 text-neutral-500">
          Showing {LIMIT} of {rows.length}.
        </p>
      )}
    </div>
  )
}

export default async function CoachesPage({
  searchParams,
}: {
  searchParams: Promise<{
    sport?: string
    gender?: string
    season?: string
    role?: string
    order?: string
    team?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const asOf = nairobiToday()
  const [sportsRes, stintsRes] = await Promise.all([
    payload.find({ collection: 'sports', sort: 'name', limit: 100, depth: 0 }),
    payload.find({ collection: 'coach-stints', limit: 20000, pagination: false, depth: 2 }),
  ])
  const sports = sportsRes.docs as any[]
  const { stints, problems } = toStints(stintsRes.docs as any[])

  const sportDoc = sports.find((s) => String(s.id) === sp.sport)
  const gender = sp.gender === 'men' || sp.gender === 'women' ? sp.gender : undefined
  const roleView = ROLE_VIEWS.find((r) => r.value === sp.role) ?? ROLE_VIEWS[0]
  const order = sp.order === 'short' ? 'short' : 'long'
  const seasons = seasonsOf(stints, asOf)
  const season = sp.season && seasons.includes(sp.season) ? sp.season : undefined
  const win = season ? (seasonWindow(season) ?? undefined) : undefined
  const teamId = Number(sp.team) || undefined

  const sc: Scope = {
    roles: roleView.roles,
    sportId: sportDoc ? String(sportDoc.id) : undefined,
    gender,
    season: win,
  }

  const sum = scopeSummary(stints, sc)
  const changeRows = changesByTeam(stints, sc)
  const inPost = sortTenure(ongoing(stints, sc, asOf), order)
  const dismissed = sortTenure(fired(stints, sc, asOf), order)
  const reasons = departuresByReason(stints, sc)
  const perSeason = changesPerSeason(stints, sc)
  const history = teamId ? teamHistory(stints, teamId, asOf) : []

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      sport: sportDoc ? String(sportDoc.id) : undefined,
      gender,
      season,
      role: roleView.value === 'head' ? undefined : roleView.value,
      order: order === 'long' ? undefined : order,
      team: teamId ? String(teamId) : undefined,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/coaches?${s}` : '/sports/coaches'
  }
  const teamLink = (id: number) => `${link({ team: String(id) })}#team-history`
  const filtered = Boolean(
    sportDoc || gender || season || roleView.value !== 'head' || order !== 'long',
  )

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Coaches</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Which teams change coach, how often, and how long coaches last. Days are exact calendar
        days, with months and days beside them.
      </p>

      <form action="/sports/coaches" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <select name="sport" defaultValue={sportDoc?.id ?? ''} className={sel} aria-label="Sport">
          <option value="">All sports</option>
          {sports.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="gender" defaultValue={gender ?? ''} className={sel} aria-label="Teams">
          <option value="">Men's and women's teams</option>
          <option value="men">Men's teams</option>
          <option value="women">Women's teams</option>
        </select>
        <select name="season" defaultValue={season ?? ''} className={sel} aria-label="Season">
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="role" defaultValue={roleView.value} className={sel} aria-label="Role">
          {ROLE_VIEWS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
        <select name="order" defaultValue={order} className={sel} aria-label="Order">
          <option value="long">Longest serving first</option>
          <option value="short">Shortest serving first</option>
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/coaches" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {stints.length === 0 ? (
        <p className="kicker">
          No coach stints recorded yet. Add them in the admin under Scores, Coach stints.
        </p>
      ) : (
        <>
          <section className="mb-8 overflow-x-auto">
            <table className="w-full max-w-xl text-sm">
              <tbody>
                {[
                  ['Teams tracked', sum.teamsTracked],
                  ['Teams that changed coach', sum.teamsChanged],
                  ['Teams with no change', sum.teamsNoChange],
                  ['Coaching changes', sum.changes],
                  ['Of which dismissals', sum.dismissed],
                  ['Coaches in post now', sum.inPost],
                ].map(([k, v]) => (
                  <tr key={String(k)} className="border-b border-rule">
                    <td className="py-2 pr-3">{k}</td>
                    <td className="py-2 text-right font-bold">{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="mb-8">
            <h2 className="kicker mb-2">Frequency of coaching changes</h2>
            {changeRows.length === 0 ? (
              <p className="kicker">No coaching changes match these filters.</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Team</th>
                        <th className="py-2 pr-3">Sport</th>
                        <th className={th}>Changes</th>
                        <th className={th}>Dismissed</th>
                        <th className={th}>Coaches used</th>
                        <th className={th}>Average days served by those who left</th>
                        <th className="py-2 pr-3">Last change</th>
                      </tr>
                    </thead>
                    <tbody>
                      {changeRows.slice(0, LIMIT).map((r, i) => (
                        <tr key={r.teamId} className="border-b border-rule">
                          <td className="py-2 pr-3">{i + 1}</td>
                          <td className="py-2 pr-3 font-bold">
                            <Link href={teamLink(r.teamId)} className="underline">
                              {r.team}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">{r.sport || '-'}</td>
                          <td className="py-2 pr-3 text-right font-bold">{r.changes}</td>
                          <td className="py-2 pr-3 text-right">{r.dismissed}</td>
                          <td className="py-2 pr-3 text-right">{r.coaches}</td>
                          <td className="py-2 pr-3 text-right">
                            {r.avgDays == null ? '-' : n1(r.avgDays)}
                          </td>
                          <td className="py-2 pr-3">{dmy(r.last)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="mt-6">
                  <BarList
                    title={`Coaching changes per team${changeRows.length > 20 ? ' (top 20)' : ''}`}
                    rows={changeRows.slice(0, 20).map((r) => ({
                      label: r.team,
                      value: r.changes,
                      note: `${r.dismissed} dismissed`,
                    }))}
                  />
                </div>
              </>
            )}
          </section>

          <section className="mb-8">
            <h2 className="kicker mb-2">Coaches still in post: days served</h2>
            <StatLine label="In post" s={stats(inPost.map((r) => r.days))} />
            {inPost.length === 0 ? (
              <p className="kicker">No coaches in post match these filters.</p>
            ) : (
              <Tenure rows={inPost} kind="ongoing" season={Boolean(win)} teamLink={teamLink} />
            )}
          </section>

          <section className="mb-8">
            <h2 className="kicker mb-2">Dismissed coaches: days served</h2>
            <StatLine label="Dismissed" s={stats(dismissed.map((r) => r.days))} />
            {dismissed.length === 0 ? (
              <p className="kicker">No dismissals match these filters.</p>
            ) : (
              <Tenure rows={dismissed} kind="fired" season={Boolean(win)} teamLink={teamLink} />
            )}
          </section>

          <section className="mb-8">
            <BarList
              title="How coaches left"
              rows={reasons.map((r) => ({
                label: labelOf(END_REASONS, r.reason) || 'Reason not recorded',
                value: r.n,
              }))}
            />
          </section>

          <section className="mb-8">
            <BarList
              title="Coaching changes per season (all seasons)"
              rows={perSeason.map((r) => ({
                label: r.season,
                value: r.changes,
                note: `${r.dismissed} dismissed`,
              }))}
            />
          </section>

          {teamId && (
            <section id="team-history" className="mb-8 border-t-4 border-ink pt-4">
              <h2 className="headline mb-1 text-3xl">{history[0]?.team ?? 'Team'}</h2>
              <p className="kicker mb-4 text-neutral-500">
                Every coach stint recorded, oldest first ·{' '}
                <Link href={link({ team: undefined })} className="underline">
                  Close
                </Link>
              </p>
              {history.length === 0 ? (
                <p className="kicker">No stints recorded for this team.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-ink text-left">
                        <th className="py-2 pr-3">Coach</th>
                        <th className="py-2 pr-3">Role</th>
                        <th className="py-2 pr-3">Started</th>
                        <th className="py-2 pr-3">Left</th>
                        <th className="py-2 pr-3">Why</th>
                        <th className={th}>Days served</th>
                        <th className="py-2 pr-3">Months and days</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((r) => (
                        <tr key={r.id} className="border-b border-rule">
                          <td className="py-2 pr-3 font-bold">{r.coach}</td>
                          <td className="py-2 pr-3">{labelOf(COACH_ROLES, r.role)}</td>
                          <td className="py-2 pr-3">{dmy(r.start)}</td>
                          <td className="py-2 pr-3">{r.end ? dmy(r.end) : 'In post'}</td>
                          <td className="py-2 pr-3">
                            {r.end ? labelOf(END_REASONS, r.reason) || '-' : '-'}
                          </td>
                          <td className="py-2 pr-3 text-right font-bold">{r.days}</td>
                          <td className="py-2 pr-3">{r.span}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {problems.length > 0 && (
            <section className="mb-8 border border-rule p-3">
              <h2 className="kicker mb-2">Data to check ({problems.length})</h2>
              <ul className="list-disc pl-5 text-sm">
                {problems.slice(0, 20).map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
              {problems.length > 20 && (
                <p className="kicker mt-2 text-neutral-500">And {problems.length - 20} more.</p>
              )}
            </section>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Days served = the day the coach left minus the day started (today minus the start while in
        post), so a handover on the same day counts that day once, for the new coach. Months and
        days are calendar months from the start day, plus the days left over. A change is a coach
        leaving; a caretaker's spell that ends with "Interim spell ended" is not counted again. Only
        "Dismissed" counts as fired. A season runs 1 July to 30 June: with one chosen, changes and
        dismissals are those dated in it, coaches used are those in post at some time in it, and
        coaches in post are those appointed by its end who are still in post today. Teams with no
        sport set are left out when a sport is chosen.
      </p>
    </div>
  )
}
