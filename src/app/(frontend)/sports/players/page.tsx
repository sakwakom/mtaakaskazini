/**
 * sports/players/page.tsx
 * /sports/players: every squad player, filterable by gender, team, position and name. Positions
 * can be filtered exactly (Right Back, Striker...) or by group (Defenders, Midfielders, Forwards).
 * Each row shows team, shirt number, position, gender and the career figures counted from match
 * events linked to the player: goals (scored and penalties), own goals, yellow cards and red cards
 * (red or second yellow). Sort by name or by goals. 50 players per page. Players with no gender set
 * are left out when a gender is chosen.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Players',
  description: 'Squad players with team, position, gender, goals and cards.',
  path: '/sports/players',
})

const PAGE = 50
const sel = 'w-full border border-ink p-2 text-sm'

const POSITIONS = [
  { label: 'Goalkeeper', value: 'GK' },
  { label: 'Right Back', value: 'RB' },
  { label: 'Center Back', value: 'CB' },
  { label: 'Left Back', value: 'LB' },
  { label: 'Midfielder', value: 'MID' },
  { label: 'Left Winger', value: 'LW' },
  { label: 'Right Winger', value: 'RW' },
  { label: 'Striker', value: 'S' },
]
const GROUPS: { label: string; value: string; codes: string[] }[] = [
  { label: 'Defenders (all)', value: 'def', codes: ['RB', 'CB', 'LB'] },
  { label: 'Midfielders (all)', value: 'mid', codes: ['MID', 'LW', 'RW'] },
  { label: 'Forwards', value: 'fwd', codes: ['S'] },
]
const GENDERS = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
]
const posLabel = (v: string | null) => POSITIONS.find((p) => p.value === v)?.label ?? '-'
const genderLabel = (v: string | null) => GENDERS.find((g) => g.value === v)?.label ?? '-'

type Stat = { goals: number; og: number; yellow: number; red: number }

export default async function PlayersPage({
  searchParams,
}: {
  searchParams: Promise<{
    gender?: string
    team?: string
    pos?: string
    q?: string
    sort?: string
    page?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()

  const teams = (await payload.find({ collection: 'teams', sort: 'name', limit: 1000, depth: 0 }))
    .docs as any[]

  const gender = GENDERS.find((g) => g.value === sp.gender)?.value
  const team = teams.find((t) => String(t.id) === sp.team)
  const group = GROUPS.find((g) => g.value === sp.pos)
  const exact = POSITIONS.find((p) => p.value === sp.pos)?.value
  const q = (sp.q ?? '').trim().slice(0, 60)
  const sort = sp.sort === 'goals' ? 'goals' : 'name'

  const and: Where[] = []
  if (gender) and.push({ gender: { equals: gender } })
  if (team) and.push({ team: { equals: team.id } })
  if (group) and.push({ position: { in: group.codes } })
  else if (exact) and.push({ position: { equals: exact } })
  if (q) and.push({ name: { like: q } })

  const [playersRes, matchesRes] = await Promise.all([
    payload.find({
      collection: 'squad-players',
      where: and.length ? { and } : {},
      sort: 'name',
      limit: 3000,
      pagination: false,
      depth: 1,
    }),
    payload.find({
      collection: 'matches',
      where: { hidden: { not_equals: true } },
      select: { events: true },
      limit: 5000,
      pagination: false,
      depth: 0,
    }),
  ])
  const players = playersRes.docs as any[]

  // career figures from the events linked to a squad player
  const stats = new Map<string, Stat>()
  for (const m of matchesRes.docs as any[]) {
    for (const e of m.events ?? []) {
      const ref = e.playerRef && typeof e.playerRef === 'object' ? e.playerRef.id : e.playerRef
      if (!ref) continue
      const s = stats.get(String(ref)) ?? { goals: 0, og: 0, yellow: 0, red: 0 }
      if (e.type === 'goal' || e.type === 'penalty') s.goals++
      else if (e.type === 'own-goal') s.og++
      else if (e.type === 'yellow') s.yellow++
      else if (e.type === 'red' || e.type === 'second-yellow') s.red++
      stats.set(String(ref), s)
    }
  }
  const of = (id: number): Stat => stats.get(String(id)) ?? { goals: 0, og: 0, yellow: 0, red: 0 }

  const sorted =
    sort === 'goals'
      ? [...players].sort(
          (a, b) => of(b.id).goals - of(a.id).goals || String(a.name).localeCompare(b.name),
        )
      : players

  const pages = Math.max(1, Math.ceil(sorted.length / PAGE))
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), pages)
  const shown = sorted.slice((page - 1) * PAGE, page * PAGE)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      gender,
      team: team ? String(team.id) : undefined,
      pos: group?.value ?? exact,
      q: q || undefined,
      sort: sort === 'goals' ? 'goals' : undefined,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/players?${s}` : '/sports/players'
  }
  const filtered = Boolean(gender || team || group || exact || q)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">Players</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Squad players of the teams we cover, with goals and cards counted from the matches entered.
      </p>

      <form action="/sports/players" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Search player" className={sel} />
        <select name="gender" defaultValue={gender ?? ''} className={sel} aria-label="Gender">
          <option value="">All genders</option>
          {GENDERS.map((g) => (
            <option key={g.value} value={g.value}>
              {g.label}
            </option>
          ))}
        </select>
        <select name="team" defaultValue={team?.id ?? ''} className={sel} aria-label="Team">
          <option value="">All teams</option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        <select
          name="pos"
          defaultValue={group?.value ?? exact ?? ''}
          className={sel}
          aria-label="Position"
        >
          <option value="">All positions</option>
          <optgroup label="Groups">
            {GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </optgroup>
          <optgroup label="Exact position">
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </optgroup>
        </select>
        <select name="sort" defaultValue={sort} className={sel} aria-label="Sort">
          <option value="name">Sort by name</option>
          <option value="goals">Sort by goals</option>
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/players" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {sorted.length === 0 ? (
        <p className="kicker">No players match these filters.</p>
      ) : (
        <>
          <p className="kicker mb-2 text-neutral-500">
            {sorted.length} player{sorted.length === 1 ? '' : 's'}
            {pages > 1 ? ` · page ${page} of ${pages}` : ''}
          </p>
          <section className="mb-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Player</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2 pr-3 text-right">No.</th>
                  <th className="py-2 pr-3">Position</th>
                  <th className="py-2 pr-3">Gender</th>
                  {['Goals', 'Own goals', 'Yellow', 'Red'].map((h) => (
                    <th key={h} className="py-2 pr-3 text-right">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((p) => {
                  const s = of(p.id)
                  const t = typeof p.team === 'object' && p.team ? p.team : null
                  return (
                    <tr key={p.id} className="border-b border-rule">
                      <td className="py-2 pr-3 font-bold">{p.name}</td>
                      <td className="py-2 pr-3">
                        {t ? (
                          <Link
                            href={link({ team: String(t.id), page: undefined })}
                            className="underline"
                          >
                            {t.name}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-2 pr-3 text-right">{p.shirtNumber ?? '-'}</td>
                      <td className="py-2 pr-3">{posLabel(p.position ?? null)}</td>
                      <td className="py-2 pr-3">{genderLabel(p.gender ?? null)}</td>
                      <td className="py-2 pr-3 text-right">{s.goals}</td>
                      <td className="py-2 pr-3 text-right">{s.og}</td>
                      <td className="py-2 pr-3 text-right">{s.yellow}</td>
                      <td className="py-2 pr-3 text-right">{s.red}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>

          {pages > 1 && (
            <div className="mb-6 flex items-center justify-between">
              {page > 1 ? (
                <Link
                  href={link({ page: String(page - 1) })}
                  className="kicker border border-ink px-3 py-2"
                >
                  ← Previous
                </Link>
              ) : (
                <span className="kicker border border-rule px-3 py-2 text-neutral-400">
                  ← Previous
                </span>
              )}
              {page < pages ? (
                <Link
                  href={link({ page: String(page + 1) })}
                  className="kicker border border-ink px-3 py-2"
                >
                  Next →
                </Link>
              ) : (
                <span className="kicker border border-rule px-3 py-2 text-neutral-400">Next →</span>
              )}
            </div>
          )}
        </>
      )}
      <p className="kicker mt-6 text-neutral-500">
        Figures count only events linked to a squad player. Players with no gender set are left out
        when a gender is chosen.
      </p>
    </div>
  )
}
