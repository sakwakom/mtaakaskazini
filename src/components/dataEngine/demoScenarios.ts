import type { EngineSportKind } from '@/lib/dataEngine/dictionary'

export type DemoViewMode = 'pitch' | 'lineup'

export type DemoPadTab =
  | 'top'
  | 'pass'
  | 'attack'
  | 'defense'
  | 'setpiece'
  | 'play'
  | 'score'
  | 'all'

export type DemoScenarioId =
  | 'attacking'
  | 'defensive'
  | 'setpiece'
  | 'football-counter'
  | 'football-discipline'
  | 'rugby-attack'
  | 'rugby-defense'
  | 'rugby-lineout'
  | 'rugby-scrum'
  | 'rugby-kicking'
  | 'rugby-goal-line'

export interface DemoRosterPlayer {
  slotId: string
  shirtNumber: number
  name: string
  position: string
  isBench?: boolean
}

export interface DemoTrailNode {
  x: number
  y: number
  kind: 'pass' | 'shot' | 'defense' | 'outlet' | 'setpiece'
  label?: string
  connectFromPrev?: boolean
}

export interface DemoLedgerItem {
  id: string
  minute: number
  teamSide: 'home' | 'away'
  playerName: string
  eventType: string
  label: string
  outcome?: string
  coord?: { x: number; y: number }
  autoChained?: boolean
  promotedFrom?: string
  badgeText?: string
  chainGroup?: string
  scoreDelta?: number
}

export type DemoSubAction =
  | {
      kind: 'arm'
      atMs: number
      side: 'home' | 'away'
      shirtNumber: number
      targetSelector?: string
      toast?: string
    }
  | {
      kind: 'xy'
      atMs: number
      x: number
      y: number
      trailKind?: DemoTrailNode['kind']
      connectFromPrev?: boolean
      zoneLabel?: string
      toast?: string
    }
  | {
      kind: 'tab'
      atMs: number
      tab: DemoPadTab
    }
  | {
      kind: 'metric'
      atMs: number
      eventType: string
      label: string
      outcome?: string
      subType?: string
      side?: 'home' | 'away'
      playerName?: string
      coord?: { x: number; y: number }
      scoreDelta?: number
      chainGroup?: string
      autoChainedEvent?: {
        side: 'home' | 'away'
        playerName: string
        eventType: string
        label: string
        outcome: string
      }
      showNextPrompt?: boolean
      nextPromptLabels?: [string, string]
      showGoalPrompt?: boolean
      showTryPrompt?: boolean
      prerequisiteOpponentEvent?: {
        side: 'home' | 'away'
        playerName: string
        eventType: string
        label: string
        outcome: string
      }
      toast?: string
    }
  | {
      kind: 'resolve-goal'
      atMs: number
      scorerSide: 'home' | 'away'
      scorerName: string
      assistName: string
      gkSide: 'home' | 'away'
      gkName: string
      coord: { x: number; y: number }
      toast?: string
    }
  | {
      kind: 'resolve-try'
      atMs: number
      scorerSide: 'home' | 'away'
      scorerName: string
      assistName?: string
      kickerName?: string
      addConversion?: boolean
      subType?: string
      coord: { x: number; y: number }
      toast?: string
    }
  | {
      kind: 'undo'
      atMs: number
      toast?: string
    }

export interface DemoStep {
  id: number
  shortLabel: string
  title: string
  caption: string
  lineupCaption?: string
  startMs: number
  endMs: number
  actions: DemoSubAction[]
}

export interface DemoScenario {
  id: DemoScenarioId
  sport: EngineSportKind
  label: string
  shortLabel: string
  subtitle: string
  durationMs: number
  initialHomeScore: number
  initialAwayScore: number
  initialSide: 'home' | 'away'
  initialShirt: number
  clockMinute: number
  baseLedger: DemoLedgerItem[]
  steps: DemoStep[]
}

export interface DemoSportConfig {
  sport: EngineSportKind
  homeName: string
  awayName: string
  homeShort: string
  awayShort: string
  homeRoster: DemoRosterPlayer[]
  awayRoster: DemoRosterPlayer[]
}

export const DEMO_HOME_NAME = 'Gor Mahia FC'
export const DEMO_AWAY_NAME = 'AFC Leopards'

export const DEMO_HOME_ROSTER: DemoRosterPlayer[] = [
  { slotId: 'home-1', shirtNumber: 1, name: 'Kevin Omondi', position: 'GK' },
  { slotId: 'home-2', shirtNumber: 2, name: 'Rooney Onyango', position: 'RB' },
  { slotId: 'home-4', shirtNumber: 4, name: 'Sylvester Owino', position: 'CB' },
  { slotId: 'home-5', shirtNumber: 5, name: 'Joshua Onyango', position: 'CB' },
  { slotId: 'home-3', shirtNumber: 3, name: 'Geoffrey Ochieng', position: 'LB' },
  { slotId: 'home-6', shirtNumber: 6, name: 'Ernest Wendo', position: 'DM' },
  { slotId: 'home-8', shirtNumber: 8, name: 'Alpha Onyango', position: 'CM' },
  { slotId: 'home-10', shirtNumber: 10, name: 'Austin Odhiambo', position: 'CAM' },
  { slotId: 'home-7', shirtNumber: 7, name: 'Shariff Musa', position: 'RW' },
  { slotId: 'home-9', shirtNumber: 9, name: 'Benson Omala', position: 'ST' },
  { slotId: 'home-11', shirtNumber: 11, name: 'Boniface Muchiri', position: 'LW' },
  { slotId: 'home-14', shirtNumber: 14, name: 'Bryson Wangai', position: 'LW', isBench: true },
  { slotId: 'home-16', shirtNumber: 16, name: 'Lawrence Juma', position: 'CM', isBench: true },
  { slotId: 'home-19', shirtNumber: 19, name: 'Samuel Kapen', position: 'ST', isBench: true },
]

export const DEMO_AWAY_ROSTER: DemoRosterPlayer[] = [
  { slotId: 'away-1', shirtNumber: 1, name: 'Levis Opiyo', position: 'GK' },
  { slotId: 'away-2', shirtNumber: 2, name: 'Lewis Bandi', position: 'RB' },
  { slotId: 'away-4', shirtNumber: 4, name: 'Kayci Odhiambo', position: 'CB' },
  { slotId: 'away-5', shirtNumber: 5, name: 'Randy Bakari', position: 'CB' },
  { slotId: 'away-3', shirtNumber: 3, name: 'Brian Yakhama', position: 'LB' },
  { slotId: 'away-6', shirtNumber: 6, name: 'Musa Oundo', position: 'DM' },
  { slotId: 'away-8', shirtNumber: 8, name: 'Kelly Madada', position: 'CM' },
  { slotId: 'away-10', shirtNumber: 10, name: 'Clifton Miheso', position: 'CAM' },
  { slotId: 'away-7', shirtNumber: 7, name: 'Hassan Beja', position: 'RW' },
  { slotId: 'away-9', shirtNumber: 9, name: 'Victor Omune', position: 'ST' },
  { slotId: 'away-11', shirtNumber: 11, name: 'Maxwell Otieno', position: 'LW' },
  { slotId: 'away-15', shirtNumber: 15, name: 'Boniface Munyendo', position: 'CM', isBench: true },
  { slotId: 'away-18', shirtNumber: 18, name: 'Arthur Gitego', position: 'ST', isBench: true },
]

export const RUGBY_HOME_NAME = 'Kabras Sugar RFC'
export const RUGBY_AWAY_NAME = 'KCB Rugby'

export const RUGBY_HOME_ROSTER: DemoRosterPlayer[] = [
  { slotId: 'rhome-1', shirtNumber: 1, name: 'Ephraim Oduor', position: 'FWD' },
  { slotId: 'rhome-2', shirtNumber: 2, name: 'Eugene Sifuna', position: 'FWD' },
  { slotId: 'rhome-3', shirtNumber: 3, name: 'Asuman Mugerwa', position: 'FWD' },
  { slotId: 'rhome-4', shirtNumber: 4, name: 'Hillary Odhiambo', position: 'FWD' },
  { slotId: 'rhome-5', shirtNumber: 5, name: 'Brian Juma', position: 'FWD' },
  { slotId: 'rhome-6', shirtNumber: 6, name: 'George Nyambua', position: 'FWD' },
  { slotId: 'rhome-7', shirtNumber: 7, name: 'Thomas Simiyu', position: 'FWD' },
  { slotId: 'rhome-8', shirtNumber: 8, name: 'Jeanson Misoga', position: 'FWD' },
  { slotId: 'rhome-9', shirtNumber: 9, name: 'Brian Tanga', position: 'SH' },
  { slotId: 'rhome-10', shirtNumber: 10, name: 'Ntabeni Dukisa', position: 'FH' },
  { slotId: 'rhome-11', shirtNumber: 11, name: 'Alfred Orege', position: 'WING' },
  { slotId: 'rhome-12', shirtNumber: 12, name: 'Walter Okoth', position: 'CTR' },
  { slotId: 'rhome-13', shirtNumber: 13, name: 'Bryceson Adaka', position: 'CTR' },
  { slotId: 'rhome-14', shirtNumber: 14, name: 'Derrick Ashiundu', position: 'WING' },
  { slotId: 'rhome-15', shirtNumber: 15, name: 'Jone Kubu', position: 'FB' },
  { slotId: 'rhome-16', shirtNumber: 16, name: 'Teddy Akala', position: 'FWD', isBench: true },
  { slotId: 'rhome-17', shirtNumber: 17, name: 'Joseph Odero', position: 'FWD', isBench: true },
  { slotId: 'rhome-21', shirtNumber: 21, name: 'Barry Robinson', position: 'SH', isBench: true },
]

export const RUGBY_AWAY_ROSTER: DemoRosterPlayer[] = [
  { slotId: 'raway-1', shirtNumber: 1, name: 'Oscar Simiyu', position: 'FWD' },
  { slotId: 'raway-2', shirtNumber: 2, name: 'Griffin Musila', position: 'FWD' },
  { slotId: 'raway-3', shirtNumber: 3, name: 'Curtis Lilako', position: 'FWD' },
  { slotId: 'raway-4', shirtNumber: 4, name: 'Davis Chenge', position: 'FWD' },
  { slotId: 'raway-5', shirtNumber: 5, name: 'Emmanuel Silungi', position: 'FWD' },
  { slotId: 'raway-6', shirtNumber: 6, name: 'Elvis Olukusi', position: 'FWD' },
  { slotId: 'raway-7', shirtNumber: 7, name: 'Martin Owilah', position: 'FWD' },
  { slotId: 'raway-8', shirtNumber: 8, name: 'Felix Ojow', position: 'FWD' },
  { slotId: 'raway-9', shirtNumber: 9, name: 'Samuel Asati', position: 'SH' },
  { slotId: 'raway-10', shirtNumber: 10, name: 'Levy Amunga', position: 'FH' },
  { slotId: 'raway-11', shirtNumber: 11, name: 'Jacob Ojee', position: 'WING' },
  { slotId: 'raway-12', shirtNumber: 12, name: 'Bob Muhati', position: 'CTR' },
  { slotId: 'raway-13', shirtNumber: 13, name: 'Vincent Onyala', position: 'CTR' },
  { slotId: 'raway-14', shirtNumber: 14, name: 'Michael Wanjala', position: 'WING' },
  { slotId: 'raway-15', shirtNumber: 15, name: 'Darwin Mukidza', position: 'FB' },
  { slotId: 'raway-16', shirtNumber: 16, name: 'James Kubasu', position: 'FWD', isBench: true },
  { slotId: 'raway-17', shirtNumber: 17, name: 'Wilfred Waswa', position: 'FWD', isBench: true },
  { slotId: 'raway-22', shirtNumber: 22, name: 'Isaac Njoroge', position: 'CTR', isBench: true },
]

