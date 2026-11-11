/**
 * sports/pata-grao/page.tsx
 * /sports/pata-grao ("find the pitch"): a directory of every active stadium. Each card has a small
 * Google map (loaded when "Show map" is pressed) and an open-in-Google-Maps link, whether the
 * ground is public or private, who manages it, the capacity, the minimum cost of hiring it for a
 * match (security, generator, ambulance and other provisions are not included), the average
 * attendance and fill once the ground has 3 finished home matches with attendance (neutral
 * matches are not counted), the home teams (more than one is allowed, set in the admin) and a
 * "Show pitch usage" button that opens the Stadiums page for that ground. Filters: search by name,
 * area or authority, county, public or private, managing authority type and home team. 24
 * pitches per page.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { StadiumMapCard } from '@/components/StadiumMapCard'
import { getPayloadClient } from '@/lib/articles'
import { matchCounty } from '@/lib/counties'
import { safeHttp } from '@/lib/events'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'
import { AUTHORITY_TYPES, OWNERSHIP, labelOf } from '@/lib/stadiumLists'
import {
  MIN_ATTENDANCE_MATCHES,
  SHOW_ATTENDANCE_PUBLICLY,
  stadiumTotals,
  usageRows,
} from '@/lib/stadiumUsage'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Pata Grao: find the pitch',
  description:
    'Find football pitches and stadiums across Kenya: where they are, who manages them, capacity, hire cost, which teams play there at home, and how often they are used.',
  path: '/sports/pata-grao',
})

const PAGE = 24
const sel = 'w-full border border-ink p-2 text-sm'
const cty = (c: unknown) => matchCounty(c) ?? String(c ?? '').trim()
const homeOf = (s: any): any[] =>
  (Array.isArray(s.homeTeams) ? s.homeTeams : []).filter((t: any) => t && typeof t === 'object')

export default async function PataGraoPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string
    county?: string
    ownership?: string
    authority?: string
    team?: string
    page?: string
  }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [stadiumsRes, matchesRes] = await Promise.all([
    payload.find({
      collection: 'stadiums',
      where: { active: { not_equals: false } },
      sort: 'name',
      limit: 3000,
      pagination: false,
      depth: 1,
    }),
    payload.find({
      collection: 'matches',
      where: {
        and: [
          { status: { equals: 'finished' } },
          { stadium: { exists: true } },
          { hidden: { not_equals: true } },
        ],
      },
      select: {
        stadium: true,
        homeTeam: true,
        awayTeam: true,
        home: true,
        away: true,
        kickoff: true,
        competition: true,
        isNeutral: true,
        status: true,
        totalAttendance: true,
      },
      limit: 10000,
      pagination: false,
      depth: 1,
    }),
  ])
  const all = stadiumsRes.docs as any[]

  // average attendance per stadium, from finished HOME matches only
  const stats = new Map<number, ReturnType<typeof stadiumTotals>[number]>()
  if (SHOW_ATTENDANCE_PUBLICLY)
    for (const s of stadiumTotals(usageRows(matchesRes.docs as any[], []))) stats.set(s.id, s)
  const usage = new Map<number, number>() // matches per ground, for the ordering
  for (const s of stadiumTotals(usageRows(matchesRes.docs as any[], []))) usage.set(s.id, s.matches)

  const counties = [...new Set(all.map((s) => cty(s.county)).filter(Boolean))].sort()
  const teams = new Map<string, string>()
  for (const s of all) for (const t of homeOf(s)) teams.set(String(t.id), String(t.name))
  const teamList = [...teams.entries()].sort((a, b) => a[1].localeCompare(b[1]))

  const q = (sp.q ?? '').trim().slice(0, 60)
  const county = sp.county && counties.includes(sp.county) ? sp.county : undefined
  const ownership = OWNERSHIP.find((o) => o.value === sp.ownership)?.value
  const authority = AUTHORITY_TYPES.find((a) => a.value === sp.authority)?.value
  const team = sp.team && teams.has(sp.team) ? sp.team : undefined

  const list = all.filter((s) => {
    if (county && cty(s.county) !== county) return false
    if (ownership && s.ownership !== ownership) return false
    if (authority && s.authorityType !== authority) return false
    if (team && !homeOf(s).some((t) => String(t.id) === team)) return false
    if (q) {
      const hay = `${s.name} ${s.location ?? ''} ${s.county ?? ''} ${s.managingAuthority ?? ''}`
      if (!hay.toLowerCase().includes(q.toLowerCase())) return false
    }
    return true
  })
  list.sort((a, b) => (usage.get(b.id) ?? 0) - (usage.get(a.id) ?? 0) || String(a.name).localeCompare(String(b.name))) // busiest grounds first

  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const page = Math.min(Math.max(Number(sp.page) || 1, 1), pages)
  const shown = list.slice((page - 1) * PAGE, page * PAGE)

  const link = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({ q: q || undefined, county, ownership, authority, team, ...p }).forEach(
      ([k, v]) => v && u.set(k, v),
    )
    const s = u.toString()
    return s ? `/sports/pata-grao?${s}` : '/sports/pata-grao'
  }
  const filtered = Boolean(q || county || ownership || authority || team)

  return (
    <div className="py-8">
      <h1 className="headline mb-1 text-5xl md:text-6xl">Pata Grao</h1>
      <p className="kicker mb-3 border-b border-ink pb-4 text-neutral-500">Find the pitch</p>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Pitches and stadiums across Kenya: where they are, who manages them, how many they hold,
        what they cost to hire, and which teams play there at home. A ground can have more than one
        home team. Press Show pitch usage to see how often a ground has been used.
      </p>

      <form action="/sports/pata-grao" className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search pitch, area or authority"
          className={sel}
        />
        <select name="county" defaultValue={county ?? ''} className={sel} aria-label="County">
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          name="ownership"
          defaultValue={ownership ?? ''}
          className={sel}
          aria-label="Public or private"
        >
          <option value="">Public and private</option>
          {OWNERSHIP.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <select
          name="authority"
          defaultValue={authority ?? ''}
          className={sel}
          aria-label="Managing authority type"
        >
          <option value="">Any managing authority</option>
          {AUTHORITY_TYPES.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>
        <select name="team" defaultValue={team ?? ''} className={sel} aria-label="Home team">
          <option value="">Any home team</option>
          {teamList.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href="/sports/pata-grao" className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {list.length === 0 ? (
        <p className="kicker">No pitches match these filters.</p>
      ) : (
        <>
          <p className="kicker mb-3 text-neutral-500">
            {list.length} pitch{list.length === 1 ? '' : 'es'}
            {pages > 1 ? ` · page ${page} of ${pages}` : ''}
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((s) => {
              const county = cty(s.county)
              const place = [s.location, county].filter(Boolean).join(', ')
              const query = [s.name, s.location, county, 'Kenya'].filter(Boolean).join(', ')
              const href =
                safeHttp(s.mapUrl) ??
                `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
              const homes = homeOf(s)
              const authorityText = [labelOf(AUTHORITY_TYPES, s.authorityType), s.managingAuthority]
                .filter(Boolean)
                .join(' · ')
              const st = stats.get(s.id)
              const capacity = typeof s.capacity === 'number' && s.capacity > 0 ? s.capacity : null
              const hire = typeof s.hireCost === 'number' ? s.hireCost : null
              return (
                <article key={s.id} className="flex flex-col gap-3">
                  <StadiumMapCard name={s.name} place={place} query={query} href={href} />
                  <p className="kicker tabular-nums text-neutral-500">{usage.get(s.id) ?? 0} match{(usage.get(s.id) ?? 0) === 1 ? '' : 'es'} played</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {labelOf(OWNERSHIP, s.ownership) && (
                      <span className="kicker border border-ink px-2 py-1">
                        {labelOf(OWNERSHIP, s.ownership)}
                      </span>
                    )}
                    {authorityText && (
                      <span className="kicker text-neutral-500">{authorityText}</span>
                    )}
                  </div>
                  <ul className="text-sm">
                    <li>
                      <span className="kicker text-neutral-500">Capacity: </span>
                      {capacity ? capacity.toLocaleString('en-US') : 'not recorded'}
                    </li>
                    <li>
                      <span className="kicker text-neutral-500">Hire per match: </span>
                      {hire !== null ? (
                        <>
                          from {kesText(hire)}{' '}
                          <span className="text-neutral-500">
                            (minimum: security, generator, ambulance and other provisions extra)
                          </span>
                        </>
                      ) : (
                        'not recorded'
                      )}
                    </li>
                    {st && st.avgAttendance !== null && (
                      <li>
                        <span className="kicker text-neutral-500">Average attendance: </span>
                        {st.avgAttendance.toLocaleString('en-US')}
                        {st.avgPct !== null ? ` (${st.avgPct}% of capacity)` : ''}{' '}
                        <span className="text-neutral-500">over {st.attMatches} home matches</span>
                      </li>
                    )}
                  </ul>
                  <p className="text-sm">
                    <span className="kicker text-neutral-500">
                      {homes.length > 1 ? 'Home teams' : 'Home team'}:{' '}
                    </span>
                    {homes.length > 0 ? (
                      homes.map((t, i) => (
                        <span key={t.id}>
                          {i > 0 && ', '}
                          <Link
                            href={link({ team: String(t.id), page: undefined })}
                            className="underline"
                          >
                            {t.name}
                          </Link>
                        </span>
                      ))
                    ) : (
                      <span className="text-neutral-500">none recorded</span>
                    )}
                  </p>
                  <Link
                    href={`/sports/stadiums?stadium=${s.id}`}
                    className="kicker w-fit border border-ink px-3 py-2 hover:bg-ink hover:text-white"
                  >
                    Show pitch usage
                  </Link>
                </article>
              )
            })}
          </div>

          {pages > 1 && (
            <div className="mt-8 flex items-center justify-between">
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
        Home teams are the teams staff have recorded for each ground. Usage counts on the Stadiums
        page come from the matches played. The hire cost is the minimum a team pays to use the
        ground for one match. Average attendance appears once a ground has {MIN_ATTENDANCE_MATCHES}{' '}
        finished home matches with attendance entered, and neutral matches are not counted. The map
        loads from Google when you press Show map.
      </p>
    </div>
  )
}
