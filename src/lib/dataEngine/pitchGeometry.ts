import type { EngineSportKind, EventDef } from './dictionary'

export const PITCH_WIDTH = 100
export const PITCH_HEIGHT = 64
export const PITCH_VIEWBOX = '0 0 100 64'
export const DEFAULT_XG = 0.08

export const TIMING = {
  DOUBLE_TAP_MS: 280,
  HOLD_MS: 350,
  REGISTER_FLASH_MS: 750,
  COPY_FLASH_MS: 2000,
  POLL_MS: 5000,
  FLUSH_MS: 10000,
  NOTE_DEBOUNCE_MS: 450,
} as const

export const FOOTBALL_FREQ_ORDER = [
  'pass', 'progressive-pass', 'ball-recovery', 'tackle', 'interception', 'dribble', 'ball-lost',
  'second-ball', 'cross-left', 'cross-right', 'clearance', 'aerial-duel',
  'shot-in-box', 'shot-out-box', 'key-pass', 'through-pass', 'foul', 'throw-in', 'corner',
  'block', 'box-touch', 'box-carry', 'gk-save', 'gk-goal-kick', 'gk-throw-out', 'gk-kick-out',
  'gk-claim', 'gk-run-out', 'set-piece-chance', 'freekick', 'goal', 'assist', 'offside',
  'yellow-card', 'second-yellow', 'red-card', 'sub', 'own-goal', 'penalty', 'injury',
]

export const RUGBY_FREQ_ORDER = [
  'rugby-pass', 'ball-carry', 'ruck', 'tackle', 'base-pass', 'kick-from-hand', 'kick-reception',
  'lineout', 'scrum', 'turnover-won', 'turnover-conceded', 'knock-on', 'lost-in-tackle',
  'tackle-break', 'line-break', 'offload', 'entry-22', 'penalty-conceded', 'penalty-gain',
  'maul', 'restart', 'restart-reception', 'restart-retrieval', 'advantage-gained', 'assist-tackle',
  'lineout-throw', 'lineout-jumper', 'no8-pickup', 'try', 'conversion', 'penalty-goal', 'drop-goal',
  'held-up', 'charge-down', 'step-out', 'rugby-assist', 'free-kick-conceded', 'yellow-card', 'red-card', 'sub',
]

export function maxMatchMinutes(sportKind: EngineSportKind): number {
  return sportKind === 'rugby' ? 80 : 90
}

export function scalePitchY(yPercent: number): number {
  const clamped = Math.max(0, Math.min(100, Number(yPercent) || 0))
  return (clamped / 100) * PITCH_HEIGHT
}

export function effectiveStartMs(ev: { videoStartMs?: number | null; minute?: number | null }): number {
  if (typeof ev.videoStartMs === 'number' && Number.isFinite(ev.videoStartMs)) {
    return Math.max(0, ev.videoStartMs)
  }
  const mins = typeof ev.minute === 'number' && Number.isFinite(ev.minute) ? ev.minute : 0
  return Math.max(0, mins * 60_000)
}

export function sortEventsByFrequency(events: EventDef[], sportKind: EngineSportKind): EventDef[] {
  const order = sportKind === 'rugby' ? RUGBY_FREQ_ORDER : FOOTBALL_FREQ_ORDER
  const rank = new Map(order.map((k, idx) => [k, idx]))
  return events
    .filter((d) => d.category !== 'meta' && !d.deprecated)
    .slice()
    .sort((a, b) => (rank.get(a.eventType) ?? 999) - (rank.get(b.eventType) ?? 999))
}

export function shortPlayerName(fullName?: string | null): string {
  const parts = String(fullName ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'Player'
  if (parts.length === 1) return parts[0].slice(0, 11)
  return parts[parts.length - 1].slice(0, 11)
}

export interface PitchPlayerToken {
  slotId: string
  shirtNumber?: number | string | null
  name: string
  teamSide: 'home' | 'away'
  x: number
  y: number
  isBench?: boolean
}

export interface FormationTokensOptions {
  homeCoords?: [number, number][]
  awayCoords?: [number, number][]
  includeBenchOverflow?: boolean
  flipSides?: boolean
}

export function starterCapacityForSport(sportKind: EngineSportKind): number {
  return sportKind === 'rugby' ? 15 : 11
}

export function countFormationOverflow(
  sportKind: EngineSportKind,
  homeCount: number,
  awayCount: number,
): { homeOverflow: number; awayOverflow: number } {
  const cap = starterCapacityForSport(sportKind)
  return {
    homeOverflow: Math.max(0, homeCount - cap),
    awayOverflow: Math.max(0, awayCount - cap),
  }
}

export function buildFormationTokens(
  sportKind: EngineSportKind,
  homeRoster: { slotId: string; name: string; shirtNumber?: number | string | null }[],
  awayRoster: { slotId: string; name: string; shirtNumber?: number | string | null }[],
  opts?: FormationTokensOptions,
): PitchPlayerToken[] {
  const fbHome: [number, number][] = [
    [7, 50], [18, 16], [17, 38], [17, 62], [18, 84],
    [30, 24], [31, 50], [30, 76], [42, 20], [45, 50], [42, 80],
  ]
  const fbAway: [number, number][] = [
    [93, 50], [82, 84], [83, 62], [83, 38], [82, 16],
    [70, 76], [69, 50], [70, 24], [58, 80], [55, 50], [58, 20],
  ]
  const rbHome: [number, number][] = [
    [16, 24], [16, 50], [16, 76], [24, 36], [24, 64], [31, 20], [31, 50], [31, 80],
    [38, 40], [38, 60], [46, 14], [46, 38], [46, 62], [46, 86], [8, 50],
  ]
  const rbAway: [number, number][] = rbHome.map(([x, y]) => [100 - x, 100 - y])

  const hCoords = opts?.homeCoords ?? (sportKind === 'rugby' ? rbHome : fbHome)
  const aCoords = opts?.awayCoords ?? (sportKind === 'rugby' ? rbAway : fbAway)

  const tokens: PitchPlayerToken[] = []
  homeRoster.slice(0, hCoords.length).forEach((p, i) => {
    tokens.push({
      slotId: p.slotId,
      name: p.name,
      shirtNumber: p.shirtNumber ?? i + 1,
      teamSide: 'home',
      x: hCoords[i][0],
      y: hCoords[i][1],
    })
  })
  awayRoster.slice(0, aCoords.length).forEach((p, i) => {
    tokens.push({
      slotId: p.slotId,
      name: p.name,
      shirtNumber: p.shirtNumber ?? i + 1,
      teamSide: 'away',
      x: aCoords[i][0],
      y: aCoords[i][1],
    })
  })

  if (opts?.includeBenchOverflow) {
    homeRoster.slice(hCoords.length).forEach((p, idx) => {
      tokens.push({
        slotId: p.slotId,
        name: p.name,
        shirtNumber: p.shirtNumber ?? hCoords.length + idx + 1,
        teamSide: 'home',
        x: Math.min(46, 6 + idx * 5),
        y: 95,
        isBench: true,
      })
    })
    awayRoster.slice(aCoords.length).forEach((p, idx) => {
      tokens.push({
        slotId: p.slotId,
        name: p.name,
        shirtNumber: p.shirtNumber ?? aCoords.length + idx + 1,
        teamSide: 'away',
        x: Math.max(54, 94 - idx * 5),
        y: 95,
        isBench: true,
      })
    })
  }

  const flipX = (x: number) => (opts?.flipSides ? 100 - x : x)

  return tokens.map((tok) => ({ ...tok, x: flipX(tok.x) }))
}