export function getSportConfig(sport: EngineSportKind): DemoSportConfig {
  if (sport === 'rugby') {
    return {
      sport: 'rugby',
      homeName: RUGBY_HOME_NAME,
      awayName: RUGBY_AWAY_NAME,
      homeShort: 'Kabras',
      awayShort: 'KCB',
      homeRoster: RUGBY_HOME_ROSTER,
      awayRoster: RUGBY_AWAY_ROSTER,
    }
  }
  return {
    sport: 'football',
    homeName: DEMO_HOME_NAME,
    awayName: DEMO_AWAY_NAME,
    homeShort: 'Gor',
    awayShort: 'AFC',
    homeRoster: DEMO_HOME_ROSTER,
    awayRoster: DEMO_AWAY_ROSTER,
  }
}

export function findDemoRosterPlayer(
  sport: EngineSportKind,
  side: 'home' | 'away',
  shirtNumber: number,
): DemoRosterPlayer {
  const cfg = getSportConfig(sport)
  const list = side === 'home' ? cfg.homeRoster : cfg.awayRoster
  return list.find((p) => p.shirtNumber === shirtNumber) ?? list[0]
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'attacking',
    sport: 'football',
    label: 'Attacking Build-Up & Goal',
    shortLabel: 'Attacking',
    subtitle: 'Full GK-to-Goal chain with progressive passing, auto-chained assist & undo',
    durationMs: 36_000,
    initialHomeScore: 0,
    initialAwayScore: 0,
    initialSide: 'home',
    initialShirt: 1,
    clockMinute: 24,
    baseLedger: [
      {
        id: 'atk-seed-1',
        minute: 22,
        teamSide: 'away',
        playerName: 'Victor Omune',
        eventType: 'shot-out-box',
        label: 'Shot (Out Box)',
        outcome: 'off-target',
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. GK Kick',
        title: 'GK Distribution',
        caption: '1. Start build-up from the back: arm the GK, set XY, and log distribution.',
        lineupCaption: '1. Tap #1 Kevin Omondi in the Goalkeeper row, then tap Goal Kick.',
        startMs: 0,
        endMs: 4_500,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'defense' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 1, toast: 'Armed #1 Kevin Omondi (GK)' },
          { kind: 'xy', atMs: 1_900, x: 14, y: 50, trailKind: 'pass', connectFromPrev: false, zoneLabel: 'Penalty Spot', toast: 'LOC 14, 50 · Penalty spot' },
          { kind: 'metric', atMs: 3_100, eventType: 'gk-goal-kick', label: 'Goal Kick', outcome: 'complete', coord: { x: 14, y: 50 }, toast: "24' #1 Kevin Omondi · Goal Kick" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Mid Link',
        title: 'Midfield Combination',
        caption: '2. Quick midfield link-up: arm receiver and log a short pass.',
        lineupCaption: '2. Tap #6 Ernest Wendo in Midfielders, then tap Pass.',
        startMs: 4_500,
        endMs: 9_000,
        actions: [
          { kind: 'tab', atMs: 4_600, tab: 'top' },
          { kind: 'arm', atMs: 5_200, side: 'home', shirtNumber: 6, toast: 'Armed #6 Ernest Wendo (DM)' },
          { kind: 'xy', atMs: 6_400, x: 42, y: 46, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Central Mid', toast: 'LOC 42, 46 · Central midfield' },
          { kind: 'metric', atMs: 7_600, eventType: 'pass', label: 'Pass', outcome: 'complete', coord: { x: 42, y: 46 }, toast: "24' #6 Ernest Wendo · Pass" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Recycle',
        title: 'Recycle Back to Defender',
        caption: '3. Recycle possession back to the center-back to open passing lanes.',
        lineupCaption: '3. Tap #4 Sylvester Owino in Defenders to recycle possession.',
        startMs: 9_000,
        endMs: 13_500,
        actions: [
          { kind: 'arm', atMs: 9_700, side: 'home', shirtNumber: 4, toast: 'Armed #4 Sylvester Owino (CB)' },
          { kind: 'xy', atMs: 10_900, x: 34, y: 64, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Right-Center', toast: 'LOC 34, 64 · Right-center' },
          { kind: 'metric', atMs: 12_100, eventType: 'pass', label: 'Pass', outcome: 'complete', coord: { x: 34, y: 64 }, toast: "24' #4 Sylvester Owino · Pass" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Prog Pass',
        title: 'Progressive Pass Forward',
        caption: '4. Line-breaking Progressive Pass advances play into the final third.',
        lineupCaption: '4. With #4 still armed, tap Progressive Pass [2] to advance play.',
        startMs: 13_500,
        endMs: 18_000,
        actions: [
          { kind: 'xy', atMs: 14_300, x: 62, y: 58, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Attacking Mid', toast: 'LOC 62, 58 · Attacking mid' },
          { kind: 'metric', atMs: 15_900, eventType: 'progressive-pass', label: 'Progressive Pass', outcome: 'complete', coord: { x: 62, y: 58 }, showNextPrompt: true, toast: "24' #4 Sylvester Owino · Progressive Pass [2]" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Final Pass',
        title: 'Final Pass Into the Box',
        caption: '5. Log a normal Pass into the box — it auto-promotes to Key Pass once a shot is taken.',
        lineupCaption: '5. Tap #10 Austin Odhiambo, then log Pass (it becomes Key Pass when #9 shoots).',
        startMs: 18_000,
        endMs: 22_500,
        actions: [
          { kind: 'arm', atMs: 18_700, side: 'home', shirtNumber: 10, toast: 'Armed #10 Austin Odhiambo (CAM)' },
          { kind: 'xy', atMs: 19_900, x: 78, y: 44, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Edge of Box', toast: 'LOC 78, 44 · Final pass before shot' },
          { kind: 'metric', atMs: 21_100, eventType: 'pass', label: 'Pass', outcome: 'complete', coord: { x: 78, y: 44 }, toast: "24' #10 Austin Odhiambo · Pass → #9 (becomes Key Pass on shot)" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Shot Box',
        title: 'Box Touch, Shot & Auto Key Pass',
        caption: '6. Pitch Map auto-logs Box Touch at [88,48]; taking a Shot promotes #10’s Pass to Key Pass.',
        lineupCaption: '6. Tap #9 Benson Omala, then log Shot (In Box) — #10’s Pass auto-promotes to Key Pass.',
        startMs: 22_500,
        endMs: 27_000,
        actions: [
          { kind: 'arm', atMs: 23_200, side: 'home', shirtNumber: 9, toast: 'Armed #9 Benson Omala (ST)' },
          { kind: 'xy', atMs: 24_400, x: 88, y: 48, trailKind: 'shot', connectFromPrev: true, zoneLabel: 'Inside Box', toast: 'LOC 88, 48 · Inside box (auto Box Touch)' },
          { kind: 'metric', atMs: 25_600, eventType: 'shot-in-box', label: 'Shot (In Box)', outcome: 'on-target', coord: { x: 88, y: 48 }, showGoalPrompt: true, toast: "24' #9 Shot (In Box) · auto-promoted #10 Pass → Key Pass!" },
        ],
      },
      {
        id: 7,
        shortLabel: '7. Auto-Goal',
        title: 'Auto-Chained Goal & Assist',
        caption: '7. Goal, Assist, and GK Conceded auto-chain together with full XY coordinates.',
        lineupCaption: '7. Resolve the amber shot banner — Goal, Assist & GK auto-chain together.',
        startMs: 27_000,
        endMs: 31_500,
        actions: [
          {
            kind: 'resolve-goal',
            atMs: 28_600,
            scorerSide: 'home',
            scorerName: 'Benson Omala',
            assistName: 'Austin Odhiambo',
            gkSide: 'away',
            gkName: 'Levis Opiyo',
            coord: { x: 88, y: 48 },
            toast: 'GOAL 1-0! Auto-chained Assist (#10) & GK Conceded',
          },
        ],
      },
      {
        id: 8,
        shortLabel: '8. Undo Last',
        title: 'Undo Last Check',
        caption: '8. Instant Undo reverts any accidental tap without slowing down live play.',
        lineupCaption: '8. Instant Undo reverts the entire goal chain and restores 0 - 0.',
        startMs: 31_500,
        endMs: 36_000,
        actions: [
          { kind: 'undo', atMs: 33_100, toast: 'Reverted Goal + auto-chained rows — score restored to 0 - 0' },
        ],
      },
    ],
  },
  {
    id: 'defensive',
    sport: 'football',
    label: 'Defensive Stand & Save',
    shortLabel: 'Defensive',
    subtitle: 'Interception, recovery, tackle, aerial/clearance, shot block, GK save & outlet',
    durationMs: 32_000,
    initialHomeScore: 1,
    initialAwayScore: 0,
    initialSide: 'home',
    initialShirt: 6,
    clockMinute: 68,
    baseLedger: [
      {
        id: 'def-seed-1',
        minute: 12,
        teamSide: 'home',
        playerName: 'Benson Omala',
        eventType: 'goal',
        label: 'Goal',
        outcome: 'scored',
        scoreDelta: 1,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Intercept',
        title: 'Interception in Midfield',
        caption: '1. Cutting out a pass: arm defender, mark XY, and log Interception.',
        lineupCaption: '1. Tap #6 Ernest Wendo in Midfielders, then tap Interception.',
        startMs: 0,
        endMs: 4_500,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'top' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 6, toast: 'Armed #6 Ernest Wendo (DM)' },
          { kind: 'xy', atMs: 1_900, x: 46, y: 38, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Passing Lane', toast: 'LOC 46, 38 · Passing lane' },
          { kind: 'metric', atMs: 3_100, eventType: 'interception', label: 'Interception', outcome: 'won', coord: { x: 46, y: 38 }, toast: "68' #6 Ernest Wendo · Interception" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Recovery',
        title: 'Ball Recovery',
        caption: '2. Securing a loose second ball with Ball Recovery.',
        lineupCaption: '2. Tap #8 Alpha Onyango, then tap Ball Recovery.',
        startMs: 4_500,
        endMs: 9_000,
        actions: [
          { kind: 'arm', atMs: 5_200, side: 'home', shirtNumber: 8, toast: 'Armed #8 Alpha Onyango (CM)' },
          { kind: 'xy', atMs: 6_400, x: 44, y: 52, trailKind: 'defense', connectFromPrev: true, zoneLabel: 'Midfield Zone', toast: 'LOC 44, 52 · Midfield zone' },
          { kind: 'metric', atMs: 7_600, eventType: 'ball-recovery', label: 'Ball Recovery', outcome: 'won', coord: { x: 44, y: 52 }, toast: "68' #8 Alpha Onyango · Ball Recovery" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Tackle',
        title: 'Tackle Won on Flank',
        caption: '3. Stopping a winger 1v1: log a won Tackle with touchline coordinates.',
        lineupCaption: '3. Tap #2 Rooney Onyango in Defenders, then tap Tackle.',
        startMs: 9_000,
        endMs: 13_500,
        actions: [
          { kind: 'arm', atMs: 9_700, side: 'home', shirtNumber: 2, toast: 'Armed #2 Rooney Onyango (RB)' },
          { kind: 'xy', atMs: 10_900, x: 26, y: 82, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Touchline 1v1', toast: 'LOC 26, 82 · Touchline 1v1' },
          { kind: 'metric', atMs: 12_100, eventType: 'tackle', label: 'Tackle', outcome: 'won', coord: { x: 26, y: 82 }, toast: "68' #2 Rooney Onyango · Tackle (won)" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Aerial/Clr',
        title: 'Aerial Duel & Clearance',
        caption: '4. Defending a cross: chain Aerial Duel won and Clearance out of danger.',
        lineupCaption: '4. Tap #5 Joshua Onyango, then chain Aerial Duel and Clearance.',
        startMs: 13_500,
        endMs: 18_500,
        actions: [
          { kind: 'arm', atMs: 14_100, side: 'home', shirtNumber: 5, toast: 'Armed #5 Joshua Onyango (CB)' },
          { kind: 'xy', atMs: 15_100, x: 16, y: 48, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Penalty Box', toast: 'LOC 16, 48 · Penalty box' },
          { kind: 'metric', atMs: 16_200, eventType: 'aerial-duel', label: 'Aerial Duel', outcome: 'won', coord: { x: 16, y: 48 }, toast: "68' #5 Joshua Onyango · Aerial Duel (won)" },
          { kind: 'metric', atMs: 17_400, eventType: 'clearance', label: 'Clearance', outcome: 'complete', coord: { x: 16, y: 48 }, toast: "68' #5 Joshua Onyango · Clearance" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Block',
        title: 'Shot Block Inside Box',
        caption: '5. Opta-valid sequence: opponent shot auto-paired with defender Shot Block.',
        lineupCaption: '5. Tap #4 Sylvester Owino — logging Block auto-pairs the opponent shot.',
        startMs: 18_500,
        endMs: 23_000,
        actions: [
          { kind: 'tab', atMs: 18_600, tab: 'defense' },
          { kind: 'arm', atMs: 19_200, side: 'home', shirtNumber: 4, toast: 'Armed #4 Sylvester Owino (CB)' },
          { kind: 'xy', atMs: 20_400, x: 13, y: 54, trailKind: 'defense', connectFromPrev: false, zoneLabel: '12-Yard Block', toast: 'LOC 13, 54 · 12-yard block' },
          {
            kind: 'metric',
            atMs: 21_600,
            eventType: 'block',
            label: 'Block',
            outcome: 'complete',
            coord: { x: 13, y: 54 },
            prerequisiteOpponentEvent: {
              side: 'away',
              playerName: 'Victor Omune',
              eventType: 'shot-in-box',
              label: 'Shot (In Box)',
              outcome: 'blocked',
            },
            toast: "68' #4 Sylvester Owino · Shot Block (vs #9 Omune shot)",
          },
        ],
      },
      {
        id: 6,
        shortLabel: '6. GK Save',
        title: 'Goalkeeper Save',
        caption: '6. On-target effort stopped: arm GK and log GK Save.',
        lineupCaption: '6. Tap #1 Kevin Omondi in Goalkeeper, then log GK Save.',
        startMs: 23_000,
        endMs: 27_500,
        actions: [
          { kind: 'arm', atMs: 23_700, side: 'home', shirtNumber: 1, toast: 'Armed #1 Kevin Omondi (GK)' },
          { kind: 'xy', atMs: 24_900, x: 6, y: 50, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Goal Line', toast: 'LOC 6, 50 · Goal line' },
          {
            kind: 'metric',
            atMs: 26_100,
            eventType: 'gk-save',
            label: 'GK Save',
            outcome: 'saved',
            coord: { x: 6, y: 50 },
            prerequisiteOpponentEvent: {
              side: 'away',
              playerName: 'Clifton Miheso',
              eventType: 'shot-out-box',
              label: 'Shot (Out Box)',
              outcome: 'on-target',
            },
            toast: "68' #1 Kevin Omondi · GK Save (saved!)",
          },
        ],
      },
      {
        id: 7,
        shortLabel: '7. Throw-Out',
        title: 'GK Throw-Out Counter',
        caption: '7. Complete the defensive stand with clean GK distribution.',
        lineupCaption: '7. With #1 still armed, tap GK Throw-out to launch the counter.',
        startMs: 27_500,
        endMs: 32_000,
        actions: [
          { kind: 'xy', atMs: 28_500, x: 35, y: 22, trailKind: 'outlet', connectFromPrev: true, zoneLabel: 'Counter Outlet', toast: 'LOC 35, 22 · Fast counter outlet' },
          { kind: 'metric', atMs: 30_100, eventType: 'gk-throw-out', label: 'GK Throw-out', outcome: 'complete', coord: { x: 35, y: 22 }, toast: "68' #1 Kevin Omondi · GK Throw-out launches counter" },
        ],
      },
    ],
  },
  {
    id: 'setpiece',
    sport: 'football',
    label: 'Set-Piece & Discipline',
    shortLabel: 'Set-Piece',
    subtitle: 'Corner delivery, box touch, tactical foul, yellow card & substitution check',
    durationMs: 26_000,
    initialHomeScore: 1,
    initialAwayScore: 0,
    initialSide: 'away',
    initialShirt: 10,
    clockMinute: 81,
    baseLedger: [
      {
        id: 'sp-seed-1',
        minute: 12,
        teamSide: 'home',
        playerName: 'Benson Omala',
        eventType: 'goal',
        label: 'Goal',
        outcome: 'scored',
        scoreDelta: 1,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Corner',
        title: 'Corner Kick Delivery',
        caption: '1. Switch to Set/Cards tab, mark the quadrant, and log Corner.',
        lineupCaption: '1. Switch to AFC Leopards, tap #10 Clifton Miheso, then log Corner.',
        startMs: 0,
        endMs: 5_000,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'setpiece' },
          { kind: 'arm', atMs: 800, side: 'away', shirtNumber: 10, toast: 'Armed #10 Clifton Miheso (CAM)' },
          { kind: 'xy', atMs: 2_000, x: 5, y: 6, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Corner Quadrant', toast: 'LOC 5, 6 · Corner quadrant' },
          { kind: 'metric', atMs: 3_300, eventType: 'corner', label: 'Corner', outcome: 'complete', coord: { x: 5, y: 6 }, toast: "81' #10 Clifton Miheso · Corner kick delivered" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Box Touch',
        title: 'Auto Box Touch Inside Area',
        caption: '2. Receiving inside the penalty box auto-logs Box Touch on Pitch Map — zero extra tap needed.',
        lineupCaption: '2. On Lineup (no XY map), tap #9 Victor Omune and log Box Touch manually.',
        startMs: 5_000,
        endMs: 10_000,
        actions: [
          { kind: 'arm', atMs: 5_700, side: 'away', shirtNumber: 9, toast: 'Armed #9 Victor Omune (ST)' },
          { kind: 'xy', atMs: 6_900, x: 14, y: 46, trailKind: 'setpiece', connectFromPrev: true, zoneLabel: 'Near Post (Box)', toast: 'LOC 14, 46 · Inside penalty box (auto Box Touch)' },
          { kind: 'metric', atMs: 8_200, eventType: 'box-touch', label: 'Box Touch', coord: { x: 14, y: 46 }, toast: "81' #9 Victor Omune · Box Touch" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Foul',
        title: 'Foul on Counter-Attack',
        caption: '3. Capture tactical fouls immediately while play pauses.',
        lineupCaption: '3. Tap #6 Musa Oundo in Midfielders, then log Foul.',
        startMs: 10_000,
        endMs: 15_500,
        actions: [
          { kind: 'tab', atMs: 10_100, tab: 'top' },
          { kind: 'arm', atMs: 10_800, side: 'away', shirtNumber: 6, toast: 'Armed #6 Musa Oundo (DM)' },
          { kind: 'xy', atMs: 12_000, x: 48, y: 62, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Midfield Break', toast: 'LOC 48, 62 · Midfield break' },
          { kind: 'metric', atMs: 13_400, eventType: 'foul', label: 'Foul', outcome: 'committed', coord: { x: 48, y: 62 }, toast: "81' #6 Musa Oundo · Foul committed" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Yellow',
        title: 'Yellow Card Caution',
        caption: '4. Record discipline cautions cleanly from the Set/Cards tab.',
        lineupCaption: '4. Stay on #6 Musa Oundo and tap Yellow Card from Set/Cards.',
        startMs: 15_500,
        endMs: 21_000,
        actions: [
          { kind: 'tab', atMs: 15_600, tab: 'setpiece' },
          { kind: 'metric', atMs: 17_400, eventType: 'yellow-card', label: 'Yellow Card', outcome: 'issued', coord: { x: 48, y: 62 }, toast: "81' #6 Musa Oundo · Yellow Card" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Sub',
        title: 'Tactical Substitution',
        caption: '5. Log player swaps instantly without leaving the live tagging board.',
        lineupCaption: '5. Tap #11 Boniface Muchiri (or Bench Sub In) to record the substitution.',
        startMs: 21_000,
        endMs: 26_000,
        actions: [
          { kind: 'arm', atMs: 21_800, side: 'home', shirtNumber: 11, toast: 'Armed #11 Boniface Muchiri (LW)' },
          { kind: 'metric', atMs: 23_400, eventType: 'sub', label: 'Substitution', outcome: 'tactical', toast: "81' Gor Mahia FC · Tactical Substitution logged" },
        ],
      },
    ],
  },
  {
    id: 'football-counter',
    sport: 'football',
    label: 'Fast Counter-Attack & Cross',
    shortLabel: 'Counter',
    subtitle: 'Recovery, dribble, pass wide left, cross into box, auto Box Touch + Key Pass & Goal',
    durationMs: 32_000,
    initialHomeScore: 1,
    initialAwayScore: 1,
    initialSide: 'home',
    initialShirt: 8,
    clockMinute: 74,
    baseLedger: [
      {
        id: 'ctr-seed-1',
        minute: 55,
        teamSide: 'away',
        playerName: 'Maxwell Otieno',
        eventType: 'goal',
        label: 'Goal',
        outcome: 'scored',
        scoreDelta: 1,
      },
      {
        id: 'ctr-seed-2',
        minute: 12,
        teamSide: 'home',
        playerName: 'Benson Omala',
        eventType: 'goal',
        label: 'Goal',
        outcome: 'scored',
        scoreDelta: 1,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Press',
        title: 'Counterpress Ball Recovery',
        caption: '1. Win possession high up the pitch with a counterpressing recovery.',
        lineupCaption: '1. Tap #8 Alpha Onyango in Midfielders, then tap Ball Recovery.',
        startMs: 0,
        endMs: 4_800,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'top' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 8, toast: 'Armed #8 Alpha Onyango (CM)' },
          { kind: 'xy', atMs: 1_900, x: 38, y: 34, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Middle Third', toast: 'LOC 38, 34 · Turnover won' },
          { kind: 'metric', atMs: 3_100, eventType: 'ball-recovery', label: 'Ball Recovery', outcome: 'won', subType: 'counterpressing', coord: { x: 38, y: 34 }, toast: "74' #8 Alpha Onyango · Ball Recovery (counterpress)" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Dribble',
        title: 'Take-On Dribble Past Press',
        caption: '2. Drive past the recovering midfielder into central attacking space.',
        lineupCaption: '2. Tap #10 Austin Odhiambo in Midfielders, then log Dribble.',
        startMs: 4_800,
        endMs: 9_600,
        actions: [
          { kind: 'tab', atMs: 4_900, tab: 'pass' },
          { kind: 'arm', atMs: 5_600, side: 'home', shirtNumber: 10, toast: 'Armed #10 Austin Odhiambo (CAM)' },
          { kind: 'xy', atMs: 6_800, x: 54, y: 28, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Left Half-Space', toast: 'LOC 54, 28 · Driving left half-space' },
          { kind: 'metric', atMs: 8_000, eventType: 'dribble', label: 'Dribble', outcome: 'won', coord: { x: 54, y: 28 }, toast: "74' #10 Austin Odhiambo · Dribble (won)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Pass Left',
        title: 'Pass Wide to the Left Wing',
        caption: '3. Release a normal Pass out wide (not a cross yet — crosses go from wing into the box).',
        lineupCaption: '3. Stay on #10 and tap Pass out wide to the left flank.',
        startMs: 9_600,
        endMs: 14_400,
        actions: [
          { kind: 'xy', atMs: 10_900, x: 76, y: 14, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Left Wing Channel', toast: 'LOC 76, 14 · Outside box (pass wide)' },
          { kind: 'metric', atMs: 12_500, eventType: 'pass', label: 'Pass', outcome: 'complete', coord: { x: 76, y: 14 }, showNextPrompt: true, nextPromptLabels: ['Cross Left', 'Dribble'], toast: "74' #10 Austin Odhiambo · Pass wide left → #11" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Cross L',
        title: 'Cross Left Into the Box',
        caption: '4. From the left wing, whip a Cross Left straight into the penalty box (no carry needed).',
        lineupCaption: '4. Tap #11 Boniface Muchiri in Forwards, then tap Cross Left into the box.',
        startMs: 14_400,
        endMs: 19_200,
        actions: [
          { kind: 'arm', atMs: 15_100, side: 'home', shirtNumber: 11, toast: 'Armed #11 Boniface Muchiri (LW)' },
          { kind: 'xy', atMs: 16_300, x: 88, y: 14, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Left Wing Byline', toast: 'LOC 88, 14 · Wing crossing zone' },
          { kind: 'metric', atMs: 17_600, eventType: 'cross-left', label: 'Cross Left', outcome: 'complete', coord: { x: 88, y: 14 }, toast: "74' #11 Boniface Muchiri · Cross Left → Box!" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Shot Box',
        title: 'First-Time Finish & Auto Key Pass',
        caption: '5. Receiving inside the box auto-logs Box Touch; shooting promotes #11’s Cross to Key Pass.',
        lineupCaption: '5. Tap #9 Benson Omala, then log Shot (In Box) — #11’s Cross turns into Key Pass.',
        startMs: 19_200,
        endMs: 25_600,
        actions: [
          { kind: 'tab', atMs: 19_300, tab: 'attack' },
          { kind: 'arm', atMs: 20_000, side: 'home', shirtNumber: 9, toast: 'Armed #9 Benson Omala (ST)' },
          { kind: 'xy', atMs: 21_400, x: 90, y: 46, trailKind: 'shot', connectFromPrev: true, zoneLabel: 'Inside Penalty Box', toast: 'LOC 90, 46 · Inside box (auto Box Touch!)' },
          { kind: 'metric', atMs: 23_400, eventType: 'shot-in-box', label: 'Shot (In Box)', outcome: 'on-target', coord: { x: 90, y: 46 }, showGoalPrompt: true, toast: "74' #9 Shot (In Box) · auto Box Touch & Key Pass!" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Goal 2-1',
        title: 'Transition Goal & Auto-Assist',
        caption: '6. Resolve Goal — #9 scores (2 - 1), #11’s Cross becomes Assist, and GK conceded auto-chains.',
        lineupCaption: '6. Resolve the amber shot banner to log Goal (2 - 1) and Assist together.',
        startMs: 25_600,
        endMs: 32_000,
        actions: [
          {
            kind: 'resolve-goal',
            atMs: 27_800,
            scorerSide: 'home',
            scorerName: 'Benson Omala',
            assistName: 'Boniface Muchiri',
            gkSide: 'away',
            gkName: 'Levis Opiyo',
            coord: { x: 90, y: 46 },
            toast: 'GOAL 2-1! #9 Benson Omala · Assist #11 Boniface Muchiri',
          },
        ],
      },
    ],
  },
  {
    id: 'football-discipline',
    sport: 'football',
    label: 'Penalty, Red Card & Offside',
    shortLabel: 'Pen & Cards',
    subtitle: 'Offside flag, long throw-in, final-third free kick, 2nd yellow/red card, penalty & save',
    durationMs: 32_000,
    initialHomeScore: 0,
    initialAwayScore: 0,
    initialSide: 'away',
    initialShirt: 9,
    clockMinute: 88,
    baseLedger: [
      {
        id: 'pen-seed-1',
        minute: 63,
        teamSide: 'away',
        playerName: 'Randy Bakari',
        eventType: 'yellow-card',
        label: 'Yellow Card',
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Offside',
        title: 'Offside Flag Call',
        caption: '1. Catch the high line trap immediately under Set/Cards → Offside.',
        lineupCaption: '1. Switch to AFC Leopards, tap #9 Victor Omune, then tap Offside.',
        startMs: 0,
        endMs: 4_800,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'setpiece' },
          { kind: 'arm', atMs: 700, side: 'away', shirtNumber: 9, toast: 'Armed #9 Victor Omune (ST)' },
          { kind: 'xy', atMs: 1_900, x: 18, y: 38, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Offside Trap', toast: 'LOC 18, 38 · Caught offside' },
          { kind: 'metric', atMs: 3_100, eventType: 'offside', label: 'Offside', coord: { x: 18, y: 38 }, toast: "88' #9 Victor Omune · Offside" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Throw-In',
        title: 'Long Attacking Throw-In',
        caption: '2. Gor Mahia restarts quickly down the flank with a long throw-in.',
        lineupCaption: '2. Switch to Gor Mahia FC, tap #3 Geoffrey Ochieng, then tap Throw-in.',
        startMs: 4_800,
        endMs: 9_600,
        actions: [
          { kind: 'arm', atMs: 5_500, side: 'home', shirtNumber: 3, toast: 'Armed #3 Geoffrey Ochieng (LB)' },
          { kind: 'xy', atMs: 6_700, x: 74, y: 6, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Attacking Touch', toast: 'LOC 74, 6 · Long throw-in' },
          { kind: 'metric', atMs: 8_000, eventType: 'throw-in', label: 'Throw-in', outcome: 'complete', subType: 'long', coord: { x: 74, y: 6 }, toast: "88' #3 Geoffrey Ochieng · Throw-in (long)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Freekick',
        title: 'Final-Third Free Kick Won',
        caption: '3. Log set-piece threat won in the final third before the box entry.',
        lineupCaption: '3. Tap #10 Austin Odhiambo in Midfielders, then tap Freekick (Final 1/3).',
        startMs: 9_600,
        endMs: 14_400,
        actions: [
          { kind: 'arm', atMs: 10_300, side: 'home', shirtNumber: 10, toast: 'Armed #10 Austin Odhiambo (CAM)' },
          { kind: 'xy', atMs: 11_500, x: 80, y: 30, trailKind: 'setpiece', connectFromPrev: true, zoneLabel: 'Final 1/3 Left', toast: 'LOC 80, 30 · Dangerous freekick' },
          { kind: 'metric', atMs: 12_800, eventType: 'freekick', label: 'Freekick (Final 1/3)', subType: 'won', coord: { x: 80, y: 30 }, toast: "88' #10 Austin Odhiambo · Freekick won" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. 2nd Yellow',
        title: 'Box Foul & Second Yellow',
        caption: '4. Defender drags the striker down — log Foul then Second Yellow.',
        lineupCaption: '4. Switch to AFC #5 Randy Bakari and log Foul + Second Yellow.',
        startMs: 14_400,
        endMs: 20_800,
        actions: [
          { kind: 'arm', atMs: 15_100, side: 'away', shirtNumber: 5, toast: 'Armed #5 Randy Bakari (CB)' },
          { kind: 'xy', atMs: 16_300, x: 90, y: 52, trailKind: 'defense', connectFromPrev: true, zoneLabel: 'Penalty Area', toast: 'LOC 90, 52 · Foul inside box' },
          { kind: 'metric', atMs: 17_500, eventType: 'foul', label: 'Foul', outcome: 'committed', coord: { x: 90, y: 52 }, toast: "88' #5 Randy Bakari · Foul committed" },
          { kind: 'metric', atMs: 19_000, eventType: 'second-yellow', label: 'Second Yellow', coord: { x: 90, y: 52 }, toast: "88' #5 Randy Bakari · Second Yellow!" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Red + Pen',
        title: 'Red Card & Penalty Awarded',
        caption: '5. Follow the dismissal with Red Card, then log Penalty won.',
        lineupCaption: '5. Log Red Card for #5 Bakari, then switch to #9 Omala for Penalty.',
        startMs: 20_800,
        endMs: 26_600,
        actions: [
          { kind: 'metric', atMs: 21_900, eventType: 'red-card', label: 'Red Card', coord: { x: 90, y: 52 }, toast: "88' #5 Randy Bakari · Red Card (sent off)" },
          { kind: 'tab', atMs: 23_100, tab: 'attack' },
          { kind: 'arm', atMs: 23_600, side: 'home', shirtNumber: 9, toast: 'Armed #9 Benson Omala (ST)' },
          { kind: 'metric', atMs: 24_900, eventType: 'penalty', label: 'Penalty', subType: 'won', coord: { x: 89, y: 50 }, toast: "88' #9 Benson Omala · Penalty won!" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Pen Save',
        title: 'Dramatic Penalty Save!',
        caption: '6. Credit the away keeper cleanly using Def/GK → GK Save.',
        lineupCaption: '6. Switch to AFC #1 Levis Opiyo in Goalkeeper, then log GK Save.',
        startMs: 26_600,
        endMs: 32_000,
        actions: [
          { kind: 'tab', atMs: 26_700, tab: 'defense' },
          { kind: 'arm', atMs: 27_400, side: 'away', shirtNumber: 1, toast: 'Armed #1 Levis Opiyo (GK)' },
          { kind: 'xy', atMs: 28_600, x: 96, y: 52, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Bottom Corner', toast: 'LOC 96, 52 · Diving penalty save' },
          { kind: 'metric', atMs: 29_900, eventType: 'gk-save', label: 'GK Save', outcome: 'saved', subType: 'penalty', coord: { x: 96, y: 52 }, toast: "88' #1 Levis Opiyo · PENALTY SAVED!" },
        ],
      },
    ],
  },
  {
    id: 'rugby-attack',
    sport: 'rugby',
    label: 'Try Attacking Sequence',
    shortLabel: 'Try Attack',
    subtitle: 'Restart, base pass, carry, ruck, line break, offload, auto-chained Try + Conversion & undo',
    durationMs: 38_000,
    initialHomeScore: 0,
    initialAwayScore: 0,
    initialSide: 'home',
    initialShirt: 10,
    clockMinute: 18,
    baseLedger: [
      {
        id: 'ratk-seed-1',
        minute: 14,
        teamSide: 'away',
        playerName: 'Darwin Mukidza',
        eventType: 'kick-from-hand',
        label: 'Kick from Hand',
        outcome: 'touch',
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Restart',
        title: '50m Restart & Reception',
        caption: '1. Log contestable restart from #10 Fly-half and clean catch in midfield.',
        lineupCaption: '1. Tap #10 Ntabeni Dukisa in Halfbacks, then log 50m Restart from Set-Piece.',
        startMs: 0,
        endMs: 4_800,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'setpiece' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 10, toast: 'Armed #10 Ntabeni Dukisa (FH)' },
          { kind: 'xy', atMs: 1_900, x: 50, y: 50, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Halfway 50m', toast: 'LOC 50, 50 · Halfway restart' },
          { kind: 'metric', atMs: 3_100, eventType: 'restart', label: '50m Restart', outcome: 'won', coord: { x: 50, y: 50 }, toast: "18' #10 Ntabeni Dukisa · 50m Restart (won)" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Base Pass',
        title: 'Quick Base Pass off Ruck',
        caption: '2. Scrum-half releases cleanly from the breakdown into the pods.',
        lineupCaption: '2. Tap #9 Brian Tanga in Halfbacks, then tap Base Pass.',
        startMs: 4_800,
        endMs: 9_600,
        actions: [
          { kind: 'tab', atMs: 4_900, tab: 'top' },
          { kind: 'arm', atMs: 5_600, side: 'home', shirtNumber: 9, toast: 'Armed #9 Brian Tanga (SH)' },
          { kind: 'xy', atMs: 6_800, x: 46, y: 42, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Ruck Base', toast: 'LOC 46, 42 · Ruck base' },
          { kind: 'metric', atMs: 8_000, eventType: 'base-pass', label: 'Base Pass (Set/Ruck)', outcome: 'complete', coord: { x: 46, y: 42 }, toast: "18' #9 Brian Tanga · Base Pass (ruck)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Ball Carry',
        title: 'Hard Carry Over Gainline',
        caption: '3. No. 8 drives hard past the gainline to generate front-foot ball.',
        lineupCaption: '3. Tap #8 Jeanson Misoga in Forwards (1-8), then tap Ball Carry.',
        startMs: 9_600,
        endMs: 14_400,
        actions: [
          { kind: 'arm', atMs: 10_300, side: 'home', shirtNumber: 8, toast: 'Armed #8 Jeanson Misoga (No. 8)' },
          { kind: 'xy', atMs: 11_500, x: 60, y: 48, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Opp 10m Line', toast: 'LOC 60, 48 · Gainline punch' },
          { kind: 'metric', atMs: 12_800, eventType: 'ball-carry', label: 'Ball Carry', outcome: 'gain', coord: { x: 60, y: 48 }, toast: "18' #8 Jeanson Misoga · Ball Carry (gain)" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Fast Ruck',
        title: 'Quick Ruck Under 3s',
        caption: '4. Lock secures rapid sub-3-second breakdown ball to hold momentum.',
        lineupCaption: '4. Tap #4 Hillary Odhiambo in Forwards (1-8), then tap Ruck.',
        startMs: 14_400,
        endMs: 19_000,
        actions: [
          { kind: 'arm', atMs: 15_100, side: 'home', shirtNumber: 4, toast: 'Armed #4 Hillary Odhiambo (Lock)' },
          { kind: 'xy', atMs: 16_300, x: 63, y: 48, trailKind: 'defense', connectFromPrev: true, zoneLabel: 'Breakdown <3s', toast: 'LOC 63, 48 · Quick ruck' },
          { kind: 'metric', atMs: 17_600, eventType: 'ruck', label: 'Ruck', outcome: 'won', subType: 'under-3s', coord: { x: 63, y: 48 }, toast: "18' #4 Hillary Odhiambo · Ruck (under-3s)" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Line Break',
        title: 'Line Break & 22m Entry',
        caption: '5. Inside centre slices the defensive line and enters the 22m zone.',
        lineupCaption: '5. Tap #12 Walter Okoth in Backs (11-15), then tap Line Break.',
        startMs: 19_000,
        endMs: 24_000,
        actions: [
          { kind: 'tab', atMs: 19_100, tab: 'attack' },
          { kind: 'arm', atMs: 19_800, side: 'home', shirtNumber: 12, toast: 'Armed #12 Walter Okoth (CTR)' },
          { kind: 'xy', atMs: 21_000, x: 77, y: 34, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Inside Opp 22m', toast: 'LOC 77, 34 · Opp 22m entry' },
          { kind: 'metric', atMs: 22_200, eventType: 'line-break', label: 'Line Break', outcome: 'won', coord: { x: 77, y: 34 }, showNextPrompt: true, nextPromptLabels: ['Offload', 'Try Scored'], toast: "18' #12 Walter Okoth · Line Break + 22m Entry!" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Offload',
        title: 'Offload Out of Contact',
        caption: '6. Drawing the last defender, #13 pops an offload to the winger.',
        lineupCaption: '6. Tap #13 Bryceson Adaka in Backs (11-15), then tap Offload.',
        startMs: 24_000,
        endMs: 28_600,
        actions: [
          { kind: 'arm', atMs: 24_700, side: 'home', shirtNumber: 13, toast: 'Armed #13 Bryceson Adaka (CTR)' },
          { kind: 'xy', atMs: 25_900, x: 84, y: 24, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Left 5m Channel', toast: 'LOC 84, 24 · Outside channel' },
          { kind: 'metric', atMs: 27_100, eventType: 'offload', label: 'Offload', outcome: 'complete', coord: { x: 84, y: 24 }, showTryPrompt: true, toast: "18' #13 Bryceson Adaka · Offload → #11!" },
        ],
      },
      {
        id: 7,
        shortLabel: '7. Try + Conv',
        title: 'Auto-Chained Try, Assist & Conversion',
        caption: '7. Scoring Try (+5), Try Assist, and Conversion (+2) auto-update scoreboard to 7 - 0.',
        lineupCaption: '7. Tap Try → Conversion — Try (+5), Assist & Conversion (+2) update to 7 - 0.',
        startMs: 28_600,
        endMs: 33_400,
        actions: [
          { kind: 'arm', atMs: 29_100, side: 'home', shirtNumber: 11, toast: 'Armed #11 Alfred Orege (Wing)' },
          { kind: 'xy', atMs: 29_900, x: 93, y: 18, trailKind: 'shot', connectFromPrev: true, zoneLabel: 'In-Goal Corner', toast: 'LOC 93, 18 · Try line!' },
          {
            kind: 'resolve-try',
            atMs: 31_100,
            scorerSide: 'home',
            scorerName: 'Alfred Orege',
            assistName: 'Bryceson Adaka',
            kickerName: 'Ntabeni Dukisa',
            addConversion: true,
            subType: 'open-play',
            coord: { x: 93, y: 18 },
            toast: 'TRY + CONVERSION (7-0)! Auto-chained Assist (#13)',
          },
        ],
      },
      {
        id: 8,
        shortLabel: '8. Undo Last',
        title: 'Undo Chained Score',
        caption: '8. One-tap Undo rolls back the entire Try + Assist + Conversion chain cleanly.',
        lineupCaption: '8. One-tap Undo restores the scoreboard from 7 - 0 back to 0 - 0.',
        startMs: 33_400,
        endMs: 38_000,
        actions: [
          { kind: 'undo', atMs: 35_200, toast: 'Reverted Try (+5) + Conversion (+2) — score restored to 0 - 0' },
        ],
      },
    ],
  },
  {
    id: 'rugby-defense',
    sport: 'rugby',
    label: 'Defensive Stand & Turnover',
    shortLabel: 'Defense',
    subtitle: 'Dominant tackle, assist tackle, breakdown turnover, charge down, knock-on & exit kick',
    durationMs: 34_000,
    initialHomeScore: 7,
    initialAwayScore: 3,
    initialSide: 'home',
    initialShirt: 6,
    clockMinute: 46,
    baseLedger: [
      {
        id: 'rdef-seed-1',
        minute: 18,
        teamSide: 'home',
        playerName: 'Alfred Orege',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
      {
        id: 'rdef-seed-2',
        minute: 19,
        teamSide: 'home',
        playerName: 'Ntabeni Dukisa',
        eventType: 'conversion',
        label: 'Conversion',
        outcome: 'made',
        scoreDelta: 2,
      },
      {
        id: 'rdef-seed-3',
        minute: 31,
        teamSide: 'away',
        playerName: 'Darwin Mukidza',
        eventType: 'penalty-goal',
        label: 'Penalty Goal',
        outcome: 'made',
        scoreDelta: 3,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Tackle',
        title: 'Dominant Tackle',
        caption: '1. Flanker drops the carrier behind the gainline with a dominant tackle.',
        lineupCaption: '1. Tap #6 George Nyambua in Forwards (1-8), then tap Tackle.',
        startMs: 0,
        endMs: 4_800,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'top' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 6, toast: 'Armed #6 George Nyambua (Flanker)' },
          { kind: 'xy', atMs: 1_900, x: 34, y: 56, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Own 10m-22m', toast: 'LOC 34, 56 · Gainline stop' },
          { kind: 'metric', atMs: 3_100, eventType: 'tackle', label: 'Tackle', outcome: 'completed', subType: 'dominant', coord: { x: 34, y: 56 }, toast: "46' #6 George Nyambua · Dominant Tackle" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Assist Tkl',
        title: 'Assist Tackle',
        caption: '2. Second defender wraps up the ball to halt any offload attempt.',
        lineupCaption: '2. Switch to Defense tab, tap #7 Thomas Simiyu, then tap Assist Tackle.',
        startMs: 4_800,
        endMs: 9_600,
        actions: [
          { kind: 'tab', atMs: 4_900, tab: 'defense' },
          { kind: 'arm', atMs: 5_600, side: 'home', shirtNumber: 7, toast: 'Armed #7 Thomas Simiyu (Openside)' },
          { kind: 'xy', atMs: 6_800, x: 33, y: 54, trailKind: 'defense', connectFromPrev: true, zoneLabel: 'Double Hit', toast: 'LOC 33, 54 · Breakdown trap' },
          { kind: 'metric', atMs: 8_000, eventType: 'assist-tackle', label: 'Assist Tackle', outcome: 'completed', coord: { x: 33, y: 54 }, toast: "46' #7 Thomas Simiyu · Assist Tackle" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Turnover',
        title: 'Breakdown Turnover Won',
        caption: '3. Jackal turnover auto-pairs opponent Turnover Conceded for clean team balance.',
        lineupCaption: '3. Still on #7, log Turnover Won — opponent Turnover Conceded auto-pairs.',
        startMs: 9_600,
        endMs: 14_800,
        actions: [
          {
            kind: 'metric',
            atMs: 11_800,
            eventType: 'turnover-won',
            label: 'Turnover Won',
            outcome: 'won',
            subType: 'breakdown',
            coord: { x: 33, y: 54 },
            prerequisiteOpponentEvent: {
              side: 'away',
              playerName: 'Felix Ojow',
              eventType: 'turnover-conceded',
              label: 'Turnover Conceded',
              outcome: 'ruck-lost',
            },
            toast: "46' #7 Thomas Simiyu · Turnover Won (auto-paired KCB loss)",
          },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Charge Dn',
        title: 'Box-Kick Charge Down',
        caption: '4. Lock jumps to smother the clearance kick right inside the opponent 22m.',
        lineupCaption: '4. Tap #4 Hillary Odhiambo in Forwards, then log Charge Down.',
        startMs: 14_800,
        endMs: 19_600,
        actions: [
          { kind: 'arm', atMs: 15_500, side: 'home', shirtNumber: 4, toast: 'Armed #4 Hillary Odhiambo (Lock)' },
          { kind: 'xy', atMs: 16_700, x: 40, y: 30, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Box-Kick Block', toast: 'LOC 40, 30 · Box-kick block' },
          { kind: 'metric', atMs: 18_000, eventType: 'charge-down', label: 'Charge Down', outcome: 'won', coord: { x: 40, y: 30 }, toast: "46' #4 Hillary Odhiambo · Charge Down!" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Knock-On',
        title: 'Forced Knock-On & Advantage',
        caption: '5. Pressure forces a spilling knock-on from KCB; referee plays advantage.',
        lineupCaption: '5. Switch to KCB Rugby, tap #14 Michael Wanjala, then log Knock On.',
        startMs: 19_600,
        endMs: 24_600,
        actions: [
          { kind: 'arm', atMs: 20_300, side: 'away', shirtNumber: 14, toast: 'Armed #14 Michael Wanjala (Wing)' },
          { kind: 'xy', atMs: 21_500, x: 28, y: 80, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Right Touch', toast: 'LOC 28, 80 · Forced knock-on' },
          {
            kind: 'metric',
            atMs: 22_800,
            eventType: 'knock-on',
            label: 'Knock On',
            outcome: 'lost',
            coord: { x: 28, y: 80 },
            autoChainedEvent: {
              side: 'home',
              playerName: 'Brian Tanga',
              eventType: 'advantage-gained',
              label: 'Advantage Gained',
              outcome: 'played-on',
            },
            toast: "46' #14 Michael Wanjala · Knock On → Kabras Advantage",
          },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Kick Exit',
        title: 'Clearance Kick to Touch',
        caption: '6. Fly-half relieves pressure with a deep touchfinder past halfway.',
        lineupCaption: '6. Switch back to Kabras, tap #10 Ntabeni Dukisa, then log Kick from Hand.',
        startMs: 24_600,
        endMs: 29_400,
        actions: [
          { kind: 'tab', atMs: 24_700, tab: 'attack' },
          { kind: 'arm', atMs: 25_400, side: 'home', shirtNumber: 10, toast: 'Armed #10 Ntabeni Dukisa (FH)' },
          { kind: 'xy', atMs: 26_600, x: 58, y: 92, trailKind: 'outlet', connectFromPrev: true, zoneLabel: 'Touchline Exit', toast: 'LOC 58, 92 · Exit to touch' },
          { kind: 'metric', atMs: 27_900, eventType: 'kick-from-hand', label: 'Kick from Hand', outcome: 'touch', subType: 'clearance', coord: { x: 58, y: 92 }, toast: "46' #10 Ntabeni Dukisa · Clearance to touch" },
        ],
      },
      {
        id: 7,
        shortLabel: '7. Step Out',
        title: 'Forced Into Touch',
        caption: '7. Final defensive effort pushes the counter-attacker over the touchline.',
        lineupCaption: '7. Log Step Out (Touch) for KCB #11 Jacob Ojee to close the stand.',
        startMs: 29_400,
        endMs: 34_000,
        actions: [
          { kind: 'tab', atMs: 29_500, tab: 'defense' },
          { kind: 'arm', atMs: 30_200, side: 'away', shirtNumber: 11, toast: 'Armed #11 Jacob Ojee (Wing)' },
          { kind: 'xy', atMs: 31_400, x: 24, y: 94, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Touchline Save', toast: 'LOC 24, 94 · Forced into touch' },
          { kind: 'metric', atMs: 32_600, eventType: 'step-out', label: 'Step Out (Touch)', outcome: 'lost', subType: 'forced-out', coord: { x: 24, y: 94 }, toast: "46' #11 Jacob Ojee · Forced into touch!" },
        ],
      },
    ],
  },
  {
    id: 'rugby-lineout',
    sport: 'rugby',
    label: 'Lineout, Maul & Try',
    shortLabel: 'Lineout',
    subtitle: 'Hooker throw, jumper win, lineout maul drive, 22m entry & rolling-maul Try',
    durationMs: 32_000,
    initialHomeScore: 7,
    initialAwayScore: 3,
    initialSide: 'home',
    initialShirt: 2,
    clockMinute: 58,
    baseLedger: [
      {
        id: 'rlo-seed-1',
        minute: 18,
        teamSide: 'home',
        playerName: 'Alfred Orege',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
      {
        id: 'rlo-seed-2',
        minute: 19,
        teamSide: 'home',
        playerName: 'Ntabeni Dukisa',
        eventType: 'conversion',
        label: 'Conversion',
        outcome: 'made',
        scoreDelta: 2,
      },
      {
        id: 'rlo-seed-3',
        minute: 31,
        teamSide: 'away',
        playerName: 'Darwin Mukidza',
        eventType: 'penalty-goal',
        label: 'Penalty Goal',
        outcome: 'made',
        scoreDelta: 3,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Throw',
        title: 'Hooker Lineout Throw',
        caption: '1. Set-Piece tab: log hooker throw accuracy and target zone (front/middle/back).',
        lineupCaption: '1. Tap #2 Eugene Sifuna in Forwards (1-8), then tap Lineout Throw.',
        startMs: 0,
        endMs: 5_200,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'setpiece' },
          { kind: 'arm', atMs: 800, side: 'home', shirtNumber: 2, toast: 'Armed #2 Eugene Sifuna (Hooker)' },
          { kind: 'xy', atMs: 2_000, x: 78, y: 10, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Opp 15m Touch', toast: 'LOC 78, 10 · 15m attacking lineout' },
          { kind: 'metric', atMs: 3_300, eventType: 'lineout-throw', label: 'Lineout Throw', outcome: 'accurate', subType: 'middle', coord: { x: 78, y: 10 }, toast: "58' #2 Eugene Sifuna · Lineout Throw (middle, accurate)" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Jumper',
        title: 'Lock Wins the Air',
        caption: '2. Credit the jumping lock cleanly with own-throw catch.',
        lineupCaption: '2. Tap #5 Brian Juma in Forwards (1-8), then tap Lineout Jumper.',
        startMs: 5_200,
        endMs: 10_400,
        actions: [
          { kind: 'arm', atMs: 5_900, side: 'home', shirtNumber: 5, toast: 'Armed #5 Brian Juma (Lock)' },
          { kind: 'xy', atMs: 7_100, x: 78, y: 20, trailKind: 'setpiece', connectFromPrev: true, zoneLabel: 'Middle Pod', toast: 'LOC 78, 20 · Middle jumper pod' },
          { kind: 'metric', atMs: 8_400, eventType: 'lineout-jumper', label: 'Lineout Jumper', outcome: 'won', subType: 'own-throw', coord: { x: 78, y: 20 }, toast: "58' #5 Brian Juma · Lineout Jumper (won)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Lineout',
        title: 'Set-Piece Lineout Won',
        caption: '3. Mark the team outcome as own-maul to link straight into the drive.',
        lineupCaption: '3. Keep #5 selected and tap Lineout to mark team outcome won.',
        startMs: 10_400,
        endMs: 15_600,
        actions: [
          { kind: 'metric', atMs: 12_500, eventType: 'lineout', label: 'Lineout', outcome: 'won', subType: 'own-maul', coord: { x: 78, y: 20 }, toast: "58' Kabras · Lineout won (own-maul)" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Maul Drive',
        title: 'Rolling Maul Formed',
        caption: '4. Switch to Ruck/Maul tab to capture forward pack momentum.',
        lineupCaption: '4. Switch to Ruck/Maul, tap #8 Jeanson Misoga, then log Maul.',
        startMs: 15_600,
        endMs: 21_000,
        actions: [
          { kind: 'tab', atMs: 15_700, tab: 'play' },
          { kind: 'arm', atMs: 16_400, side: 'home', shirtNumber: 8, toast: 'Armed #8 Jeanson Misoga (No. 8)' },
          { kind: 'xy', atMs: 17_600, x: 84, y: 22, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Driving Inside 5m', toast: 'LOC 84, 22 · Maul driving to 5m' },
          { kind: 'metric', atMs: 19_000, eventType: 'maul', label: 'Maul', outcome: 'won', coord: { x: 84, y: 22 }, toast: "58' #8 Jeanson Misoga · Maul (won, +8m)" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. 22m Entry',
        title: '5m Zone & Hooker Control',
        caption: '5. Tag the 22m entry before the hooker slides down at the tail.',
        lineupCaption: '5. Tap #2 Eugene Sifuna and log 22m Entry from the Attack tab.',
        startMs: 21_000,
        endMs: 26_200,
        actions: [
          { kind: 'tab', atMs: 21_100, tab: 'attack' },
          { kind: 'arm', atMs: 21_800, side: 'home', shirtNumber: 2, toast: 'Armed #2 Eugene Sifuna (Hooker)' },
          { kind: 'xy', atMs: 23_000, x: 89, y: 24, trailKind: 'pass', connectFromPrev: true, zoneLabel: '5m Try Line', toast: 'LOC 89, 24 · On the 5m line' },
          { kind: 'metric', atMs: 24_200, eventType: 'entry-22', label: '22m Entry', outcome: 'entered', coord: { x: 89, y: 24 }, showTryPrompt: true, toast: "58' #2 Eugene Sifuna · 22m Entry (maul)" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Maul Try',
        title: 'Lineout Maul Try!',
        caption: '6. Hooker dots down at the back of the maul — Try (+5) updates score to 12 - 3.',
        lineupCaption: '6. Resolve the Try banner — Hooker scores (+5) for 12 - 3!',
        startMs: 26_200,
        endMs: 32_000,
        actions: [
          { kind: 'xy', atMs: 27_400, x: 93, y: 24, trailKind: 'shot', connectFromPrev: true, zoneLabel: 'In-Goal Dot Down', toast: 'LOC 93, 24 · Maul Try line!' },
          {
            kind: 'resolve-try',
            atMs: 29_000,
            scorerSide: 'home',
            scorerName: 'Eugene Sifuna',
            addConversion: false,
            subType: 'lineout',
            coord: { x: 93, y: 24 },
            toast: 'MAUL TRY (12-3)! #2 Eugene Sifuna (lineout)',
          },
        ],
      },
    ],
  },
  {
    id: 'rugby-scrum',
    sport: 'rugby',
    label: 'Scrum, Penalty & Discipline',
    shortLabel: 'Scrum & Disc',
    subtitle: 'Scrum win, No. 8 pickup, penalty conceded/gain, yellow card sin-bin, penalty goal & sub',
    durationMs: 34_000,
    initialHomeScore: 12,
    initialAwayScore: 3,
    initialSide: 'home',
    initialShirt: 1,
    clockMinute: 72,
    baseLedger: [
      {
        id: 'rscr-seed-1',
        minute: 58,
        teamSide: 'home',
        playerName: 'Eugene Sifuna',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
      {
        id: 'rscr-seed-2',
        minute: 18,
        teamSide: 'home',
        playerName: 'Alfred Orege',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
      {
        id: 'rscr-seed-3',
        minute: 19,
        teamSide: 'home',
        playerName: 'Ntabeni Dukisa',
        eventType: 'conversion',
        label: 'Conversion',
        outcome: 'made',
        scoreDelta: 2,
      },
      {
        id: 'rscr-seed-4',
        minute: 31,
        teamSide: 'away',
        playerName: 'Darwin Mukidza',
        eventType: 'penalty-goal',
        label: 'Penalty Goal',
        outcome: 'made',
        scoreDelta: 3,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Scrum',
        title: 'Attacking Scrum Won',
        caption: '1. Set-Piece tab: log solid platform scrum win inside the attacking half.',
        lineupCaption: '1. Tap #1 Ephraim Oduor in Forwards (1-8), then log Scrum.',
        startMs: 0,
        endMs: 4_800,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'setpiece' },
          { kind: 'arm', atMs: 700, side: 'home', shirtNumber: 1, toast: 'Armed #1 Ephraim Oduor (Loosehead)' },
          { kind: 'xy', atMs: 1_900, x: 70, y: 48, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: 'Opp 22m Scrum', toast: 'LOC 70, 48 · Scrum mark' },
          { kind: 'metric', atMs: 3_100, eventType: 'scrum', label: 'Scrum', outcome: 'won', coord: { x: 70, y: 48 }, toast: "72' #1 Ephraim Oduor · Scrum (won)" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. No.8 Pick',
        title: 'No. 8 Pick-Up Blindside',
        caption: '2. Clean ball at the base lets the No. 8 detach and attack the blindside.',
        lineupCaption: '2. Tap #8 Jeanson Misoga, then log No. 8 Pick-Up.',
        startMs: 4_800,
        endMs: 9_600,
        actions: [
          { kind: 'arm', atMs: 5_500, side: 'home', shirtNumber: 8, toast: 'Armed #8 Jeanson Misoga (No. 8)' },
          { kind: 'xy', atMs: 6_700, x: 75, y: 36, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Blindside Channel', toast: 'LOC 75, 36 · Blindside break' },
          { kind: 'metric', atMs: 8_000, eventType: 'no8-pickup', label: 'No. 8 Pick-Up', outcome: 'gain', subType: 'blind', coord: { x: 75, y: 36 }, toast: "72' #8 Jeanson Misoga · No. 8 Pick-Up (blind, gain)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Penalty',
        title: 'Penalty Conceded Offside',
        caption: '3. Switch to KCB offender and log Penalty Conceded under Score/Disc.',
        lineupCaption: '3. Switch to KCB Rugby, tap #5 Emmanuel Silungi, then log Penalty Conceded.',
        startMs: 9_600,
        endMs: 14_600,
        actions: [
          { kind: 'tab', atMs: 9_700, tab: 'score' },
          { kind: 'arm', atMs: 10_400, side: 'away', shirtNumber: 5, toast: 'Armed #5 Emmanuel Silungi (Lock)' },
          { kind: 'xy', atMs: 11_600, x: 76, y: 42, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Offside Line', toast: 'LOC 76, 42 · Offside penalty' },
          { kind: 'metric', atMs: 12_900, eventType: 'penalty-conceded', label: 'Penalty Conceded', outcome: 'kick-at-goal', subType: 'offside', coord: { x: 76, y: 42 }, toast: "72' #5 Emmanuel Silungi · Penalty Conceded (offside)" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Pen Gain',
        title: 'Penalty Gain (Option: Points)',
        caption: '4. Record the attacking team decision to kick at goal for three points.',
        lineupCaption: '4. Switch to Kabras #10 Ntabeni Dukisa, then log Penalty Gain.',
        startMs: 14_600,
        endMs: 19_400,
        actions: [
          { kind: 'tab', atMs: 14_700, tab: 'attack' },
          { kind: 'arm', atMs: 15_400, side: 'home', shirtNumber: 10, toast: 'Armed #10 Ntabeni Dukisa (FH)' },
          { kind: 'metric', atMs: 17_200, eventType: 'penalty-gain', label: 'Penalty Gain', outcome: 'gained', subType: 'points', coord: { x: 76, y: 42 }, toast: "72' Kabras · Penalty Gain (kick for points)" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Sin Bin',
        title: 'Yellow Card (10m Sin Bin)',
        caption: '5. Repeated team infringements trigger a Yellow Card caution.',
        lineupCaption: '5. Tap KCB #5 Emmanuel Silungi, then log Yellow Card from Score/Disc.',
        startMs: 19_400,
        endMs: 24_200,
        actions: [
          { kind: 'tab', atMs: 19_500, tab: 'score' },
          { kind: 'arm', atMs: 20_200, side: 'away', shirtNumber: 5, toast: 'Armed #5 Emmanuel Silungi (Lock)' },
          { kind: 'metric', atMs: 21_900, eventType: 'yellow-card', label: 'Yellow Card', outcome: 'issued', subType: 'repeated', coord: { x: 76, y: 42 }, toast: "72' #5 Emmanuel Silungi · Yellow Card (10m Sin Bin)" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Pen Goal',
        title: 'Penalty Goal Made (+3)',
        caption: '6. Fly-half splits the posts to extend Kabras Sugar lead to 15 - 3.',
        lineupCaption: '6. Arm #10 Ntabeni Dukisa and log Penalty Goal (+3 → 15 - 3).',
        startMs: 24_200,
        endMs: 29_000,
        actions: [
          { kind: 'arm', atMs: 24_900, side: 'home', shirtNumber: 10, toast: 'Armed #10 Ntabeni Dukisa (FH)' },
          { kind: 'xy', atMs: 25_900, x: 76, y: 48, trailKind: 'shot', connectFromPrev: false, zoneLabel: 'Kicking Tee 30m', toast: 'LOC 76, 48 · Kick at goal' },
          { kind: 'metric', atMs: 27_100, eventType: 'penalty-goal', label: 'Penalty Goal', outcome: 'made', scoreDelta: 3, coord: { x: 76, y: 48 }, toast: "72' #10 Ntabeni Dukisa · Penalty Goal (+3 → 15-3)" },
        ],
      },
      {
        id: 7,
        shortLabel: '7. Sub',
        title: 'Tactical Bench Substitution',
        caption: '7. Bring fresh front-row legs on (#16 Teddy Akala) for the final eight minutes.',
        lineupCaption: '7. Tap #16 Teddy Akala on the Bench row, then log Substitution.',
        startMs: 29_000,
        endMs: 34_000,
        actions: [
          { kind: 'arm', atMs: 29_800, side: 'home', shirtNumber: 16, toast: 'Bench sub #16 Teddy Akala warming up' },
          { kind: 'metric', atMs: 31_600, eventType: 'sub', label: 'Substitution', outcome: 'tactical', toast: "72' Kabras · Sub #16 Teddy Akala ON for #1 Oduor" },
        ],
      },
    ],
  },
  {
    id: 'rugby-kicking',
    sport: 'rugby',
    label: '50-22 Kick Battle & Drop Goal',
    shortLabel: 'Kick Battle',
    subtitle: 'Box-kick, clean catch, kick-return carry, 50-22 kick, tackle break & +3 drop goal',
    durationMs: 32_000,
    initialHomeScore: 10,
    initialAwayScore: 10,
    initialSide: 'home',
    initialShirt: 9,
    clockMinute: 78,
    baseLedger: [
      {
        id: 'rkk-seed-1',
        minute: 66,
        teamSide: 'away',
        playerName: 'Darwin Mukidza',
        eventType: 'penalty-goal',
        label: 'Penalty Goal',
        outcome: 'made',
        scoreDelta: 3,
      },
      {
        id: 'rkk-seed-2',
        minute: 41,
        teamSide: 'home',
        playerName: 'Jone Kubu',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Box-Kick',
        title: 'Contestable Box-Kick',
        caption: '1. Scrum-half exits behind halfway with a high contestable box-kick.',
        lineupCaption: '1. Tap #9 Brian Tanga in Halfbacks, then log Kick from Hand (Attack).',
        startMs: 0,
        endMs: 5_000,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'attack' },
          { kind: 'arm', atMs: 800, side: 'home', shirtNumber: 9, toast: 'Armed #9 Brian Tanga (SH)' },
          { kind: 'xy', atMs: 2_000, x: 38, y: 44, trailKind: 'outlet', connectFromPrev: false, zoneLabel: 'Own 10m', toast: 'LOC 38, 44 · Box-kick exit' },
          { kind: 'metric', atMs: 3_300, eventType: 'kick-from-hand', label: 'Kick from Hand', outcome: 'lost', subType: 'box-kick', coord: { x: 38, y: 44 }, toast: "78' #9 Brian Tanga · Box-kick" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Catch',
        title: 'Fullback Clean Catch',
        caption: '2. Away fullback reads the flight early and claims a clean mark.',
        lineupCaption: '2. Switch to KCB Rugby, tap #15 Darwin Mukidza, then log Kick Reception.',
        startMs: 5_000,
        endMs: 10_000,
        actions: [
          { kind: 'arm', atMs: 5_700, side: 'away', shirtNumber: 15, toast: 'Armed #15 Darwin Mukidza (FB)' },
          { kind: 'xy', atMs: 6_900, x: 66, y: 52, trailKind: 'setpiece', connectFromPrev: true, zoneLabel: 'Backfield Catch', toast: 'LOC 66, 52 · Clean high ball' },
          { kind: 'metric', atMs: 8_200, eventType: 'kick-reception', label: 'Kick Reception', outcome: 'retained', subType: 'clean-catch', coord: { x: 66, y: 52 }, toast: "78' #15 Darwin Mukidza · Clean Catch" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Return',
        title: 'Kick-Return Carry',
        caption: '3. Counter-run gains metres back toward halfway before the reply kick.',
        lineupCaption: '3. Stay on KCB #15 Darwin Mukidza and tap Ball Carry.',
        startMs: 10_000,
        endMs: 15_000,
        actions: [
          { kind: 'xy', atMs: 11_300, x: 56, y: 40, trailKind: 'pass', connectFromPrev: true, zoneLabel: 'Kick Return', toast: 'LOC 56, 40 · 10m counter run' },
          { kind: 'metric', atMs: 12_900, eventType: 'ball-carry', label: 'Ball Carry', outcome: 'gain', subType: 'kick-return', coord: { x: 56, y: 40 }, toast: "78' #15 Darwin Mukidza · Kick-Return Carry" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. 50-22 Kick',
        title: 'Spiral 50-22 Into Touch!',
        caption: '4. Kabras fullback strikes from own half, bouncing out inside the 22m.',
        lineupCaption: '4. Switch to Kabras #15 Jone Kubu and log Kick from Hand (50-22).',
        startMs: 15_000,
        endMs: 20_600,
        actions: [
          { kind: 'arm', atMs: 15_700, side: 'home', shirtNumber: 15, toast: 'Armed #15 Jone Kubu (FB)' },
          { kind: 'xy', atMs: 16_900, x: 86, y: 8, trailKind: 'outlet', connectFromPrev: true, zoneLabel: 'Opp 22m Touch', toast: 'LOC 86, 8 · 50-22 touchfinder!' },
          { kind: 'metric', atMs: 18_400, eventType: 'kick-from-hand', label: 'Kick from Hand', outcome: 'touch', subType: '50-22', coord: { x: 86, y: 8 }, toast: "78' #15 Jone Kubu · 50-22 into touch!" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Tkl Break',
        title: 'Contested Take & Tackle Break',
        caption: '5. Attacking centre breaks the first tackler to set pocket position.',
        lineupCaption: '5. Tap #12 Walter Okoth in Backs (11-15), then log Tackle Break.',
        startMs: 20_600,
        endMs: 26_200,
        actions: [
          { kind: 'arm', atMs: 21_300, side: 'home', shirtNumber: 12, toast: 'Armed #12 Walter Okoth (CTR)' },
          { kind: 'xy', atMs: 22_500, x: 76, y: 48, trailKind: 'pass', connectFromPrev: false, zoneLabel: 'Goalposts Pocket', toast: 'LOC 76, 48 · Pocket set' },
          { kind: 'metric', atMs: 24_000, eventType: 'tackle-break', label: 'Tackle Break', outcome: 'won', coord: { x: 76, y: 48 }, toast: "78' #12 Walter Okoth · Tackle Break!" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Drop Goal',
        title: 'Match-Winning Drop Goal (+3)!',
        caption: '6. Switch to Score/Disc — Drop Goal splits the uprights for 13 - 10.',
        lineupCaption: '6. Switch to Score/Disc, tap #10 Ntabeni Dukisa, then log Drop Goal (+3).',
        startMs: 26_200,
        endMs: 32_000,
        actions: [
          { kind: 'tab', atMs: 26_300, tab: 'score' },
          { kind: 'arm', atMs: 27_000, side: 'home', shirtNumber: 10, toast: 'Armed #10 Ntabeni Dukisa (FH)' },
          { kind: 'xy', atMs: 28_200, x: 74, y: 50, trailKind: 'shot', connectFromPrev: true, zoneLabel: 'Drop-Goal Pocket', toast: 'LOC 74, 50 · Straight in front' },
          { kind: 'metric', atMs: 29_600, eventType: 'drop-goal', label: 'Drop Goal', outcome: 'made', scoreDelta: 3, coord: { x: 74, y: 50 }, toast: "78' #10 Ntabeni Dukisa · DROP GOAL! (13-10)" },
        ],
      },
    ],
  },
  {
    id: 'rugby-goal-line',
    sport: 'rugby',
    label: 'Goal-Line Stand, Held-Up & Red',
    shortLabel: 'Goal-Line',
    subtitle: 'Tap-and-go, handling error, held-up try, dropout retrieval, lost in tackle & red card',
    durationMs: 32_000,
    initialHomeScore: 14,
    initialAwayScore: 12,
    initialSide: 'away',
    initialShirt: 9,
    clockMinute: 79,
    baseLedger: [
      {
        id: 'rgl-seed-1',
        minute: 71,
        teamSide: 'away',
        playerName: 'Vincent Onyala',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
      {
        id: 'rgl-seed-2',
        minute: 52,
        teamSide: 'home',
        playerName: 'George Nyambua',
        eventType: 'try',
        label: 'Try',
        outcome: 'scored',
        scoreDelta: 5,
      },
    ],
    steps: [
      {
        id: 1,
        shortLabel: '1. Tap & Go',
        title: 'Quick 5m Tap Penalty',
        caption: '1. KCB turns down the posts for a quick tap inside the 5m line.',
        lineupCaption: '1. Switch to KCB #9 Samuel Asati, then log Penalty Gain (Attack).',
        startMs: 0,
        endMs: 5_000,
        actions: [
          { kind: 'tab', atMs: 100, tab: 'attack' },
          { kind: 'arm', atMs: 800, side: 'away', shirtNumber: 9, toast: 'Armed #9 Samuel Asati (SH)' },
          { kind: 'xy', atMs: 2_000, x: 11, y: 48, trailKind: 'setpiece', connectFromPrev: false, zoneLabel: '5m Tap Mark', toast: 'LOC 11, 48 · Quick 5m tap' },
          { kind: 'metric', atMs: 3_300, eventType: 'penalty-gain', label: 'Penalty Gain', outcome: 'gained', subType: 'tap-and-go', coord: { x: 11, y: 48 }, toast: "79' #9 Samuel Asati · Tap & Go" },
        ],
      },
      {
        id: 2,
        shortLabel: '2. Held Up',
        title: 'Try Held Up Over the Line',
        caption: '2. Kabras wraps underneath the carrier — log Score/Disc → Held Up.',
        lineupCaption: '2. Switch to Kabras #4 Hillary Odhiambo, then log Held Up (Score/Disc).',
        startMs: 5_000,
        endMs: 10_600,
        actions: [
          { kind: 'tab', atMs: 5_100, tab: 'score' },
          { kind: 'arm', atMs: 5_800, side: 'home', shirtNumber: 4, toast: 'Armed #4 Hillary Odhiambo (Lock)' },
          { kind: 'xy', atMs: 7_000, x: 4, y: 50, trailKind: 'defense', connectFromPrev: true, zoneLabel: 'In-Goal Save', toast: 'LOC 4, 50 · Held up!' },
          { kind: 'metric', atMs: 8_400, eventType: 'held-up', label: 'Held Up', outcome: 'goal-line-dropout', subType: 'defending', coord: { x: 4, y: 50 }, toast: "79' #4 Hillary Odhiambo · Held Up (goal-line dropout)" },
        ],
      },
      {
        id: 3,
        shortLabel: '3. Retrieval',
        title: 'Goal-Line Dropout Retrieval',
        caption: '3. Chaser taps back the dropout ball cleanly under Set-Piece.',
        lineupCaption: '3. Stay on Kabras, tap #14 Derrick Ashiundu, then log Restart Retrieval.',
        startMs: 10_600,
        endMs: 16_000,
        actions: [
          { kind: 'tab', atMs: 10_700, tab: 'setpiece' },
          { kind: 'arm', atMs: 11_400, side: 'home', shirtNumber: 14, toast: 'Armed #14 Derrick Ashiundu (Wing)' },
          { kind: 'xy', atMs: 12_600, x: 26, y: 34, trailKind: 'outlet', connectFromPrev: true, zoneLabel: '22m Chaser', toast: 'LOC 26, 34 · Dropout tap-back' },
          { kind: 'metric', atMs: 13_900, eventType: 'restart-retrieval', label: 'Restart Retrieval', outcome: 'won', subType: 'chaser', coord: { x: 26, y: 34 }, toast: "79' #14 Derrick Ashiundu · Restart Retrieval (won)" },
        ],
      },
      {
        id: 4,
        shortLabel: '4. Error',
        title: 'Handling Error & Lost in Tackle',
        caption: '4. Final-minute tension causes a spill and contact turnover.',
        lineupCaption: '4. Switch to Defense tab, log Handling Error then Lost in Tackle.',
        startMs: 16_000,
        endMs: 22_000,
        actions: [
          { kind: 'tab', atMs: 16_100, tab: 'defense' },
          { kind: 'arm', atMs: 16_800, side: 'away', shirtNumber: 12, toast: 'Armed #12 Bob Muhati (CTR)' },
          { kind: 'xy', atMs: 17_900, x: 28, y: 58, trailKind: 'defense', connectFromPrev: false, zoneLabel: 'Contact Spill', toast: 'LOC 28, 58 · Ball spilled' },
          { kind: 'metric', atMs: 19_100, eventType: 'handling-error', label: 'Handling Error', outcome: 'error', coord: { x: 28, y: 58 }, toast: "79' #12 Bob Muhati · Handling Error" },
          { kind: 'metric', atMs: 20_500, eventType: 'lost-in-tackle', label: 'Lost in Tackle', outcome: 'lost', coord: { x: 28, y: 58 }, toast: "79' #12 Bob Muhati · Lost in Tackle" },
        ],
      },
      {
        id: 5,
        shortLabel: '5. Red Card',
        title: 'High Contact Red Card',
        caption: '5. Record serious foul play cleanly under Score/Disc → Red Card.',
        lineupCaption: '5. Switch to Score/Disc, tap KCB #6 Elvis Olukusi, then log Red Card.',
        startMs: 22_000,
        endMs: 27_200,
        actions: [
          { kind: 'tab', atMs: 22_100, tab: 'score' },
          { kind: 'arm', atMs: 22_800, side: 'away', shirtNumber: 6, toast: 'Armed #6 Elvis Olukusi (Flanker)' },
          { kind: 'metric', atMs: 24_600, eventType: 'red-card', label: 'Red Card', subType: 'dangerous-tackle', coord: { x: 28, y: 58 }, toast: "79' #6 Elvis Olukusi · Red Card (dangerous tackle)" },
        ],
      },
      {
        id: 6,
        shortLabel: '6. Free Kick',
        title: 'Free Kick Seals the Win',
        caption: '6. Log the closing Free Kick Conceded before the full-time whistle.',
        lineupCaption: '6. Stay on KCB #6 and tap Free Kick Conceded to finish the demo.',
        startMs: 27_200,
        endMs: 32_000,
        actions: [
          { kind: 'metric', atMs: 29_200, eventType: 'free-kick-conceded', label: 'Free Kick Conceded', outcome: 'tap', subType: 'general', coord: { x: 28, y: 58 }, toast: "79' Kabras hold on 14-12 — Full-Time!" },
        ],
      },
    ],
  },
]

export function getDemoRoutePath(sport: EngineSportKind, viewMode: DemoViewMode): string {
  if (sport === 'rugby') return viewMode === 'lineup' ? '/demo/rugby-lineup' : '/demo/rugby-pitch'
  return viewMode === 'lineup' ? '/demo/football-lineup' : '/demo'
}

export function getGoalPromptAction(
  scenario: DemoScenario,
): Extract<DemoSubAction, { kind: 'resolve-goal' }> {
  for (const step of scenario.steps) {
    for (const act of step.actions) {
      if (act.kind === 'resolve-goal') return act
    }
  }
  return {
    kind: 'resolve-goal',
    atMs: 0,
    scorerSide: 'home',
    scorerName: 'Benson Omala',
    assistName: 'Austin Odhiambo',
    gkSide: 'away',
    gkName: 'Levis Opiyo',
    coord: { x: 88, y: 48 },
  }
}

export function getTryPromptAction(
  scenario: DemoScenario,
): Extract<DemoSubAction, { kind: 'resolve-try' }> {
  for (const step of scenario.steps) {
    for (const act of step.actions) {
      if (act.kind === 'resolve-try') return act
    }
  }
  return {
    kind: 'resolve-try',
    atMs: 0,
    scorerSide: 'home',
    scorerName: 'Alfred Orege',
    assistName: 'Bryceson Adaka',
    kickerName: 'Ntabeni Dukisa',
    addConversion: true,
    coord: { x: 93, y: 20 },
  }
}

export const DEFAULT_DEMO_DURATION_MS = 45_000

export const PASS_LIKE_EVENT_TYPES = new Set([
  'pass',
  'progressive-pass',
  'through-pass',
  'cross-left',
  'cross-right',
])

export function isInsideOpponentPenaltyBox(
  coord: { x: number; y: number } | null | undefined,
  attackingSide: 'home' | 'away',
): boolean {
  if (!coord) return false
  const inY = coord.y >= 23 && coord.y <= 77
  if (!inY) return false
  return attackingSide === 'home' ? coord.x >= 83 && coord.x <= 97 : coord.x >= 3 && coord.x <= 17
}

export function promotePreviousPassToKeyPass(
  ledger: DemoLedgerItem[],
  shootingTeamSide: 'home' | 'away',
): { ledger: DemoLedgerItem[]; promotedPlayerName: string | null; promotedFromLabel: string | null } {
  const next = ledger.slice()
  for (let i = 0; i < Math.min(next.length, 4); i++) {
    const item = next[i]
    if (item.teamSide !== shootingTeamSide) break
    if (item.eventType === 'shot-in-box' || item.eventType === 'shot-out-box') continue
    if (item.eventType === 'box-touch') continue
    if (PASS_LIKE_EVENT_TYPES.has(item.eventType)) {
      next[i] = {
        ...item,
        promotedFrom: item.eventType,
        eventType: 'key-pass',
        label: 'Key Pass',
        autoChained: true,
        badgeText: 'Auto Key Pass',
      }
      return {
        ledger: next,
        promotedPlayerName: item.playerName,
        promotedFromLabel: item.label,
      }
    }
    break
  }
  return { ledger: next, promotedPlayerName: null, promotedFromLabel: null }
}

export function scaleScenarioToDuration(
  scenario: DemoScenario,
  targetDurationMs: number = DEFAULT_DEMO_DURATION_MS,
): DemoScenario {
  if (scenario.durationMs === targetDurationMs || scenario.durationMs <= 0) return scenario
  const ratio = targetDurationMs / scenario.durationMs
  const scaledSteps: DemoStep[] = scenario.steps.map((step, idx) => {
    const startMs = idx === 0 ? 0 : Math.round(step.startMs * ratio)
    const endMs =
      idx === scenario.steps.length - 1 ? targetDurationMs : Math.round(step.endMs * ratio)
    const actions: DemoSubAction[] = step.actions.map((act) => ({
      ...act,
      atMs: Math.max(startMs, Math.min(endMs, Math.round(act.atMs * ratio))),
    }))
    return { ...step, startMs, endMs, actions }
  })
  return { ...scenario, durationMs: targetDurationMs, steps: scaledSteps }
}

export function getScenariosForSport(sport: EngineSportKind): DemoScenario[] {
  return DEMO_SCENARIOS.filter((s) => s.sport === sport).map((s) =>
    scaleScenarioToDuration(s, DEFAULT_DEMO_DURATION_MS),
  )
}

export function getScoreDeltaForEvent(
  sport: EngineSportKind,
  eventType: string,
  outcome?: string,
): number {
  if (sport === 'football') {
    if (eventType === 'goal' && outcome === 'scored') return 1
    return 0
  }
  if (eventType === 'try' && outcome === 'scored') return 5
  if ((eventType === 'conversion' || eventType === 'penalty-goal' || eventType === 'drop-goal') && outcome === 'made') {
    return eventType === 'conversion' ? 2 : 3
  }
  return 0
}

export function getStepForTime(scenario: DemoScenario, ms: number): DemoStep {
  for (let i = scenario.steps.length - 1; i >= 0; i--) {
    if (ms >= scenario.steps[i].startMs) return scenario.steps[i]
  }
  return scenario.steps[0]
}
