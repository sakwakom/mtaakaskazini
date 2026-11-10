/**
 * analystMenu.ts
 * The Analyst menu: the stat pages grouped under The Analyst (Teams, Stadiums, Referees, Coaches),
 * each group with its own sub tabs. analystGroup() says which group a path belongs to, and
 * childActive() which sub tab is current (a link with ?view= matches on that view). No imports,
 * so the client menu and server pages can both use it.
 */
export type AnalystLink = { label: string; href: string; deep?: boolean }
export type AnalystGroup = {
  key: string
  label: string
  href: string
  match: string[]
  children: AnalystLink[]
}

export const ANALYST_BASE = '/sports/the-analyst'

export const ANALYST: AnalystGroup[] = [
  {
    key: 'teams',
    label: 'Teams',
    href: '/sports/teams',
    match: [
      '/sports/teams',
      '/sports/players',
      '/sports/national-teams',
      '/sports/jerseys',
      '/gate-tracker',
      '/gate-analysis',
    ],
    children: [
      { label: 'Teams by county', href: '/sports/teams' },
      { label: 'Team performance', href: '/sports/teams/performance' },
      { label: 'National teams', href: '/sports/national-teams' },
      { label: 'Players', href: '/sports/players' },
      { label: 'Line-up trends', href: '/sports/players/lineups' },
      { label: 'Minutes and subs', href: '/sports/players/minutes' },
      { label: 'Club gate collection tracker', href: '/gate-tracker' },
      { label: 'Jerseys', href: '/sports/jerseys' },
      { label: 'Sponsors', href: '/sports/teams/sponsors' },
    ],
  },
  {
    key: 'stadiums',
    label: 'Stadiums',
    href: '/sports/stadiums',
    match: [
      '/sports/stadiums',
      '/sports/pata-grao',
      '/sports/ticket-offers',
      '/sports/ticket-platforms',
      '/sports/venue-spend',
    ],
    children: [
      { label: 'Overview', href: '/sports/stadiums' },
      { label: 'Pata Grao', href: '/sports/pata-grao' },
      { label: 'Usage patterns', href: '/sports/stadiums/analysis?view=usage' },
      { label: 'Fill and capacity', href: '/sports/stadiums/analysis?view=fill' },
      { label: 'Ownership mix', href: '/sports/stadiums/analysis?view=ownership' },
      { label: 'Schools and constituencies', href: '/sports/stadiums/insights' },
      { label: 'Ticket offers', href: '/sports/ticket-offers' },
      { label: 'Ticket platforms', href: '/sports/ticket-platforms', deep: true },
      { label: 'Venue spend', href: '/sports/venue-spend' },
    ],
  },
  {
    key: 'referees',
    label: 'Referees',
    href: '/sports/referees',
    match: ['/sports/referees'],
    children: [
      { label: 'Overview', href: '/sports/referees' },
      { label: 'Analysis', href: '/sports/referees/analysis' },
    ],
  },
  {
    key: 'coaches',
    label: 'Coaches',
    href: '/sports/coaches',
    match: ['/sports/coaches', '/sports/coach-licences'],
    children: [
      { label: 'Coaches', href: '/sports/coaches' },
      { label: 'Coach licences', href: '/sports/coach-licences' },
      { label: 'Tenure and retention', href: '/sports/coaches/analysis' },
      { label: 'Records by tenure', href: '/sports/coaches/records' },
    ],
  },
]

export const inAnalyst = (path: string) =>
  path === ANALYST_BASE || path.startsWith(`${ANALYST_BASE}/`)

export function analystGroup(path: string): AnalystGroup | null {
  return ANALYST.find((g) => g.match.some((m) => path === m || path.startsWith(`${m}/`))) ?? null
}

export function childActive(c: AnalystLink, path: string, view: string | null): boolean {
  const [p, q] = c.href.split('?')
  if (c.deep) return path === p || path.startsWith(`${p}/`)
  if (path !== p) return false
  if (!q) return true
  return new URLSearchParams(q).get('view') === (view ?? (p === '/sports/injuries' ? 'current' : 'usage'))
}

ANALYST.push({
  key: 'injuries',
  label: 'Injuries',
  href: '/sports/injuries',
  match: ['/sports/injuries'],
  children: [
    { label: 'Currently out', href: '/sports/injuries?view=current' },
    { label: 'Duration out', href: '/sports/injuries?view=duration' },
    { label: 'Injury types', href: '/sports/injuries?view=types' },
  ],
})
