/* eslint-disable @typescript-eslint/no-explicit-any */
import type { RosterSlot } from '@/components/dataEngine/PitchCollector'

export const PREVIEW_AGENT_USER = {
  id: 9001,
  name: 'Preview Agent',
  email: 'preview@kaskazini.local',
  roles: ['agent', 'super-agent', 'editor', 'admin'],
  agentTier: 'enterprise' as const,
  verifiedAgent: true,
  creditBalance: 25,
}

export function isMockPreviewActive(payload: unknown): boolean {
  if (process.env.NODE_ENV === 'production') return false
  return Boolean((payload as any)?.__isAiStudioMock)
}

function buildFootballPreviewRoster(side: 'home' | 'away'): RosterSlot[] {
  const names =
    side === 'home'
      ? [
          { n: 'Kevin Omondi', num: 1, pos: 'GK', s: true },
          { n: 'Rooney Onyango', num: 2, pos: 'RB', s: true },
          { n: 'Sylvester Owino', num: 4, pos: 'CB', s: true },
          { n: 'Joshua Onyango', num: 5, pos: 'CB', s: true },
          { n: 'Geoffrey Ochieng', num: 3, pos: 'LB', s: true },
          { n: 'Ernest Wendo', num: 6, pos: 'MID', s: true },
          { n: 'Alpha Onyango', num: 8, pos: 'MID', s: true },
          { n: 'Austin Odhiambo', num: 10, pos: 'MID', s: true },
          { n: 'Shariff Musa', num: 7, pos: 'RW', s: true },
          { n: 'Benson Omala', num: 9, pos: 'S', s: true },
          { n: 'Boniface Muchiri', num: 11, pos: 'LW', s: true },
          { n: 'Gad Mathews', num: 16, pos: 'GK', s: false },
          { n: 'Chris Ochieng', num: 19, pos: 'S', s: false },
          { n: 'Enock Morrison', num: 14, pos: 'MID', s: false },
        ]
      : [
          { n: 'Levis Opiyo', num: 1, pos: 'GK', s: true },
          { n: 'Kaycie Odhiambo', num: 2, pos: 'RB', s: true },
          { n: 'Ken Owino', num: 4, pos: 'CB', s: true },
          { n: 'Randy Bakari', num: 5, pos: 'CB', s: true },
          { n: 'Lewis Bandi', num: 3, pos: 'LB', s: true },
          { n: 'Musa Oundo', num: 6, pos: 'MID', s: true },
          { n: 'Brian Yakhama', num: 8, pos: 'MID', s: true },
          { n: 'Victor Omune', num: 10, pos: 'MID', s: true },
          { n: 'Clifton Miheso', num: 7, pos: 'RW', s: true },
          { n: 'Arthur Gitego', num: 9, pos: 'S', s: true },
          { n: 'Maxwell Otieno', num: 11, pos: 'LW', s: true },
          { n: 'Humphrey Katasi', num: 18, pos: 'GK', s: false },
          { n: 'Beja Hassan', num: 15, pos: 'MID', s: false },
          { n: 'Ronald Sichenje', num: 20, pos: 'S', s: false },
        ]

  return names.map((p, idx) => ({
    slotId: `${side}-${idx + 1}`,
    name: p.n,
    shirtNumber: p.num,
    position: p.pos,
    isStarter: p.s,
  }))
}

function buildRugbyPreviewRoster(side: 'home' | 'away'): RosterSlot[] {
  const prefix = side === 'home' ? 'Kabras' : 'KCB'
  const starters = Array.from({ length: 15 }, (_, i) => ({
    slotId: `${side}-${i + 1}`,
    name: `${prefix} #${i + 1}`,
    shirtNumber: i + 1,
    position: i < 8 ? 'FWD' : i === 8 ? 'SH' : i === 9 ? 'FH' : 'BACK',
    isStarter: true,
  }))
  const bench = [16, 17].map((num, idx) => ({
    slotId: `${side}-${16 + idx}`,
    name: `${prefix} Sub #${num}`,
    shirtNumber: num,
    position: idx === 0 ? 'FWD' : 'BACK',
    isStarter: false,
  }))
  return [...starters, ...bench]
}

