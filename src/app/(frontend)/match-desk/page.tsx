/**
 * match-desk/page.tsx
 * The staff-only match desk at /match-desk (editors, admins and other staff; everyone else gets a
 * 404). It lists each sport with its competitions and, for every competition, the number of
 * UPCOMING matches (scheduled, kickoff not yet reached), LIVE matches, and matches TO FINISH
 * (kicked off but not yet finished or postponed: these need a score and the Finished status from
 * the person who created them). Each row links to the admin Matches list filtered to that sport or
 * competition, and "Create match" opens the admin form. Matches that are hidden are not counted.
 * The admin Matches list itself is unchanged: use its Filters menu (the Sport field is filled from
 * the competition) if a pre-filtered link does not apply a filter in your version.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isEditorOrAdmin, isStaff } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const LIST = '/Kaskazini/collections/matches'
const bySport = (sportId: unknown) =>
  `${LIST}?where[sport][equals]=${encodeURIComponent(String(sportId))}`
const byComp = (compId: unknown) =>
  `${LIST}?where[competition][equals]=${encodeURIComponent(String(compId))}`

export default async function MatchDeskPage() {
  const user = await getCurrentUser()
  if (!isStaff(user)) notFound()
  const editor = isEditorOrAdmin(user)

  const payload = await getPayloadClient()
  const [sportsRes, compsRes, matchesRes] = await Promise.all([
    payload.find({ collection: 'sports', sort: 'name', limit: 100, depth: 0 }),
    payload.find({
      collection: 'competitions',
      where: { active: { not_equals: false } },
      sort: 'name',
      limit: 1000,
      depth: 0,
    }),
    payload.find({
      collection: 'matches',
      where: {
        and: [
          { hidden: { not_equals: true } },
          { status: { in: ['scheduled', 'live', 'halftime'] } },
        ],
      },
      select: { competition: true, status: true, kickoff: true },
      limit: 20000,
      pagination: false,
      depth: 0,
    }),
  ])

  const now = Date.now()
  type C = { upcoming: number; live: number; toFinish: number; late: number }
  const byCompId = new Map<string, C>()
  for (const m of matchesRes.docs as any[]) {
    const id = String(idOf(m.competition))
    const c = byCompId.get(id) ?? { upcoming: 0, live: 0, toFinish: 0, late: 0 }
    const kicked = new Date(m.kickoff).getTime() <= now
    if (now - new Date(m.kickoff).getTime() > 7200000) c.late++
    if (m.status === 'live' || m.status === 'halftime') {
      c.live++
      c.toFinish++
    } else if (kicked)
      c.toFinish++ // still "scheduled" but the kickoff has passed
    else c.upcoming++
    byCompId.set(id, c)
  }

  const comps = compsRes.docs as any[]
  const sports = (sportsRes.docs as any[]).map((s) => {
    const list = comps
      .filter((c) => String(idOf(c.sport)) === String(s.id))
      .map((c) => ({ c, n: byCompId.get(String(c.id)) ?? { upcoming: 0, live: 0, toFinish: 0, late: 0 } }))
    const sum = (k: keyof C) => list.reduce((n, x) => n + x.n[k], 0)
    return { s, list, upcoming: sum('upcoming'), live: sum('live'), toFinish: sum('toFinish'), late: sum('late') }
  })
  const noSport = comps.filter((c) => idOf(c.sport) == null)

  return (
    <div className="mx-auto max-w-4xl py-12">
      <p className="kicker">Scores</p>
      <h1 className="headline mb-4 text-5xl">Match desk</h1>
      <p className="mb-3 text-neutral-700">
        Your matches by sport and competition, with how many are upcoming, live, or kicked off and
        waiting to be finished. A match turns live on the site when its kickoff time is reached; the
        person who created it ends it and enters the score.
      </p>
      {!editor && (
        <p className="mb-3 text-sm text-neutral-700">
          You can edit the matches you created. Editors and admins can edit any match.
        </p>
      )}
      <p className="mb-6">
        <Link
          href={`${LIST}/create`}
          className="kicker border border-ink px-3 py-2 hover:bg-ink hover:text-white"
        >
          Create match
        </Link>{' '}
        <Link href={LIST} className="kicker ml-3 underline">
          All matches
        </Link>
      </p>

      {sports.map(({ s, list, upcoming, live, toFinish, late }) => (
        <section key={s.id} className="mb-8">
          <h2 className="headline mb-1 text-3xl">
            <Link href={bySport(s.id)} className="underline">
              {s.name}
            </Link>
          </h2>
          <p className="kicker mb-2 text-neutral-500">
            {upcoming} upcoming · {live} live · {toFinish} to finish
          </p>
          {list.length === 0 ? (
            <p className="kicker">No active competitions for this sport.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Competition</th>
                    <th className={th}>Upcoming</th>
                    <th className={th}>Live</th>
                    <th className={th}>To finish</th>
                    <th className={th}>Over 2 hours</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(({ c, n }) => (
                    <tr key={c.id} className="border-b border-rule">
                      <td className="py-2 pr-3 font-bold">
                        <Link href={byComp(c.id)} className="underline">
                          {c.name}
                        </Link>
                        {c.season ? (
                          <span className="kicker ml-2 font-normal text-neutral-500">
                            {c.season}
                          </span>
                        ) : null}
                      </td>
                      <td className={td}>{n.upcoming}</td>
                      <td className={td}>{n.live}</td>
                      <td className={`${td} ${n.toFinish ? 'font-bold text-red-600' : ''}`}>
                        {n.toFinish}
                      </td>
                      <td className={` ${n.late ? 'font-bold text-red-600' : ''}`}>{n.late}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}

      {noSport.length > 0 && (
        <section className="mb-8">
          <h2 className="headline mb-1 text-3xl">No sport set</h2>
          <p className="kicker mb-2 text-neutral-500">
            These competitions have no sport. Set it in the admin.
          </p>
          <ul className="list-disc pl-5 text-sm">
            {noSport.map((c) => {
              const n = byCompId.get(String(c.id)) ?? { upcoming: 0, live: 0, toFinish: 0, late: 0 }
              return (
                <li key={c.id}>
                  <Link href={byComp(c.id)} className="underline">
                    {c.name}
                  </Link>{' '}
                  · {n.upcoming} upcoming · {n.live} live · {n.toFinish} to finish
                </li>
              )
            })}
          </ul>
        </section>
      )}

      <p className="kicker text-neutral-500">
        "To finish" counts live matches and matches whose kickoff time has passed but are still
        scheduled. If a link above opens the full Matches list without a filter, use the Filters
        menu there: the Sport field is filled from each match's competition.
      </p>
    </div>
  )
}

