/**
 * CompetitionView.tsx
 * Pacer Dark Theme.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { cleanSheets, goalkeeperCleanSheets, topScorers, type CountRow } from '@/lib/standings'
import { Bracket } from '@/components/Bracket'
import { TeamStatsTab } from '@/components/TeamStatsTab'
import { ScorelineCharts } from '@/components/ScorelineCharts'
import { StandingsTabs } from '@/components/StandingsTabs'
import { BuyTicketButton } from '@/components/BuyTicketButton'
import { buildBracket } from '@/lib/bracket'
import { standingsExtras } from '@/lib/standingsExtras'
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
const th =
  'py-3 px-3 text-right font-mono text-[10px] uppercase tracking-widest text-white/40 border-b border-dotted border-white/15'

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
      text: `âš½ ${name}${typeof e.minute === 'number' ? ` ${e.minute}'` : ''}${own ? ' (OG)' : e.type === 'penalty' ? ' (pen)' : ''}`,
      minute,
    })
  }
  const list = (s: 'home' | 'away') => out[s].sort((a, b) => a.minute - b.minute).map((x) => x.text)
  return { home: list('home'), away: list('away') }
}

const CARD_TAG: Record<string, string> = { yellow: 'ðŸŸ¨', 'second-yellow': 'ðŸŸ¨ðŸŸ¥', red: 'ðŸŸ¥' }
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
  if (!rows.length) return <p className="font-mono text-[12px] text-white/40 uppercase">{empty}</p>
  return (
    <div className="overflow-x-auto border border-dotted border-white/15">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="bg-white/5">
            <th className={th + ' text-left'}>#</th>
            <th className={th + ' text-left'}>{showTeam ? 'Player' : 'Team'}</th>
            <th className={th}>{label}</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 50).map((r, i) => (
            <tr
              key={`${r.name}${r.team}${i}`}
              className="border-b border-dotted border-white/10 last:border-0 hover:bg-white/5"
            >
              <td className="py-3 px-3 font-mono text-white/40">{i + 1}</td>
              <td className="py-3 px-3 font-semibold text-white">
                {r.name}
                {showTeam && r.team && (
                  <span className="block font-mono text-[10px] uppercase tracking-widest text-white/40 mt-1">
                    {r.team}
                  </span>
                )}
              </td>
              <td className="py-3 px-3 text-right font-mono text-[14px] font-bold text-[#83c68e]">
                {r.count}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function GameLogo({ src }: { src?: string }) {
  return src ? (
    <img src={src} alt="" className="h-6 w-6 shrink-0 object-contain" />
  ) : (
    <span aria-hidden="true" className="h-6 w-6 shrink-0" />
  )
}

function Games({ list, logos = {} }: { list: any[]; logos?: Record<string, string>; teamLinks?: Record<string, string> }) {
  if (!list.length) return <p className="font-mono text-[12px] text-white/40 uppercase">None.</p>
  // eslint-disable-next-line react-hooks/purity -- server component, request time is intended
  const now = Date.now()
  return (
    <div className="border border-dotted border-white/15 bg-white/5">
      <ul>
        {list.map((m) => {
          const sc = scorersBySide(m)
          const note = fixtureNoteOf(m, now)
          const offers = openOffers(m, now)
          const buy = buyTicket(m, now)
          return (
            <li
              key={m.id}
              className="ki-card border-b border-dotted border-white/10 last:border-0 p-4 text-[13px] transition-colors hover:bg-accent/10 motion-reduce:transition-none"
            >
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="font-mono text-[11px] text-white/40">{when(m.kickoff)}</span>
                <span className="font-mono text-[11px] text-white/40 uppercase">
                  {m.round ?? ''}
                </span>
              </div>
              <Link
                href={`/match/${m.id}`}
                className="ki-card-main flex items-center justify-center gap-2 sm:gap-4 font-semibold text-white"
              >
                <span className="flex min-w-0 flex-1 items-center justify-end gap-1.5 sm:gap-2">
                  <span className="truncate">{m.home}</span>
                  <GameLogo src={logos[String(m.home).trim().toLowerCase()]} />
                </span>
                <strong className="w-6 sm:w-8 shrink-0 text-center font-mono text-[14px] sm:text-[15px]">
                  {m.homeScore ?? ''}
                </strong>
                <span aria-hidden="true" className="text-white/20 shrink-0">
                  –
                </span>
                <strong className="w-6 sm:w-8 shrink-0 text-center font-mono text-[14px] sm:text-[15px]">
                  {m.awayScore ?? ''}
                </strong>
                <span className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                  <GameLogo src={logos[String(m.away).trim().toLowerCase()]} />
                  <span className="truncate">{m.away}</span>
                </span>
              </Link>
              {(sc.home.length > 0 || sc.away.length > 0) && (
                <div className="mt-2 flex justify-center gap-2 sm:gap-3 font-mono text-[11px] text-white/50">
                  <ul className="min-w-0 flex-1 text-right">
                    {sc.home.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                  <span className="w-10 sm:w-24 shrink-0" aria-hidden="true" />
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
                  <div className="mt-1 flex justify-center gap-2 sm:gap-3 font-mono text-[11px] text-white/50">
                    <ul className="min-w-0 flex-1 text-right">
                      {cd.home.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                    <span className="w-10 sm:w-24 shrink-0" aria-hidden="true" />
                    <ul className="min-w-0 flex-1 text-left">
                      {cd.away.map((x, i) => (
                        <li key={i}>{x}</li>
                      ))}
                    </ul>
                  </div>
                ) : null
              })()}
              {(offers.length > 0 || note || buy) && (
                <div className="mt-3 text-center">
                  {offers.map((o) => (
                    <p
                      key={o}
                      className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e]"
                    >
                      {o}
                    </p>
                  ))}
                  {note && <p className="mt-1 font-mono text-[11px] text-white/40">{note}</p>}
                  {buy && (
                    <div className="mt-2 flex justify-center">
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
    </div>
  )
}

export function CompetitionView({
  data,
  tab,
}: {
  data: {
    comp: any
    matches: any[]
    events: any[]
    lineups: any[]
    logos?: Record<string, string>; teamLinks?: Record<string, string>
    precomputed?: any
  }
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

  const tables = data.precomputed?.tables || []
  const extras = standingsExtras(comp, matches, tables)
  const scorers = data.precomputed?.scorers || topScorers(events)
  const keepers = data.precomputed?.keepers || goalkeeperCleanSheets(matches, lineups)
  const results = data.precomputed?.results || {}

  return (
    <div>
      <div className="mb-6 border-b border-dotted border-white/15 pb-4">
        <div className="flex items-center gap-4">
          {comp.logo && typeof comp.logo === 'object' && comp.logo.url ? (
            <img
              src={comp.logo.url}
              alt=""
              className="h-12 w-12 object-contain md:h-14 md:w-14 opacity-90"
            />
          ) : null}
          <div>
            <h1 className="font-display text-[38px] uppercase text-white leading-none">
              {comp.name}
            </h1>
            {comp.country && (
              <p className="font-mono text-[11px] uppercase tracking-widest text-white/40 mt-2">
                {comp.country}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="mb-6 flex gap-6 overflow-x-auto border-b border-dotted border-white/15 pb-px">
        {tabs.map(([k, l]) => (
          <Link
            key={k}
            href={href(k)}
            aria-current={current === k ? 'page' : undefined}
            className={`font-mono text-[13px] uppercase tracking-widest whitespace-nowrap pb-3 pt-2 relative transition-colors ${
              current === k ? 'text-[#83c68e]' : 'text-white/40 hover:text-white'
            }`}
          >
            {l}
            {current === k && (
              <span className="absolute bottom-[-1px] left-0 right-0 h-[1px] bg-[#83c68e]" />
            )}
          </Link>
        ))}
      </div>

      {current === 'standings' && (
        <StandingsTabs
          views={extras.views}
          statuses={extras.statuses}
          logos={data.logos ?? {}}
          links={data.teamLinks ?? {}}
          scorers={scorers}
          keepers={keepers}
          assists={data.precomputed?.assists ?? []}
          showTabs={comp.showTabs ?? {}}
          goalkeepers={/football|hockey/i.test(
            typeof comp.sport === 'object' && comp.sport ? String(comp.sport.slug ?? '') : '',
          )}
          rugby={/rugby/i.test(
            typeof comp.sport === 'object' && comp.sport ? String(comp.sport.slug ?? '') : '',
          )}
          results={results}
          matches={matches}
          relegated={String(comp.relegatedPositions ?? '')}
          promoted={String(comp.promotedPositions ?? '')}
        />
      )}

      {current === 'scorers' && (
        <Counts rows={scorers} label="Goals" showTeam empty="No goals recorded yet." />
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
            rows={keepers}
            label="Clean sheets"
            showTeam
            empty="No goalkeeper clean sheets yet."
          />
          {missingLineups > 0 && (
            <p className="font-mono text-[11px] uppercase tracking-widest mt-4 text-white/30">
              {missingLineups} finished match{missingLineups === 1 ? '' : 'es'} have no lineup, so
              not counted.
            </p>
          )}
        </>
      )}
      {current === 'fixtures' && (
        <Games
          logos={data.logos ?? {}}
          list={matches.filter((m) => ['scheduled', 'live', 'halftime'].includes(m.status))}
        />
      )}
      {current === 'results' && (
        <Games
          logos={data.logos ?? {}}
          list={matches.filter((m) => m.status === 'finished').reverse()}
        />
      )}
      {current === 'teamstats' && <TeamStatsTab matches={matches} />}
      {current === 'scorelines' && <ScorelineCharts matches={matches} logos={data.logos ?? {}} />}
      {current === 'bracket' && <Bracket matches={matches} />}
    </div>
  )
}

