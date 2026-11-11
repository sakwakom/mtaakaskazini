/**
 * sports/stadiums/insights/page.tsx
 * Stadium insights, two views. SCHOOLS AND OWNERSHIP: public against private grounds, school
 * grounds against all other grounds, the four-way split, private owner types, how often a school
 * ground is used by the school that owns it (its Owner team) against other teams, the busiest
 * school grounds and school ground use by sport. CONSTITUENCIES: matches per constituency, a
 * table with grounds and home teams, a county summary and the leading constituency in each sport.
 * Filters: sport, county, school grounds only, and who used the ground. Every match counts once as
 * use of its ground, neutral matches included. See lib/groundInsights.ts for the rules.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { KpiStrip } from '@/components/KpiStrip'
import { getPayloadClient } from '@/lib/articles'
import {
  KIND_LABEL,
  NO_CONSTITUENCY,
  PRIVATE_TYPES,
  areas,
  leaderBySport,
  rowsOf,
  tally,
} from '@/lib/groundInsights'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Stadium insights: school grounds and constituencies',
  description:
    'How school grounds are used against other grounds, public against private grounds, and which constituencies host the most matches.',
  path: '/sports/stadiums/insights',
})

const sel = 'w-full border border-ink p-2 text-sm'
const th = 'py-2 pr-3 text-right'
const td = 'py-2 pr-3 text-right'
const plural = (n: number, a: string, b: string) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? a : b}`

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: {
      and: [
        { status: { in: ['finished', 'live', 'halftime'] } },
        { stadium: { exists: true } },
        { hidden: { not_equals: true } },
      ],
    },
    select: {
      stadium: true,
      homeTeam: true,
      awayTeam: true,
      home: true,
      sport: true,
      isNeutral: true,
      status: true,
    },
    limit: 20000,
    pagination: false,
    depth: 1,
  })
  const all = rowsOf(res.docs as any[])

  const view = sp.view === 'constituencies' ? 'constituencies' : 'schools'
  const sports = [...new Set(all.map((r) => r.sport).filter(Boolean))].sort()
  const counties = [...new Set(all.map((r) => r.county))].sort()
  const sport = sports.includes(sp.sport ?? '') ? sp.sport : undefined
  const county = counties.includes(sp.county ?? '') ? sp.county : undefined
  const onlySchool = sp.grounds === 'school'
  const who = sp.who === 'owner' || sp.who === 'others' ? sp.who : undefined

  const base = all.filter((r) => (!sport || r.sport === sport) && (!county || r.county === county))
  const rows = base.filter(
    (r) =>
      (!onlySchool || r.isSchool) &&
      (!who || (who === 'owner' ? r.ownerPlays : r.ownerSet && !r.ownerPlays)),
  )
  const school = rows.filter((r) => r.isSchool)
  const filtered = Boolean(sport || county || onlySchool || who)

  const byOwnership = tally(base, (r) =>
    r.ownership === 'public'
      ? 'Public grounds'
      : r.ownership === 'private'
        ? 'Private grounds'
        : 'Ownership not set',
  )
  const schoolVs = tally(base, (r) => (r.isSchool ? 'School grounds' : 'Other grounds'))
  const kinds = tally(base, (r) => KIND_LABEL[r.kind])
  const privTypes = tally(
    base.filter((r) => r.ownership === 'private'),
    (r) => PRIVATE_TYPES[r.privateType] ?? 'Owner type not set',
  )
  const ownerUse = tally(
    base.filter((r) => r.isSchool),
    (r) =>
      !r.ownerSet
        ? 'Owner team not set'
        : r.ownerPlays
          ? 'Played by the owning school'
          : 'Played by other teams',
  )
  const busiest = tally(school, (r) => r.stadium)
  const schoolBySport = tally(
    base.filter((r) => r.isSchool),
    (r) => r.sport || 'Sport not set',
  )
  const schoolShare = base.length
    ? Math.round((base.filter((r) => r.isSchool).length / base.length) * 1000) / 10
    : 0
  const publicN = byOwnership.find((c) => c.label === 'Public grounds')?.n ?? 0
  const privateN = byOwnership.find((c) => c.label === 'Private grounds')?.n ?? 0

  const cons = areas(rows, 'constituency')
  const counts = areas(rows, 'county')
  const leaders = leaderBySport(rows)
  const unset = rows.filter((r) => r.constituency === NO_CONSTITUENCY).length

  const tab = (v: string, label: string) => (
    <Link
      href={`/sports/stadiums/insights?view=${v}`}
      aria-current={view === v ? 'page' : undefined}
      className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${view === v ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}
    >
      {label}
    </Link>
  )

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Stadium insights
      </h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        How school grounds are used against other grounds, public against private grounds, and which
        constituencies host the most matches. Back to{' '}
        <Link href="/sports/stadiums" className="underline">
          Stadiums
        </Link>
        .
      </p>
      <nav className="mb-5 flex gap-1 overflow-x-auto" aria-label="Insight views">
        {tab('schools', 'Schools and ownership')}
        {tab('constituencies', 'Constituencies')}
      </nav>

      <form
        action="/sports/stadiums/insights"
        className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        <input type="hidden" name="view" value={view} />
        <select name="sport" defaultValue={sport ?? ''} className={sel} aria-label="Sport">
          <option value="">All sports</option>
          {sports.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select name="county" defaultValue={county ?? ''} className={sel} aria-label="County">
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        {view === 'schools' && (
          <>
            <select
              name="grounds"
              defaultValue={onlySchool ? 'school' : ''}
              className={sel}
              aria-label="Grounds"
            >
              <option value="">All grounds</option>
              <option value="school">School grounds only</option>
            </select>
            <select
              name="who"
              defaultValue={who ?? ''}
              className={sel}
              aria-label="Who used the ground"
            >
              <option value="">Used by anyone</option>
              <option value="owner">Used by the owning team</option>
              <option value="others">Used by other teams</option>
            </select>
          </>
        )}
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Filter</button>
          {filtered && (
            <Link href={`/sports/stadiums/insights?view=${view}`} className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {all.length === 0 ? (
        <p className="kicker">No played matches with a stadium yet.</p>
      ) : view === 'schools' ? (
        <>
          <KpiStrip
            items={[
              { label: 'Matches in view', value: rows.length.toLocaleString('en-US') },
              { label: 'On school grounds', value: school.length.toLocaleString('en-US') },
              { label: 'School share (sport and county)', value: `${schoolShare}%` },
              { label: 'Public / private matches', value: `${publicN} / ${privateN}` },
            ]}
          />
          <ChartGrid cols={3}>
          <ChartCard
            id="public-private"
            title="Public grounds against private grounds"
            what="How many matches were played on public grounds and on private grounds."
            how="A longer bar means more matches. Grounds with no ownership set are shown apart."
            quick={
              publicN || privateN
                ? `${publicN >= privateN ? 'Public' : 'Private'} grounds hosted more matches: ${plural(Math.max(publicN, privateN), 'match', 'matches')}.`
                : undefined
            }
            rows={byOwnership.map((c) => ({ label: c.label, value: c.n }))}
          />
          <ChartCard
            id="school-vs-other"
            title="School grounds against all other grounds"
            what="Matches played on school grounds compared with every other ground."
            how="The dark bar is school grounds. The note gives its share of all matches."
            quick={`School grounds hosted ${schoolShare}% of the matches in view.`}
            rows={schoolVs.map((c) => ({
              label: c.label,
              value: c.n,
              hot: c.label === 'School grounds',
              note: base.length
                ? `${Math.round((c.n / base.length) * 1000) / 10}% of matches`
                : undefined,
            }))}
          />
          <ChartCard
            id="kinds"
            title="Public and private school grounds against other grounds"
            what="Matches by kind of ground: public school, private school, other public, other private."
            how="Compare the four bars to see which kind of ground is used most."
            rows={kinds.map((c) => ({
              label: c.label,
              value: c.n,
              hot: c.label.includes('school'),
            }))}
          />
          </ChartGrid>
          <ChartGrid>
          <ChartCard
            id="private-types"
            title="Private grounds by type of owner"
            what="Matches on private grounds, by who owns them: individual, corporate, church, school, sports club or other."
            how="A longer bar means more matches on grounds of that owner type."
            quick={
              privTypes[0]
                ? `${privTypes[0].label} grounds lead private use with ${plural(privTypes[0].n, 'match', 'matches')}.`
                : undefined
            }
            rows={privTypes.map((c) => ({ label: c.label, value: c.n, hot: c.label === 'School' }))}
          />
          <ChartCard
            id="owner-use"
            title="School grounds: used by the owning school or by other teams"
            what="Of the matches on school grounds, how many involved the school's own team (the ground's Owner team) and how many were played by other teams."
            how="Set the Owner team on each school ground in the admin. Grounds without one are counted as owner team not set."
            quick={
              ownerUse[0]
                ? `Most school ground matches were: ${ownerUse[0].label.toLowerCase()} (${plural(ownerUse[0].n, 'match', 'matches')}).`
                : 'No school ground has been played on yet.'
            }
            rows={ownerUse.map((c) => ({
              label: c.label,
              value: c.n,
              hot: c.label === 'Played by the owning school',
            }))}
            empty="No school ground has been played on yet."
          />
          <ChartCard
            id="busiest"
            title="Busiest school grounds"
            what="The school grounds with the most matches."
            how="Each bar is a ground. A taller bar means more matches."
            rows={busiest.map((c) => ({ label: c.label, value: c.n }))}
            empty="No school grounds have matches yet."
          />
          <ChartCard
            id="school-sport"
            title="School ground use by sport"
            what="Matches on school grounds in each sport."
            how="Compare bars to see which sport relies most on school grounds."
            rows={schoolBySport.map((c) => ({ label: c.label, value: c.n }))}
            empty="No school grounds have matches yet."
          />
          </ChartGrid>
        </>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Matches in view', value: rows.length.toLocaleString('en-US') },
              {
                label: 'Constituencies',
                value: cons.filter((c) => c.name !== NO_CONSTITUENCY).length,
              },
              { label: 'Counties', value: counts.length },
              { label: 'Matches with no constituency', value: unset },
            ]}
          />
          <ChartGrid cols={3}>
          <ChartCard
            id="cons-matches"
            title="Matches per constituency"
            what="How many matches each constituency hosted, in the sports and county you chose."
            how="A longer bar means more matches. Set the constituency on each stadium in the admin."
            quick={
              cons.find((c) => c.name !== NO_CONSTITUENCY)
                ? `${cons.find((c) => c.name !== NO_CONSTITUENCY)!.name} (${cons.find((c) => c.name !== NO_CONSTITUENCY)!.county}) hosted the most: ${plural(cons.find((c) => c.name !== NO_CONSTITUENCY)!.matches, 'match', 'matches')}.`
                : 'No stadium has a constituency set yet.'
            }
            rows={cons
              .filter((c) => c.name !== NO_CONSTITUENCY)
              .map((c) => ({
                label: c.name,
                value: c.matches,
                note: `${c.county} · ${plural(c.grounds, 'ground', 'grounds')} · ${plural(c.homeTeams, 'home team', 'home teams')}`,
              }))}
            max={15}
            empty="No stadium has a constituency set yet."
          />
          <ChartCard
            id="cons-leaders"
            title="The leading constituency in each sport"
            what="For each sport, the constituency that hosted the most matches."
            how="Each bar is a sport. The note names the constituency and county."
            rows={leaders.map((l) => ({
              label: l.sport,
              value: l.n,
              note: `${l.name}, ${l.county}`,
            }))}
            empty="No sport has a constituency with matches yet."
          />
          <ChartCard
            id="cons-county"
            title="Matches per county"
            what="How many matches each county hosted."
            how="Use this next to the constituency chart to see how a county's matches are spread."
            rows={counts.map((c) => ({
              label: c.name,
              value: c.matches,
              note: `${plural(c.grounds, 'ground', 'grounds')}`,
            }))}
            max={15}
          />
          </ChartGrid>
          <ChartCard
            id="cons-table"
            title="Every constituency"
            what="Each constituency with its county, grounds, home teams and matches."
            how="Home teams are the distinct home teams that played at grounds there, because teams have no constituency of their own."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Constituency</th>
                    <th className="py-2 pr-3">County</th>
                    <th className={th}>Grounds</th>
                    <th className={th}>Home teams</th>
                    <th className={th}>Matches</th>
                  </tr>
                </thead>
                <tbody>
                  {cons.slice(0, 300).map((c) => (
                    <tr key={`${c.name}${c.county}`} className="border-b border-rule">
                      <td className="py-2 pr-3 font-bold">{c.name}</td>
                      <td className="py-2 pr-3">{c.county}</td>
                      <td className={td}>{c.grounds}</td>
                      <td className={td}>{c.homeTeams}</td>
                      <td className={td}>{c.matches}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </>
      )}
    </div>
  )
}
