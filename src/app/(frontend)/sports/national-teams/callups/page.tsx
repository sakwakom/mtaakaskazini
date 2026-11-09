/**
 * sports/national-teams/callups/page.tsx
 * National team call-ups for one team: how many times each player has been called (bar chart), a grid
 * of the last 10 call-ups (C called, W withdrew), and the table of who was DROPPED and who was ADDED
 * since the previous call-up. Built from the call-ups entered in the admin.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChartCard } from '@/components/ChartCard'
import { KpiStrip } from '@/components/KpiStrip'
import { getPayloadClient } from '@/lib/articles'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: 'National team call-ups',
  description:
    'Who has been called up, who was dropped since the last squad, and how often each player is picked.',
  path: '/sports/national-teams/callups',
})

export default async function Page({ searchParams }: { searchParams: Promise<{ team?: string }> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const teams = (
    await payload.find({
      collection: 'teams',
      where: { isNational: { equals: true } },
      sort: 'name',
      limit: 100,
      depth: 0,
    })
  ).docs as any[]
  const team = teams.find((t) => String(t.id) === sp.team) ?? teams[0]
  const ev = team
    ? ((
        await payload.find({
          collection: 'call-ups',
          where: { team: { equals: team.id } },
          sort: 'date',
          limit: 200,
          pagination: false,
          depth: 1,
        })
      ).docs as any[])
    : []
  const sets = ev.map((e) =>
    (e.players ?? [])
      .filter((r: any) => r.player && typeof r.player === 'object')
      .map((r: any) => ({
        id: String(r.player.id),
        name: String(r.player.name),
        status: String(r.status ?? 'called'),
      })),
  )
  const people = new Map<string, { name: string; calls: number }>()
  sets.forEach((s) =>
    s.forEach((p: any) => {
      const c = people.get(p.id) ?? { name: p.name, calls: 0 }
      if (p.status === 'called') c.calls++
      people.set(p.id, c)
    }),
  )
  const last = sets[sets.length - 1] ?? [],
    prev = sets[sets.length - 2] ?? []
  const inLast = new Set(last.map((p: any) => p.id)),
    inPrev = new Set(prev.map((p: any) => p.id))
  const dropped = prev.filter((p: any) => !inLast.has(p.id)),
    added = last.filter((p: any) => !inPrev.has(p.id))
  const recent = ev.slice(-10)
  const grid = [...people.entries()]
    .sort((a, b) => b[1].calls - a[1].calls || a[1].name.localeCompare(b[1].name))
    .slice(0, 60)
  const mark = (s: any[], id: string) => {
    const p = s.find((x) => x.id === id)
    return !p ? '' : p.status === 'called' ? 'C' : 'W'
  }
  const th = 'py-2 pr-2 text-center'

  return (
    <div className="py-8">
      <p className="kicker">The Analyst</p>
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">
        National team call-ups
      </h1>
      <form action="/sports/national-teams/callups" className="mb-4 flex gap-2">
        <select
          name="team"
          defaultValue={team?.id ?? ''}
          className="border border-ink p-2 text-sm"
          aria-label="Team"
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.displayName || t.name}
              {t.nickname ? ` (${t.nickname})` : ''} · {t.format ?? ''}
            </option>
          ))}
        </select>
        <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Show</button>
      </form>
      {!team || ev.length === 0 ? (
        <p className="kicker">
          No call-up recorded yet. Add one in the admin under Scores, Call-ups.
        </p>
      ) : (
        <>
          <KpiStrip
            items={[
              { label: 'Call-ups recorded', value: ev.length },
              { label: 'Players called ever', value: people.size },
              { label: 'In the latest squad', value: last.length },
              { label: 'Dropped since last', value: ev.length > 1 ? dropped.length : '-' },
            ]}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <ChartCard
              id="dropped"
              title={`Dropped since "${ev[ev.length - 2]?.title ?? 'the previous squad'}"`}
              what="Players who were in the previous squad and are not in the latest one."
              how="Added players are listed beside them. A withdrawal through injury shows in the grid as W."
              quick={
                ev.length > 1
                  ? `${dropped.length} dropped, ${added.length} added.`
                  : 'Needs 2 call-ups.'
              }
            >
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <h4 className="kicker mb-1 border-b border-ink pb-1">
                    Dropped ({dropped.length})
                  </h4>
                  {dropped.map((p: any) => (
                    <p key={p.id} className="border-b border-rule py-1">
                      {p.name}
                    </p>
                  ))}
                </div>
                <div>
                  <h4 className="kicker mb-1 border-b border-ink pb-1">Added ({added.length})</h4>
                  {added.map((p: any) => (
                    <p key={p.id} className="border-b border-rule py-1">
                      {p.name}
                    </p>
                  ))}
                </div>
              </div>
            </ChartCard>
            <ChartCard
              id="calls"
              title="How often each player is called"
              what="The number of call-ups each player was named in."
              how="A longer bar means a steadier place in the squad."
              rows={grid.slice(0, 15).map(([, p]) => ({ label: p.name, value: p.calls }))}
              max={15}
            />
          </div>
          <ChartCard
            id="grid"
            title="Squads over time"
            what={`The last ${recent.length} call-ups, oldest first. C is called, W is withdrew.`}
            how="Read across a row to see a player's run. Hover a column number for the call-up name."
          >
            <div className="overflow-x-auto">
              <table className="text-xs">
                <thead>
                  <tr>
                    <th className="py-2 pr-3 text-left">Player</th>
                    {recent.map((e, i) => (
                      <th
                        key={e.id}
                        title={`${e.title} (${String(e.date).slice(0, 10)})`}
                        className={th}
                      >
                        {ev.length - recent.length + i + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.map(([id, p]) => (
                    <tr key={id} className="border-t border-rule">
                      <td className="py-1 pr-3 font-bold">{p.name}</td>
                      {recent.map((e, i) => (
                        <td key={e.id} className={th}>
                          {mark(sets[ev.length - recent.length + i], id)}
                        </td>
                      ))}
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
