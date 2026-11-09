/**
 * sports/referees/analysis/page.tsx
 * Referee analysis, for centre referees (CR) in finished matches. SCATTER with quadrants: matches
 * officiated against cards per match. BULLET: each referee's cards per match against the overall
 * average. SPARKLINE CARDS: the 12 busiest referees by month. DONUT: appointments by referee
 * gender. HEATMAP: appointments by weekday and month. Cards are yellow, second yellow and red
 * events. A referee needs 3 matches to appear on the scatter and bullet charts. Cards per match
 * describes a referee's matches; it is not a judgement of how well they referee.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { CardMatches } from '@/components/CardMatches'
import { ChartCard } from '@/components/ChartCard'
import { Donut } from '@/components/Donut'
import { Heatmap } from '@/components/Heatmap'
import { KpiStrip } from '@/components/KpiStrip'
import { Scatter } from '@/components/Scatter'
import { SparkCards } from '@/components/SparkCards'
import { SubTabs, REF_TABS } from '@/components/SubTabs'
import { getPayloadClient } from '@/lib/articles'
import { T } from '@/lib/chartTheme'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'Referee analysis',
  description:
    'Matches officiated against cards per match, the busiest referees by month, and appointments by weekday.',
  path: '/sports/referees/analysis',
})

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MIN = 3
const CARD = ['yellow', 'second-yellow', 'red']
const dayOf = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const addMonth = (m: string, by: number) => {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 + by, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

type R = {
  name: string
  gender: string
  matches: number
  cards: number
  months: Map<string, number>
}

export default async function Page() {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'matches',
    where: { and: [{ status: { equals: 'finished' } }, { hidden: { not_equals: true } }] },
    select: { officials: true, events: true, kickoff: true, status: true },
    limit: 20000,
    pagination: false,
    depth: 1,
  })
  const refs = new Map<string, R>()
  const grid = DOW.map(() => MON.map(() => 0))
  let counted = 0
  let totalCards = 0
  for (const m of res.docs as any[]) {
    const cr = (m.officials ?? []).find(
      (o: any) => o.role === 'cr' && o.person && typeof o.person === 'object',
    )
    if (!cr || !m.kickoff) continue
    const p = cr.person
    const r = refs.get(String(p.id)) ?? {
      name: String(p.name),
      gender: p.gender === 'female' ? 'Female' : p.gender === 'male' ? 'Male' : 'Gender not set',
      matches: 0,
      cards: 0,
      months: new Map(),
    }
    const cards = (m.events ?? []).filter((e: any) => CARD.includes(e.type)).length
    const day = dayOf(m.kickoff)
    r.matches++
    r.cards += cards
    r.months.set(day.slice(0, 7), (r.months.get(day.slice(0, 7)) ?? 0) + 1)
    refs.set(String(p.id), r)
    grid[(new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7][Number(day.slice(5, 7)) - 1]++
    counted++
    totalCards += cards
  }
  const all = [...refs.values()]
  const avg = counted ? Math.round((totalCards / counted) * 100) / 100 : 0
  const enough = all
    .filter((r) => r.matches >= MIN)
    .map((r) => ({ ...r, cpm: Math.round((r.cards / r.matches) * 100) / 100 }))
  const allMonths = [...new Set(all.flatMap((r) => [...r.months.keys()]))].sort()
  const span: string[] = []
  if (allMonths.length)
    for (
      let m = allMonths[0];
      m <= allMonths[allMonths.length - 1] && span.length < 60;
      m = addMonth(m, 1)
    )
      span.push(m)
  const last12 = span.slice(-12)
  const busiest = [...all]
    .sort((a, b) => b.matches - a.matches || a.name.localeCompare(b.name))
    .slice(0, 12)
  const gender = new Map<string, number>()
  for (const r of all) gender.set(r.gender, (gender.get(r.gender) ?? 0) + r.matches)
  const maxCpm = Math.max(avg * 2, ...enough.map((r) => r.cpm), 1)

  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        Referee analysis
      </h1>
      <SubTabs tabs={REF_TABS} current="analysis" label="Referee pages" />
      <p className="mb-4 max-w-2xl text-sm text-neutral-600">
        Centre referees in finished matches. Cards per match describes a referee&apos;s matches: it
        is not a judgement of how well they referee.
      </p>

      {counted === 0 ? (
        <p className="kicker">
          No finished match has a centre referee recorded yet. Add officials on the match in the
          admin.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Matches with a CR', value: counted },
              { label: 'Referees', value: all.length },
              { label: 'Cards per match', value: avg },
              { label: `With ${MIN}+ matches`, value: enough.length },
            ]}
          />
          <ChartCard
            id="scatter"
            title="Experience against cards per match"
            what="Each dot is a referee: matches as centre referee (across) against cards shown per match (up)."
            how="The dashed lines are the medians. Top right is experienced and card-heavy, bottom left is newer and card-light. Referees need 3 matches to appear."
            kicker="Quadrants"
            empty={`A referee needs ${MIN} matches to appear.`}
          >
            <Scatter
              name="Matches against cards per match"
              xLabel="Matches"
              yLabel="Cards per match"
              quads={[
                'Few matches, card-heavy',
                'Many matches, card-heavy',
                'Few matches, card-light',
                'Many matches, card-light',
              ]}
              points={enough.map((r) => ({
                label: r.name,
                x: r.matches,
                y: r.cpm,
                note: `${r.cards} cards in ${r.matches} matches`,
              }))}
            />
          </ChartCard>
          <ChartCard
            id="bullet"
            title="Cards per match against the overall average"
            what={`Each referee's cards per match, with a marker at the overall average of ${avg}.`}
            how="A bar past the line means more cards than average. Small samples move a lot, so read the match count too."
            kicker="Bullet"
            empty={`A referee needs ${MIN} matches to appear.`}
          >
            {enough.length > 0 && (
              <ul className="space-y-3">
                {[...enough]
                  .sort((a, b) => b.cpm - a.cpm)
                  .slice(0, 25)
                  .map((r) => (
                    <li key={r.name}>
                      <div className="mb-1 flex justify-between text-sm">
                        <strong>{r.name}</strong>
                        <span style={{ fontFamily: T.mono }}>
                          {r.cpm} · {r.matches} matches
                        </span>
                      </div>
                      <div
                        className="relative h-4 rounded-sm"
                        style={{ background: T.track }}
                        role="img"
                        aria-label={`${r.name}: ${r.cpm} cards per match against an average of ${avg}`}
                      >
                        <div
                          className="h-4 rounded-sm"
                          style={{
                            width: `${(r.cpm / maxCpm) * 100}%`,
                            background: r.cpm > avg ? T.d : T.a,
                          }}
                        />
                        <div
                          className="absolute -top-1 h-6 w-0.5"
                          style={{ left: `${(avg / maxCpm) * 100}%`, background: T.text }}
                        />
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </ChartCard>
          <ChartCard
            id="sparks"
            title="The 12 busiest referees, month by month"
            what="Matches as centre referee over the last 12 months with data, for the referees with the most matches."
            how="Click a card to open its detail: every month as a bar, the busiest month and the change from last month."
            kicker="Sparklines"
          >
            <SparkCards
              months={last12}
              name="Busiest referees"
              items={busiest.map((r) => ({
                label: r.name,
                values: last12.map((m) => r.months.get(m) ?? 0),
                note: `${r.matches} matches in all.`,
              }))}
            />
          </ChartCard>
          <ChartCard
            id="gender"
            title="Appointments by referee gender"
            what="How many centre referee appointments went to male and female referees."
            how="Hover a slice: the centre shows its count and share. Set the gender on referees to shrink the unset slice."
            kicker="Donut"
          >
            <Donut
              name="Appointments by referee gender"
              segments={[...gender.entries()].map(([label, value]) => ({ label, value }))}
            />
          </ChartCard>
          <ChartCard
            id="heatmap"
            title="When referees are appointed: weekday by month"
            what="Centre referee appointments by day of the week and month of the year."
            how="Darker cells mean more appointments. Hover or tap a cell to read the count."
            kicker="Heatmap"
          >
            <Heatmap
              rows={DOW}
              cols={MON}
              values={grid}
              name="Appointments by weekday and month"
              unit="appointments"
            />
          </ChartCard>
          <CardMatches />
        </>
      )}
    </div>
  )
}

