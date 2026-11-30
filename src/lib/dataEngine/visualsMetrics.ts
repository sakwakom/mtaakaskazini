export interface VisualPlayerAggregate {
  key: string
  name: string
  sportKind: 'football' | 'rugby'
  matches: number
  minutes: number
  ratingAvg: number
  goals: number
  assists: number
  shotsTotal: number
  shotsOnTarget: number
  passesComplete: number
  passesTotal: number
  progPassesComplete: number
  chancesCreated: number
  dribblesWon: number
  tacklesWon: number
  tacklesTotal: number
  interceptions: number
  clearances: number
  recoveries: number
  tries: number
  carries: number
  lineBreaks: number
  tackleBreaks: number
  offloads: number
  rugbyPoints: number
  kicksFromHand: number
}

export interface MetricDef {
  id: keyof VisualPlayerAggregate
  label: string
  short: string
  group: 'Attack' | 'Progression' | 'Defense'
  per90?: boolean
}

export const FOOTBALL_METRICS: MetricDef[] = [
  { id: 'goals', label: 'Goals', short: 'Goals', group: 'Attack', per90: true },
  { id: 'assists', label: 'Assists', short: 'Assists', group: 'Attack', per90: true },
  { id: 'shotsTotal', label: 'Shots Total', short: 'Shots', group: 'Attack', per90: true },
  { id: 'shotsOnTarget', label: 'Shots on Target', short: 'SoT', group: 'Attack', per90: true },
  { id: 'chancesCreated', label: 'Chances Created', short: 'Chances', group: 'Attack', per90: true },
  { id: 'passesComplete', label: 'Passes Complete', short: 'Passes', group: 'Progression', per90: true },
  { id: 'progPassesComplete', label: 'Progressive Passes', short: 'Prog Pass', group: 'Progression', per90: true },
  { id: 'dribblesWon', label: 'Dribbles Won', short: 'Dribbles', group: 'Progression', per90: true },
  { id: 'tacklesWon', label: 'Tackles Won', short: 'Tackles', group: 'Defense', per90: true },
  { id: 'interceptions', label: 'Interceptions', short: 'Intercept', group: 'Defense', per90: true },
  { id: 'clearances', label: 'Clearances', short: 'Clear', group: 'Defense', per90: true },
  { id: 'recoveries', label: 'Ball Recoveries', short: 'Recover', group: 'Defense', per90: true },
]

export const RUGBY_METRICS: MetricDef[] = [
  { id: 'tries', label: 'Tries', short: 'Tries', group: 'Attack', per90: true },
  { id: 'rugbyPoints', label: 'Points', short: 'Points', group: 'Attack', per90: true },
  { id: 'lineBreaks', label: 'Line Breaks', short: 'Line Brk', group: 'Attack', per90: true },
  { id: 'tackleBreaks', label: 'Tackle Breaks', short: 'Tck Brk', group: 'Attack', per90: true },
  { id: 'carries', label: 'Ball Carries', short: 'Carries', group: 'Progression', per90: true },
  { id: 'offloads', label: 'Offloads', short: 'Offloads', group: 'Progression', per90: true },
  { id: 'passesComplete', label: 'Passes Complete', short: 'Passes', group: 'Progression', per90: true },
  { id: 'kicksFromHand', label: 'Kicks from Hand', short: 'Kicks', group: 'Progression', per90: true },
  { id: 'tacklesWon', label: 'Tackles Won', short: 'Tackles', group: 'Defense', per90: true },
  { id: 'recoveries', label: 'Turnovers / Rec.', short: 'Turnovers', group: 'Defense', per90: true },
]

export function resolveVisualAxesForSport(
  sport: 'football' | 'rugby',
  curX: keyof VisualPlayerAggregate,
  curY: keyof VisualPlayerAggregate,
): {
  metrics: MetricDef[]
  xMetric: keyof VisualPlayerAggregate
  yMetric: keyof VisualPlayerAggregate
} {
  const metrics = sport === 'football' ? FOOTBALL_METRICS : RUGBY_METRICS
  const xMetric = metrics.some((m) => m.id === curX) ? curX : metrics[0]?.id || 'passesComplete'
  const yMetric = metrics.some((m) => m.id === curY)
    ? curY
    : metrics[1]?.id || metrics[0]?.id || 'passesComplete'
  return { metrics, xMetric, yMetric }
}