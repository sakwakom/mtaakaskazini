/**
 * CompetitionView.tsx
 * One competition: header (name, country) and tabs for Standings, Top scorers, Clean sheets (teams),
 * Goalkeeper clean sheets, Fixtures and Results. Standings split by group when matches have groups.
 * The scorers and clean sheet tabs show for football only. All tables are worked out from the
 * matches, goal events and lineups passed in (see lib/standings.ts). Under each result the goal
 * scorers are listed by the side that got the goal, with minutes; a penalty shows "(pen)" and an
 * own goal shows "(OG)" under the side that benefited (the scorer's opponents). Own goals never
 * count towards the Top scorers tab. A fixture that has not kicked off also shows any open early
 * bird or flash sale offer, its fixture note and a Buy ticket button that leads to an external
 * site; all of it disappears when the kickoff time is reached.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import {
  cleanSheets,
  goalkeeperCleanSheets,
  standings,
  topScorers,
  type CountRow,
} from '@/lib/standings'
import { Bracket } from '@/components/Bracket'
import { TeamStatsTab } from '@/components/TeamStatsTab'
import { ScorelineCharts } from '@/components/ScorelineCharts'
import { StandingsTabs } from '@/components/StandingsTabs'
import { byGroup } from '@/lib/gkStats'
import { teamResults } from '@/lib/teamResults'
import { buildTables, parsePositions } from '@/lib/standingsViews'
import { BuyTicketButton } from '@/components/BuyTicketButton'
import { buildBracket } from '@/lib/bracket'
import { buyTicket, fixtureNoteOf, openOffers } from '@/lib/ticketInfo'

const TABS = [
  ['standings', 'Standings'],
  ['scorers', 'Top scorers'],
  ['cleansheets', 'Clean sheets'],
  ['gkcleansheets', 'Goalkeeper clean sheets'],
  ['fixtures', 'Fixtures'],
  ['results', 'Results'],
  ['teamstats', 'Team stats'],
  ['scorelines', 'Scorelines'],
  ['bracket', 'Bracket'],
] as const
export type Tab = (typeof TABS)[number][0]
export const isTab = (v: unknown): v is Tab => TABS.some(([k]) => k === v)
const FOOTBALL_ONLY: Tab[] = ['scorers', 'cleansheets', 'gkcleansheets']

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Africa/Nairobi',
  })
const th = 'py-2 pr-3 text-right'

/** Goals of a match grouped by the side that got them. An own goal counts for the other side. */
function scorersBySide(m: any): { home: string[]; away: string[] } {
  const out: Record<'home' | 'away', { text: string; minute: number }[]> = { home: [], away: [] }
  for (const e of m.events ?? []) {
    const own = e.type === 'own-goal'
    if (e.type !== 'goal' && e.type !== 'penalty' && !own) continue
    if (e.team !== 'home' && e.team !== 'away') continue
    const side: 'home' | 'away' = own ? (e.team === 'home' ? 'away' : 'home') : e.team
    const name = String(e.player ?? '').trim() || 'Unknown'
    const minute = typeof e.minute === 'number' ? e.minute : 999
    out[side].push({
      text: `⚽ ${name}${typeof e.minute === 'number' ? ` ${e.minute}'` : ''}${own ? ' (OG)' : e.type === 'penalty' ? ' (pen)' : ''}`,
      minute,
    })
  }
  const list = (s: 'home' | 'away') => out[s].sort((a, b) => a.minute - b.minute).map((x) => x.text)
  return { home: list('home'), away: list('away') }
}

