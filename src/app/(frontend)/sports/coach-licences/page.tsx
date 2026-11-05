/**
 * sports/coach-licences/page.tsx
 * /sports/coach-licences: every coach with their CURRENT CLUB (the clubs of their open stints, with
 * the role) or "Unattached" when they have none, and their HIGHEST licence (the highest valid one;
 * an all-expired set shows the highest expired licence marked expired; no licence shows "None
 * recorded"). CAF and UEFA licences are parallel ladders of equivalent standard, grouped into five
 * tiers (CAF D / UEFA C, CAF C, CAF B / UEFA B, CAF A / UEFA A, CAF Pro / UEFA Pro), so equivalent
 * licences count as the same level. Filters: licence tier (that tier or higher, or exactly that
 * tier), club status (attached or unattached), sport, men's or women's teams, and a name search.
 * Sort by highest licence, name or club. Shows counts per highest tier split into attached and
 * unattached. See lib/coachLicences.ts and lib/licences.ts for the exact rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { BarList } from '@/components/BarList'
import { getPayloadClient } from '@/lib/articles'
import { byTier, filterRows, rowsOf, sortRows, type CoachRow } from '@/lib/coachLicences'
import { TIERS } from '@/lib/licences'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Coach licences',
  description:
    'Every coach, their current club or whether they are unattached, and the highest licence they hold.',
  path: '/sports/coach-licences',
})

const sel = 'w-full border border-ink p-2 text-sm'
const PAGE = 100

function Highest({ r }: { r: CoachRow }) {
  if (!r.highest) return <span className="text-neutral-500">None recorded</span>
  const h = r.highest
  return (
    <span>
      <strong>{h.expired ? h.label : r.highestLabel}</strong>
      {h.expired ? <span className="kicker ml-2 text-red-600">expired {h.expires}</span> : null}
    </span>
  )
}

export default async function CoachLicencesPage({
  searchParams,
}: {
  searchParams: Promise<{
    tier?: string
    exact?: string
    club?: string
    sport?: string
    gender?: string
    q?: string
    sort?: string
    page?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [sportsRes, coachesRes, stintsRes] = await Promise.all([
    payload.find({ collection: 'sports', sort: 'name', limit: 100, depth: 0 }),
    payload.find({
      collection: 'coaches',
      sort: 'name',
      limit: 10000,
      pagination: false,
      depth: 0,
    }),
    payload.find({
      collection: 'coach-stints',
      where: { endDate: { exists: false } },
      limit: 20000,
      pagination: false,
      depth: 2,
    }),
  ])
  const sports = sportsRes.docs as any[]
  const all = rowsOf(coachesRes.docs as any[], stintsRes.docs as any[])

  const tierN = Number(sp.tier)
  const tier = TIERS.some((t) => t.tier === tierN) ? tierN : undefined
  const exact = sp.exact === '1'
  const club = sp.club === 'attached' || sp.club === 'unattached' ? sp.club : undefined
  const sport = sports.find((s) => String(s.id) === sp.sport)
  const gender = sp.gender === 'men' || sp.gender === 'women' ? sp.gender : undefined
  const q = (sp.q ?? '').trim().slice(0, 60)
  const sort = sp.sort === 'name' || sp.sort === 'club' ? sp.sort : 'licence'

  const rows = sortRows(
    filterRows(all, {
      tier,
      exact,
      club,
      sportId: sport ? String(sport.id) : undefined,
      gender,
      q,
    }),
    sort,
  )
  const dist = byTier(rows)
  const unattached = rows.filter((r) => r.unattached).length
  const noLicence = rows.filter((r) => !r.highest).length

  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), pages)
  const shown = rows.slice((page - 1) * PAGE, page * PAGE)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({
      tier: tier ? String(tier) : undefined,
      exact: exact ? '1' : undefined,
      club,
      sport: sport ? String(sport.id) : undefined,
      gender,
      q: q || undefined,
      sort: sort === 'licence' ? undefined : sort,
      ...p,
    }).forEach(([k, v]) => v && u.set(k, v))
    const s = u.toString()
    return s ? `/sports/coach-licences?${s}` : '/sports/coach-licences'
  }
  const filtered = Boolean(tier || club || sport || gender || q)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Coach licences
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Every coach we track, the club they are with now (or Unattached), and the highest coaching
        licence they hold. CAF and UEFA licences are parallel ladders of equivalent standard, so
        equivalent licences sit at the same level.
      </p>

      <form
        action="/sports/coach-licences"
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <input name="q" defaultValue={q} placeholder="Search coach" className={sel} />
        <select name="tier" defaultValue={tier ?? ''} className={sel} aria-label="Licence level">
          <option value="">Any licence (or none)</option>
          {TIERS.map((t) => (
            <option key={t.tier} value={t.tier}>
              {t.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="exact" value="1" defaultChecked={exact} />
          Exactly this level (not higher)
        </label>
        <select name="club" defaultValue={club ?? ''} className={sel} aria-label="Club status">
          <option value="">With a club or unattached</option>
          <option value="attached">With a club</option>
          <option value="unattached">Unattached</option>
        </select>
        <select name="sport" defaultValue={sport?.id ?? ''} className={sel} aria-label="Sport">
          <option value="">All sports</option>
          {sports.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="gender" defaultValue={gender ?? ''} className={sel} aria-label="Teams">
          <option value="">Men's and women's teams</option>
          <option value="men">Coaching men's teams</option>
          <option value="women">Coaching women's teams</option>
        </select>
        <select name="sort" defaultValue={sort} className={sel} aria-label="Sort">
          <option value="licence">Sort by highest licence</option>
          <option value="name">Sort by name</option>
          <option value="club">Sort by club</option>
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/coach-licences" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {all.length === 0 ? (
        <p className="kicker">
          No coaches recorded yet. Add them in the admin under Scores, Coaches.
        </p>
      ) : rows.length === 0 ? (
        <p className="kicker">No coaches match these filters.</p>
      ) : (
        <>
          <p className="kicker mb-4 text-neutral-500">
            {rows.length} coach{rows.length === 1 ? '' : 'es'} · {unattached} unattached ·{' '}
            {rows.length - unattached} with a club · {noLicence} with no licence on record
          </p>

          <section className="mb-8">
            <BarList
              title="Coaches by highest valid licence level"
              rows={[
                ...dist.counts.map((c) => ({
                  label: c.label,
                  value: c.total,
                  note: `${c.attached} with a club, ${c.unattached} unattached`,
                })),
                ...(dist.none.total > 0
                  ? [
                      {
                        label: 'No valid licence recorded',
                        value: dist.none.total,
                        note: `${dist.none.attached} with a club, ${dist.none.unattached} unattached`,
                      },
                    ]
                  : []),
              ]}
            />
          </section>

          <section className="mb-8 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-ink text-left">
                  <th className="py-2 pr-3">Coach</th>
                  <th className="py-2 pr-3">Current club</th>
                  <th className="py-2 pr-3">Highest licence</th>
                  <th className="py-2 pr-3">All licences held</th>
                  <th className="py-2 pr-3">Nationality</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-rule align-top">
                    <td className="py-2 pr-3 font-bold">{r.name}</td>
                    <td className="py-2 pr-3">
                      {r.unattached ? (
                        <span className="kicker border border-rule px-2 py-1">Unattached</span>
                      ) : (
                        r.clubs.map((c, i) => (
                          <span key={`${c.teamId}${c.role}`}>
                            {i > 0 && ', '}
                            <Link
                              href={`/sports/coaches?team=${c.teamId}#team-history`}
                              className="underline"
                            >
                              {c.team}
                            </Link>{' '}
                            <span className="text-neutral-500">({c.roleLabel})</span>
                          </span>
                        ))
                      )}
                    </td>
                    <td className="py-2 pr-3">
                      <Highest r={r} />
                    </td>
                    <td className="py-2 pr-3">
                      {r.held.length
                        ? r.held
                            .map(
                              (h) =>
                                `${h.label}${h.year ? ` ${h.year}` : ''}${h.expired ? ' (expired)' : ''}`,
                            )
                            .join(', ')
                        : '-'}
                    </td>
                    <td className="py-2 pr-3">{r.nationality || '-'}</td>
                  </tr>
                ))}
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
              <span className="kicker">
                Page {page} of {pages}
              </span>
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
        A coach's current club is the club of each stint that has no end date; a coach with none is
        Unattached. Licences are grouped into five levels by equivalent standard: CAF D and UEFA C,
        CAF C, CAF B and UEFA B, CAF A and UEFA A, then CAF Pro and UEFA Pro. A coach holding
        equivalent licences (such as CAF A and UEFA A) is at the same level, and both are shown. The
        highest licence is the highest valid one; one past its expiry date is marked expired and
        only counts as the highest when no valid licence is held. Equivalent levels describe the
        standard of the course, not whether one confederation accepts the other's licence for a job.
        The Sport and Teams filters look at the clubs a coach is with now, so an unattached coach
        has no sport or gender. "Other" licences rank below the named ones.
      </p>
    </div>
  )
}