export function seedMockDataEngine(
  getStore: (slug: string) => any[],
  nextId: () => number,
): void {
  const existingMatches = getStore('agent-matches')
  if (existingMatches.length > 0) return

  const now = new Date().toISOString()
  const sportsStore = getStore('sports')
  if (sportsStore.length === 0) {
    sportsStore.push(
      { id: nextId(), name: 'Football', slug: 'football', createdAt: now, updatedAt: now },
      { id: nextId(), name: 'Rugby', slug: 'rugby', createdAt: now, updatedAt: now },
    )
  }
  const fbSportId = sportsStore.find((s) => /football/i.test(s.slug))?.id ?? 1
  const rbSportId = sportsStore.find((s) => /rugby/i.test(s.slug))?.id ?? 2

  const teamsStore = getStore('teams')
  if (teamsStore.length === 0) {
    teamsStore.push(
      { id: nextId(), name: 'Gor Mahia FC', sport: fbSportId, gender: 'men', createdAt: now, updatedAt: now },
      { id: nextId(), name: 'AFC Leopards', sport: fbSportId, gender: 'men', createdAt: now, updatedAt: now },
      { id: nextId(), name: 'Kabras Sugar RFC', sport: rbSportId, gender: 'men', createdAt: now, updatedAt: now },
      { id: nextId(), name: 'KCB Rugby', sport: rbSportId, gender: 'men', createdAt: now, updatedAt: now },
    )
  }

  const fbHomeRoster = buildFootballPreviewRoster('home')
  const fbAwayRoster = buildFootballPreviewRoster('away')
  const rbHomeRoster = buildRugbyPreviewRoster('home')
  const rbAwayRoster = buildRugbyPreviewRoster('away')

  const fbMatchId = 1
  const rbMatchId = 2

  existingMatches.push(
    {
      id: fbMatchId,
      label: 'Gor Mahia FC v AFC Leopards',
      sport: fbSportId,
      sportKind: 'football',
      homeName: 'Gor Mahia FC',
      awayName: 'AFC Leopards',
      kickoff: now,
      status: 'live',
      taggingState: 'tagging',
      currentMinute: 34,
      homeScore: 1,
      awayScore: 0,
      collectionMode: 'single-agent',
      liveSyncApproved: false,
      approvalStatus: 'draft',
      isSandbox: false,
      filmUrl: '',
      filmFormation: '4-2-3-1',
      filmNotes: '',
      homeAttackDirection1H: 'ltr',
      videoSegments: [
        { segmentId: 'seg-1', label: '1st Half', period: '1H', clockStartSec: 0, videoOffsetSec: 0 },
      ],
      homeRoster: fbHomeRoster,
      awayRoster: fbAwayRoster,
      createdBy: PREVIEW_AGENT_USER.id,
      assignedAgents: [PREVIEW_AGENT_USER.id],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: rbMatchId,
      label: 'Kabras Sugar RFC v KCB Rugby',
      sport: rbSportId,
      sportKind: 'rugby',
      homeName: 'Kabras Sugar RFC',
      awayName: 'KCB Rugby',
      kickoff: now,
      status: 'halftime',
      taggingState: 'tagging',
      currentMinute: 40,
      homeScore: 7,
      awayScore: 0,
      collectionMode: 'single-agent',
      liveSyncApproved: false,
      approvalStatus: 'draft',
      isSandbox: false,
      filmUrl: '',
      filmFormation: '15s-standard',
      filmNotes: '',
      homeAttackDirection1H: 'ltr',
      videoSegments: [
        { segmentId: 'seg-r1', label: '1st Half', period: '1H', clockStartSec: 0, videoOffsetSec: 0 },
      ],
      homeRoster: rbHomeRoster,
      awayRoster: rbAwayRoster,
      createdBy: PREVIEW_AGENT_USER.id,
      assignedAgents: [PREVIEW_AGENT_USER.id],
      createdAt: now,
      updatedAt: now,
    },
  )

  const ledgerStore = getStore('match-event-ledger')
  const fbShotUuid = 'preview-fb-shot-1'
  const fbEvents = [
    {
      eventUuid: 'preview-fb-pass-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'home',
      playerSlot: fbHomeRoster[6].slotId,
      playerName: fbHomeRoster[6].name,
      category: 'distribution',
      eventType: 'pass',
      outcome: 'complete',
      minute: 4,
      second: 12,
      period: '1H',
      pitchX: 44,
      pitchY: 52,
      endX: 62,
      endY: 36,
      videoStartMs: 252_000,
      videoEndMs: 255_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-fb-prog-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'home',
      playerSlot: fbHomeRoster[7].slotId,
      playerName: fbHomeRoster[7].name,
      category: 'distribution',
      eventType: 'progressive-pass',
      outcome: 'complete',
      minute: 11,
      second: 40,
      period: '1H',
      pitchX: 62,
      pitchY: 36,
      endX: 82,
      endY: 28,
      videoStartMs: 700_000,
      videoEndMs: 703_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: fbShotUuid,
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'home',
      playerSlot: fbHomeRoster[9].slotId,
      playerName: fbHomeRoster[9].name,
      category: 'shot',
      eventType: 'shot-in-box',
      outcome: 'on-target',
      subType: 'open-play',
      minute: 12,
      second: 5,
      period: '1H',
      pitchX: 88,
      pitchY: 44,
      xgValue: 0.32,
      videoStartMs: 725_000,
      videoEndMs: 729_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-fb-gk-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'away',
      playerSlot: fbAwayRoster[0].slotId,
      playerName: fbAwayRoster[0].name,
      category: 'gk',
      eventType: 'gk-save',
      outcome: 'conceded',
      subType: 'normal',
      minute: 12,
      second: 6,
      period: '1H',
      linkedEventUuid: fbShotUuid,
      videoStartMs: 726_000,
      videoEndMs: 729_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-fb-goal-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'home',
      playerSlot: fbHomeRoster[9].slotId,
      playerName: fbHomeRoster[9].name,
      secondaryPlayerSlot: fbHomeRoster[7].slotId,
      secondaryPlayerName: fbHomeRoster[7].name,
      category: 'goal',
      eventType: 'goal',
      outcome: 'scored',
      subType: 'open-play',
      minute: 12,
      second: 7,
      period: '1H',
      pitchX: 90,
      pitchY: 48,
      linkedEventUuid: fbShotUuid,
      videoStartMs: 727_000,
      videoEndMs: 731_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-fb-tackle-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'away',
      playerSlot: fbAwayRoster[5].slotId,
      playerName: fbAwayRoster[5].name,
      category: 'defense',
      eventType: 'tackle',
      outcome: 'won',
      minute: 21,
      second: 18,
      period: '1H',
      pitchX: 35,
      pitchY: 60,
      videoStartMs: 1_278_000,
      videoEndMs: 1_281_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-fb-unassigned-1',
      agentMatch: fbMatchId,
      sportKind: 'football',
      teamSide: 'home',
      category: 'defense',
      eventType: 'ball-recovery',
      outcome: 'won',
      minute: 29,
      second: 4,
      period: '1H',
      pitchX: 54,
      pitchY: 48,
      videoStartMs: 1_744_000,
      videoEndMs: 1_747_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
  ]

  const rbEvents = [
    {
      eventUuid: 'preview-rb-carry-1',
      agentMatch: rbMatchId,
      sportKind: 'rugby',
      teamSide: 'home',
      playerSlot: rbHomeRoster[7].slotId,
      playerName: rbHomeRoster[7].name,
      category: 'rugby-attack',
      eventType: 'ball-carry',
      outcome: 'gain-line',
      minute: 8,
      second: 15,
      period: '1H',
      videoStartMs: 495_000,
      videoEndMs: 499_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-rb-lb-1',
      agentMatch: rbMatchId,
      sportKind: 'rugby',
      teamSide: 'home',
      playerSlot: rbHomeRoster[9].slotId,
      playerName: rbHomeRoster[9].name,
      category: 'rugby-attack',
      eventType: 'line-break',
      outcome: 'clean',
      minute: 14,
      second: 30,
      period: '1H',
      videoStartMs: 870_000,
      videoEndMs: 874_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-rb-try-1',
      agentMatch: rbMatchId,
      sportKind: 'rugby',
      teamSide: 'home',
      playerSlot: rbHomeRoster[13].slotId,
      playerName: rbHomeRoster[13].name,
      category: 'rugby-score',
      eventType: 'try',
      outcome: 'scored',
      minute: 15,
      second: 0,
      period: '1H',
      videoStartMs: 900_000,
      videoEndMs: 905_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
    {
      eventUuid: 'preview-rb-conv-1',
      agentMatch: rbMatchId,
      sportKind: 'rugby',
      teamSide: 'home',
      playerSlot: rbHomeRoster[9].slotId,
      playerName: rbHomeRoster[9].name,
      category: 'rugby-score',
      eventType: 'conversion',
      outcome: 'scored',
      minute: 16,
      second: 0,
      period: '1H',
      videoStartMs: 960_000,
      videoEndMs: 964_000,
      source: 'manual',
      verificationStatus: 'verified',
      ledgerStatus: 'resolved',
      recordedAt: now,
    },
  ]

  let seq = 1
  for (const ev of [...fbEvents, ...rbEvents]) {
    ledgerStore.push({
      id: nextId(),
      seq: seq++,
      recordedBy: PREVIEW_AGENT_USER.id,
      ...ev,
      createdAt: now,
      updatedAt: now,
    })
  }
}