/** Cards of a match by side, with minutes: (Y) yellow, (2Y) second yellow, (R) red. */
const CARD_TAG: Record<string, string> = { yellow: '🟨', 'second-yellow': '🟨🟥', red: '🟥' }
function cardsBySide(m: any): { home: string[]; away: string[] } {
  const out: Record<'home' | 'away', { text: string; minute: number }[]> = { home: [], away: [] }
  for (const e of m.events ?? []) {
    if (!CARD_TAG[e.type] || (e.team !== 'home' && e.team !== 'away')) continue
    const name = String(e.player ?? '').trim() || 'Unknown'
    out[e.team as 'home' | 'away'].push({
      text: `${name}${typeof e.minute === 'number' ? ` ${e.minute}'` : ''} ${CARD_TAG[e.type]}`,
      minute: typeof e.minute === 'number' ? e.minute : 999,
    })
  }
  const list = (s: 'home' | 'away') => out[s].sort((a, b) => a.minute - b.minute).map((x) => x.text)
  return { home: list('home'), away: list('away') }
}
function Counts({
  rows,
  label,
  showTeam,
  empty,
}: {
  rows: CountRow[]
  label: string
  showTeam: boolean
  empty: string
}) {
  if (!rows.length) return <p className="kicker text-neutral-500">{empty}</p>
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-ink text-left">
          <th className="py-2 pr-3">#</th>
          <th className="py-2 pr-3">{showTeam ? 'Player' : 'Team'}</th>
          <th className={th}>{label}</th>
        </tr>
      </thead>
      <tbody>
        {rows.slice(0, 50).map((r, i) => (
          <tr key={`${r.name}${r.team}${i}`} className="border-b border-rule">
            <td className="py-2 pr-3">{i + 1}</td>
            <td className="py-2 pr-3 font-bold">
              {r.name}
              {showTeam && r.team && (
                <span className="kicker block font-normal text-neutral-500">{r.team}</span>
              )}
            </td>
            <td className="py-2 pr-3 text-right text-lg font-bold">{r.count}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Games({ list }: { list: any[] }) {
  if (!list.length) return <p className="kicker text-neutral-500">None.</p>
  const now = Date.now()
  return (
    <ul>
      {list.map((m) => {
        const sc = scorersBySide(m)
        // ticket information: all of it is empty once the kickoff time is reached
        const note = fixtureNoteOf(m, now)
        const offers = openOffers(m, now)
        const buy = buyTicket(m, now)
        return (
          <li key={m.id} className="border-b border-rule py-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="kicker w-36 shrink-0 text-neutral-500">{when(m.kickoff)}</span>
              <span className="kicker text-neutral-500">{m.round ?? ''}</span>
            </div>
            <div className="mt-1 flex items-center justify-center gap-3 font-bold">
              <span className="min-w-0 flex-1 truncate text-right">{m.home}</span>
              <strong className="w-8 text-center">{m.homeScore ?? ''}</strong>
              <span aria-hidden="true">–</span>
              <strong className="w-8 text-center">{m.awayScore ?? ''}</strong>
              <span className="min-w-0 flex-1 truncate text-left">{m.away}</span>
            </div>
            {(sc.home.length > 0 || sc.away.length > 0) && (
              <div className="mt-1 flex justify-center gap-3 text-xs text-neutral-500">
                <ul className="min-w-0 flex-1 text-right">
                  {sc.home.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
                <span className="w-24 shrink-0" aria-hidden="true" />
                <ul className="min-w-0 flex-1 text-left">
                  {sc.away.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            )}
            {(() => {
              const cd = cardsBySide(m)
              return cd.home.length > 0 || cd.away.length > 0 ? (
                <div className="mt-1 flex justify-center gap-3 text-xs text-neutral-500">
                  <ul className="min-w-0 flex-1 text-right">{cd.home.map((x, i) => <li key={i}>{x}</li>)}</ul>
                  <span className="w-24 shrink-0" aria-hidden="true" />
                  <ul className="min-w-0 flex-1 text-left">{cd.away.map((x, i) => <li key={i}>{x}</li>)}</ul>
                </div>
              ) : null
            })()}
            {(offers.length > 0 || note || buy) && (
              <div className="mt-2 text-center">
                {offers.map((o) => (
                  <p key={o} className="kicker text-accent">
                    {o}
                  </p>
                ))}
                {note && <p className="mt-1 text-xs text-neutral-500">{note}</p>}
                {buy && (
                  <div className="mt-2">
                    <BuyTicketButton
                      matchId={m.id}
                      ticket={buy}
                      source="competition"
                      name={`${m.home} v ${m.away}`}
                    />
                  </div>
                )}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export function CompetitionView({
  data,
  tab,
}: {
  data: { comp: any; matches: any[]; events: any[]; lineups: any[]; logos?: Record<string, string> }
  tab: Tab
}) {
  const { comp, matches, events, lineups } = data
  const football =
    (typeof comp.sport === 'object' && comp.sport ? comp.sport.slug : '') === 'football'
  const hasBracket = buildBracket(matches).hasKnockout
  const tabs = TABS.filter(
    ([k]) => (football || !FOOTBALL_ONLY.includes(k)) && (k !== 'bracket' || hasBracket),
  )
  const current = tabs.some(([k]) => k === tab) ? tab : 'standings'
  const href = (k: string) => `/livescores?c=${comp.id}&tab=${k}`

  const finished = matches.filter((m) => m.status === 'finished')
  const withLineup = new Set(
    lineups.map((l) => (typeof l.match === 'object' ? l.match.id : l.match)),
  )
  const missingLineups = finished.filter((m) => !withLineup.has(m.id)).length

  return (
    <div>
      <div className="mb-4 border-b border-ink pb-3">
        <div className="flex items-center gap-3">{comp.logo && typeof comp.logo === 'object' && comp.logo.url ? <img src={comp.logo.url} alt="" className="h-10 w-10 object-contain md:h-12 md:w-12" /> : null}<h1 className="headline text-4xl md:text-5xl">{comp.name}</h1></div>
        {comp.country && <p className="kicker text-neutral-500">{comp.country}</p>}
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto">
        {tabs.map(([k, l]) => (
          <Link
            key={k}
            href={href(k)}
            aria-current={current === k ? 'page' : undefined}
            className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${current === k ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}
          >
            {l}
          </Link>
        ))}
      </div>

      {current === 'standings' && (<StandingsTabs views={buildTables(matches, comp.pointsWin ?? 3, comp.pointsDraw ?? 1)} logos={data.logos ?? {}} scorers={byGroup(matches, lineups).scorers} keepers={byGroup(matches, lineups).keepers} results={teamResults(matches)} relegated={String(comp.relegatedPositions ?? '')} promoted={String(comp.promotedPositions ?? '')} />)}

      {current === 'scorers' && (
        <Counts rows={topScorers(events)} label="Goals" showTeam empty="No goals recorded yet." />
      )}
      {current === 'cleansheets' && (
        <Counts
          rows={cleanSheets(matches)}
          label="Clean sheets"
          showTeam={false}
          empty="No clean sheets yet."
        />
      )}
      {current === 'gkcleansheets' && (
        <>
          <Counts
            rows={goalkeeperCleanSheets(matches, lineups)}
            label="Clean sheets"
            showTeam
            empty="No goalkeeper clean sheets yet."
          />
          {missingLineups > 0 && (
            <p className="kicker mt-4 text-neutral-500">
              {missingLineups} finished match{missingLineups === 1 ? '' : 'es'} have no lineup, so
              not counted.
            </p>
          )}
        </>
      )}
      {current === 'fixtures' && (
        <Games list={matches.filter((m) => ['scheduled', 'live', 'halftime'].includes(m.status))} />
      )}
      {current === 'results' && (
        <Games list={matches.filter((m) => m.status === 'finished').reverse()} />
      )}
      {current === 'teamstats' && <TeamStatsTab matches={matches} />}
      {current === 'scorelines' && <ScorelineCharts matches={matches} />}
      {current === 'bracket' && <Bracket matches={matches} />}
    </div>
  )
}




