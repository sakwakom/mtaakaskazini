/**
 * sports/ticket-platforms/free-and-gate/page.tsx
 * Ticket platforms, FREE ENTRY AND GATE ONLY: matches that sold no tickets online. For free entry:
 * how many matches per competition and per team, the opponent's league position at kickoff, and
 * the minimum venue hire spend on matches that earned no gate, compared with gate-only and platform
 * matches. For gate-only: how many matches per competition and per team and the opponent's
 * position. A final pair of charts compares each team's gate-only matches with its matches on a
 * ticket platform: which teams mix the two, and which use only one. Hire cost is a minimum (saved
 * cost, else the stadium's current rate; unknown is left out and counted, never 0); a neutral match
 * is charged to no team. Every chart has its own card. See lib/ticketPlatformStats.ts for the rules.
 */
import { ChartCard } from '@/components/ChartCard'
import { ChartGrid } from '@/components/ChartGrid'
import { PlatformShell } from '@/components/PlatformShell'
import { kesText } from '@/lib/money'
import { pageMeta } from '@/lib/seo'
import { loadPlatformData } from '@/lib/ticketPlatformData'
import {
  bandsOf,
  coverage,
  freeHireByTeam,
  hireVsFree,
  kindByCompetition,
  kindByTeam,
  mixedSellers,
  ofKind,
  plural,
} from '@/lib/ticketPlatformStats'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Free entry and gate-only matches',
  description:
    'How many matches were free entry or gate-only, the opponent position, the cost of hiring the ground, and teams that mix gate sales with ticket platforms.',
  path: '/sports/ticket-platforms/free-and-gate',
})

