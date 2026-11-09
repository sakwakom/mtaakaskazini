/**
 * CardMatches.tsx (server component)
 * Two tables for the referee analysis page, from finished matches with a centre referee: the 5 matches
 * with the most cards (yellow, second yellow, red) and the latest matches with no cards. Each row shows
 * each team's league position before kick-off (league competitions only), the cards, the centre
 * referee and Derby / Relegation battle tags. A match with no events counts as "no cards" only when
 * it has a score of 0-0, otherwise nothing was entered.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ChartCard } from '@/components/ChartCard'
import { shortComp } from '@/lib/abbrev'
import { getPayloadClient } from '@/lib/articles'
import { positionAt } from '@/lib/ticketPlatformStats'

const ord = (n: number) => `${n}${[, 'st', 'nd', 'rd'][(n % 100 >> 3) ^ 1 && n % 10] || 'th'}`
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)
const day = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const th = 'py-2 pr-3 text-left'

export async function CardMatches() {
  const payload = await getPayloadClient()
  const all = (
    await payload.find({
      collection: 'matches',
      where: { and: [{ status: { equals: 'finished' } }, { hidden: { not_equals: true } }] },
      limit: 5000,
      pagination: false,
      depth: 1,
    })
  ).docs as any[]
  const rows = all
    .map((m) => {
      const cr = (m.officials ?? []).find(
        (o: any) => o.role === 'cr' && o.person && typeof o.person === 'object',
      )
      const ev = m.events ?? []
      const y = ev.filter((e: any) => e.type === 'yellow').length
      const sy = ev.filter((e: any) => e.type === 'second-yellow').length
      const r = ev.filter((e: any) => e.type === 'red').length
      return {
        m,
        cr: cr?.person?.name as string | undefined,
        y,
        sy,
        r,
        cards: y + sy + r,
        entered: ev.length > 0 || (m.homeScore === 0 && m.awayScore === 0),
      }
    })
    .filter((x) => x.cr)
  const most = [...rows]
    .filter((x) => x.cards > 0)
    .sort(
      (a, b) =>
        b.cards - a.cards || b.r - a.r || String(b.m.kickoff).localeCompare(String(a.m.kickoff)),
    )
    .slice(0, 5)
  const none = rows
    .filter((x) => x.cards === 0 && x.entered)
    .sort((a, b) => String(b.m.kickoff).localeCompare(String(a.m.kickoff)))
  const shown = [...most, ...none.slice(0, 15)]

  const leagueIds = [...new Set(shown.map((x) => idOf(x.m.competition)).filter(Boolean))].filter(
    (id) => shown.some((x) => idOf(x.m.competition) === id && x.m.competition?.format === 'league'),
  )
  const league = leagueIds.length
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
          } as any,
          limit: 20000,
          pagination: false,
          depth: 0,
        })
      ).docs as any[])
    : []
  const pos = (x: (typeof rows)[number], team: string) => {
    const c = x.m.competition
    if (!c || c.format !== 'league') return ''
    const p: any = positionAt(
      league,
      c.id,
      team.trim().toLowerCase(),
      Date.parse(x.m.kickoff),
      c.pointsWin ?? 3,
      c.pointsDraw ?? 1,
    )
    return p?.pos ? ` (${ord(p.pos)})` : ''
  }
  const table = (list: typeof rows) => (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ink">
            <th className={th}>Date</th>
            <th className={th}>Match</th>
            <th className={th}>Cards</th>
            <th className={th}>Centre referee</th>
            <th className={th}>Tags</th>
          </tr>
        </thead>
        <tbody>
          {list.map((x) => (
            <tr key={x.m.id} className="border-b border-rule align-top">
              <td className="whitespace-nowrap py-2 pr-3">
                {day(x.m.kickoff)}
                <span className="block text-xs text-neutral-500">
                  {x.m.competition?.name
                    ? shortComp(x.m.competition.name, x.m.competition.shortName)
                    : ''}
                </span>
              </td>
              <td className="py-2 pr-3 font-bold">
                {x.m.home}
                {pos(x, x.m.home)} {x.m.homeScore ?? ''}-{x.m.awayScore ?? ''} {x.m.away}
                {pos(x, x.m.away)}
              </td>
              <td className="whitespace-nowrap py-2 pr-3">
                {x.cards
                  ? `${x.y ? `\u{1F7E8}${x.y} ` : ''}${x.sy ? `\u{1F7E8}\u{1F7E5}${x.sy} ` : ''}${x.r ? `\u{1F7E5}${x.r}` : ''}`
                  : '0'}
              </td>
              <td className="py-2 pr-3">{x.cr}</td>
              <td className="py-2 pr-3">
                {[x.m.isDerby && 'Derby', x.m.isRelegationBattle && 'Relegation battle']
                  .filter(Boolean)
                  .join(', ') || '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <ChartCard
        id="most-cards"
        title="Top 5 matches with the most cards"
        what="The five matches where the centre referee showed the most cards. Team positions are the league table before kick-off."
        how="Derby and relegation matches are tagged. Positions show for league competitions only."
        quick={
          most[0] ? `${most[0].m.home} v ${most[0].m.away}: ${most[0].cards} cards.` : undefined
        }
      >
        {most.length ? table(most) : <p className="text-sm">No match has a card entered yet.</p>}
      </ChartCard>
      <ChartCard
        id="no-cards"
        title="Matches with no cards"
        what={`The latest of ${none.length} matches with a centre referee and no card shown. A match counts only if events were entered or it ended 0-0.`}
        how="Same columns as the table beside it, newest first."
      >
        {none.length ? (
          table(none.slice(0, 15))
        ) : (
          <p className="text-sm">No match qualifies yet.</p>
        )}
      </ChartCard>
    </div>
  )
}