const td = 'py-2 pr-3 text-right'
const th = 'py-2 pr-3 text-right'

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const data = await loadPlatformData(await searchParams)
  const { rows, filters } = data

  const free = ofKind(rows, 'free')
  const gate = ofKind(rows, 'gate')
  const cov = coverage(rows)
  const freeComps = kindByCompetition(rows, 'free')
  const freeTeams = kindByTeam(rows, 'free')
  const gateComps = kindByCompetition(rows, 'gate')
  const gateTeams = kindByTeam(rows, 'gate')
  const freeBands = bandsOf(free)
  const gateBands = bandsOf(gate)
  const hire = hireVsFree(rows)
  const freeHire = freeHireByTeam(rows)
  const mixed = mixedSellers(rows)

  const mixedTeams = mixed.filter((m) => m.mixed)
  const onlyGate = mixed.filter((m) => m.platform === 0 && m.gateOnly > 0)
  const onlyPlatform = mixed.filter((m) => m.gateOnly === 0 && m.platform > 0)
  const bestBand = (b: ReturnType<typeof bandsOf>) => [...b.bands].sort((x, y) => y.n - x.n)[0]
  const freeHireTotal = hire[0]
  const unknownHire = freeHireTotal.unknown

  return (
    <PlatformShell
      path="/sports/ticket-platforms/free-and-gate"
      title="Free entry and gate-only matches"
      intro="Matches that sold no tickets online: free entry, and gate-only sales. How many there are, who plays them, the cost of hiring the ground, and teams that mix gate sales with a ticket platform."
      filters={filters}
      seasons={data.seasons}
      organisers={data.organisers}
      comps={data.comps}
      summary={[
        { label: 'Matches in view', value: rows.length.toLocaleString('en-US') },
        { label: 'Free entry', value: free.length.toLocaleString('en-US') },
        { label: 'Gate only', value: gate.length.toLocaleString('en-US') },
        { label: 'Teams mixing both ways', value: mixedTeams.length },
      ]}
    >
      {rows.length === 0 ? (
        <p className="kicker">No match in view matches these filters.</p>
      ) : (
        <>
          <ChartCard
            id="overall"
            title="How tickets are sold overall"
            what="Every match in view, by how its tickets are sold: on a platform, online with no platform recorded, at the gate only, free entry, or ticket details not entered."
            how="Compare the bars. The dark bars are the two groups this page looks at: free entry and gate only."
            quick={`${plural(free.length, 'match', 'matches')} were free entry and ${plural(gate.length, 'match', 'matches')} were gate-only, out of ${rows.length.toLocaleString('en-US')}.`}
            rows={cov.map((c) => ({
              label: c.label,
              value: c.n,
              hot: c.kind === 'free' || c.kind === 'gate',
            }))}
          />

          <h2 className="headline mb-4 border-b border-ink pb-2 text-3xl">Free entry</h2>

          <ChartGrid>
          <ChartCard
            id="free-comps"
            title="Free-entry matches per competition"
            what="How many matches in each competition had free entry, and what share of that competition's matches that is."
            how="A longer bar means more free matches. The note gives the share of all the competition's matches."
            quick={
              freeComps[0]
                ? `${freeComps[0].name} has the most free-entry matches: ${freeComps[0].n} (${freeComps[0].share}% of its matches).`
                : 'No match in view has free entry.'
            }
            rows={freeComps.map((c) => ({
              label: c.name,
              value: c.n,
              note: `${c.share}% of ${plural(c.total, 'match', 'matches')}`,
            }))}
            empty="No free-entry matches in view."
          />

          <ChartCard
            id="free-teams"
            title="Free-entry matches per team"
            what="How many of each team's home matches had free entry."
            how="Each bar is a home team. The note gives the share of its home matches. Neutral-venue matches are left out."
            quick={
              freeTeams[0]
                ? `${freeTeams[0].name} let fans in free most often: ${freeTeams[0].n} home matches (${freeTeams[0].share}%).`
                : undefined
            }
            rows={freeTeams.map((t) => ({
              label: t.name,
              value: t.n,
              note: `${t.share}% of its ${plural(t.total, 'home match', 'home matches')}`,
            }))}
            empty="No team has a free-entry home match in view."
          />
          </ChartGrid>

          <ChartCard
            id="free-opponent"
            title="Free-entry matches by the opponent's league position"
            what="For each free-entry match, where the visiting team stood in the league table the day before kickoff, grouped into bands."
            how="A longer bar means more free matches against opponents in that part of the table. Only league competitions with at least 3 teams in the table have a position."
            quick={
              free.length - freeBands.unknown > 0
                ? `Most free-entry matches with a known position were against ${bestBand(freeBands).label.toLowerCase().replace('opponent ', 'opponents ')}.`
                : 'No free-entry match has an opponent position yet (it needs a league with results before the match).'
            }
            rows={freeBands.bands.map((b) => ({ label: b.label, value: b.n }))}
          >
            {freeBands.unknown > 0 && (
              <p className="kicker text-neutral-500">
                {plural(freeBands.unknown, 'match has', 'matches have')} no position (not a league,
                or too few results before it).
              </p>
            )}
          </ChartCard>

          <ChartCard
            id="hire-compare"
            title="Venue hire spend: free entry against paid matches"
            what="The minimum spent hiring the ground, for free-entry matches, gate-only matches and matches on a ticket platform."
            how="Free entry earns no gate, so its hire cost is spend with nothing collected. Compare the average per match across the three groups. Hire is a minimum: security, generator and ambulance cost more."
            quick={
              freeHireTotal.known > 0
                ? `Free-entry matches cost at least ${kesText(freeHireTotal.spend)} in hire across ${plural(freeHireTotal.known, 'match', 'matches')}, with no gate collected.`
                : 'No free-entry match has a known hire cost yet.'
            }
            rows={hire
              .filter((h) => h.avg !== null)
              .map((h) => ({
                label: h.label,
                value: h.avg as number,
                note: `average hire per match · ${plural(h.known, 'match', 'matches')} with a known cost, ${kesText(h.spend)} in total`,
                hot: h.label === 'Free entry',
              }))}
            unit=" KES"
            empty="A group needs at least 3 matches with a known hire cost to show an average."
          >
            <div className="mb-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th className="py-2 pr-3">Group</th>
                    <th className={th}>Home matches</th>
                    <th className={th}>With a known hire cost</th>
                    <th className={th}>Minimum hire spend</th>
                    <th className={th}>Average per match</th>
                    <th className={th}>Estimated from current rate</th>
                    <th className={th}>Hire cost not known</th>
                  </tr>
                </thead>
                <tbody>
                  {hire.map((h) => (
                    <tr key={h.label} className="border-b border-rule">
                      <td className="py-2 pr-3 font-bold">{h.label}</td>
                      <td className={td}>{h.matches}</td>
                      <td className={td}>{h.known}</td>
                      <td className={td}>{kesText(h.spend)}</td>
                      <td className={td}>{h.avg !== null ? kesText(h.avg) : '-'}</td>
                      <td className={td}>{h.estimated}</td>
                      <td className={td}>{h.unknown}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="kicker text-neutral-500">
              A match with no hire cost saved on it and no rate on its stadium is left out, never
              counted as zero.
              {unknownHire > 0
                ? ` ${plural(unknownHire, 'free-entry match has', 'free-entry matches have')} no known hire cost.`
                : ''}{' '}
              Neutral-venue matches are charged to no team.
            </p>
          </ChartCard>

          <ChartCard
            id="free-hire-teams"
            title="Hire spend on free-entry matches, per team"
            what="The minimum each team spent hiring the ground for its free-entry home matches, which earned no gate."
            how="A longer bar means more was spent hiring the ground for matches that took no entry money. Matches with an unknown hire cost are left out and counted in the note."
            quick={
              freeHire[0] && freeHire[0].spend > 0
                ? `${freeHire[0].name} spent the most on hire for free-entry matches: at least ${kesText(freeHire[0].spend)}.`
                : undefined
            }
            rows={freeHire
              .filter((t) => t.spend > 0)
              .map((t) => ({
                label: t.name,
                value: t.spend,
                note: `${plural(t.matches, 'free home match', 'free home matches')}${t.unknown ? `, ${t.unknown} with unknown cost` : ''}`,
              }))}
            unit=" KES"
            empty="No team has a free-entry home match with a known hire cost."
          />

          <h2 className="headline mb-4 border-b border-ink pb-2 text-3xl">Gate only</h2>

          <ChartGrid>
          <ChartCard
            id="gate-comps"
            title="Gate-only matches per competition"
            what="How many matches in each competition sold tickets at the gate only, and what share of the competition's matches that is."
            how="A longer bar means gate-only selling is more common there. The note gives the share."
            quick={
              gateComps[0]
                ? `${gateComps[0].name} has the most gate-only matches: ${gateComps[0].n} (${gateComps[0].share}% of its matches).`
                : 'No match in view is gate-only.'
            }
            rows={gateComps.map((c) => ({
              label: c.name,
              value: c.n,
              note: `${c.share}% of ${plural(c.total, 'match', 'matches')}`,
            }))}
            empty="No gate-only matches in view."
          />

          <ChartCard
            id="gate-teams"
            title="Gate-only matches per team"
            what="How many of each team's home matches sold tickets at the gate only."
            how="Each bar is a home team. The note gives its share of home matches. Neutral-venue matches are left out."
            quick={
              gateTeams[0]
                ? `${gateTeams[0].name} sold at the gate only most often: ${gateTeams[0].n} home matches (${gateTeams[0].share}%).`
                : undefined
            }
            rows={gateTeams.map((t) => ({
              label: t.name,
              value: t.n,
              note: `${t.share}% of its ${plural(t.total, 'home match', 'home matches')}`,
            }))}
            empty="No team has a gate-only home match in view."
          />
          </ChartGrid>

          <ChartCard
            id="gate-opponent"
            title="Gate-only matches by the opponent's league position"
            what="For each gate-only match, where the visiting team stood in the league table the day before kickoff, grouped into bands."
            how="A longer bar means more gate-only matches against opponents in that part of the table. Only league competitions with at least 3 teams in the table have a position."
            quick={
              gate.length - gateBands.unknown > 0
                ? `Most gate-only matches with a known position were against ${bestBand(gateBands).label.toLowerCase().replace('opponent ', 'opponents ')}.`
                : 'No gate-only match has an opponent position yet.'
            }
            rows={gateBands.bands.map((b) => ({ label: b.label, value: b.n }))}
          >
            {gateBands.unknown > 0 && (
              <p className="kicker text-neutral-500">
                {plural(gateBands.unknown, 'match has', 'matches have')} no position (not a league,
                or too few results before it).
              </p>
            )}
          </ChartCard>

          <h2 className="headline mb-4 border-b border-ink pb-2 text-3xl">
            Gate-only against a ticket platform
          </h2>

          <ChartGrid>
          <ChartCard
            id="mixed"
            title="Teams that use both gate-only sales and a ticket platform"
            what="For teams that sold some home matches at the gate only and others through a ticket platform, how many of each."
            how="Each bar is a team's number of gate-only home matches. The note gives its platform matches and the share that were gate-only. Free-entry and unrecorded matches are left out of this comparison."
            quick={
              mixedTeams.length
                ? `${plural(mixedTeams.length, 'team uses', 'teams use')} both ways. ${mixedTeams[0].name} has ${mixedTeams[0].gateOnly} gate-only and ${mixedTeams[0].platform} on a platform.`
                : 'No team has mixed gate-only and platform home matches yet.'
            }
            rows={mixedTeams.map((m) => ({
              label: m.name,
              value: m.gateOnly,
              note: `${plural(m.platform, 'match', 'matches')} on a platform · ${m.gateShare}% of its ${plural(m.total, 'match', 'matches')} gate-only`,
            }))}
            empty="No team has mixed gate-only and platform home matches."
          />

          <ChartCard
            id="mixed-share"
            title="Share of gate-only matches, team by team"
            what="For teams that mix both ways, the percentage of their home matches that were gate-only."
            how="A bar near 100% means almost all gate-only. A short bar means mostly a ticket platform."
            rows={[...mixedTeams]
              .sort((a, b) => b.gateShare - a.gateShare || a.name.localeCompare(b.name))
              .map((m) => ({
                label: m.name,
                value: m.gateShare,
                note: `${m.gateOnly} of ${m.total}`,
              }))}
            unit="%"
            empty="No team mixes both ways yet."
          />
          </ChartGrid>

          <ChartCard
            id="only-one"
            title="Teams that always sell one way"
            what="Teams whose home matches were all gate-only, and teams whose home matches were all on a ticket platform."
            how="Teams in the first list never used a platform. Teams in the second never sold at the gate only. Only teams with at least one match of the kind are shown."
            quick={`${plural(onlyGate.length, 'team is', 'teams are')} gate-only throughout and ${plural(onlyPlatform.length, 'team is', 'teams are')} on a platform throughout.`}
          >
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="kicker mb-2">Always gate-only</h3>
                {onlyGate.length ? (
                  <ul className="list-disc pl-5 text-sm">
                    {onlyGate.map((m) => (
                      <li key={m.key}>
                        {m.name} ({plural(m.gateOnly, 'match', 'matches')})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="kicker text-neutral-500">None.</p>
                )}
              </div>
              <div>
                <h3 className="kicker mb-2">Always on a ticket platform</h3>
                {onlyPlatform.length ? (
                  <ul className="list-disc pl-5 text-sm">
                    {onlyPlatform.map((m) => (
                      <li key={m.key}>
                        {m.name} ({plural(m.platform, 'match', 'matches')})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="kicker text-neutral-500">None.</p>
                )}
              </div>
            </div>
          </ChartCard>
        </>
      )}
    </PlatformShell>
  )
}
