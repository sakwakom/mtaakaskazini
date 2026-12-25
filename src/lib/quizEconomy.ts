/**
 * quizEconomy.ts
 * Pure rules for KI Points (append-only virtual currency), the 4 Sporcle-inspired
 * Quiz Helpers (strictly disabled in competitive modes), and Streak/Minefield Savers.
 */

export type QuizFormatMode = 'classic' | 'practice' | 'minefield' | 'forced-order'

export const QUIZ_FORMAT_LABEL: Record<QuizFormatMode, string> = {
  classic: 'Classic',
  practice: 'Practice (Untimed)',
  minefield: 'Minefield (1 miss ends)',
  'forced-order': 'Forced Order',
}

export type HelperKind = 'peek' | 'length' | 'eliminate' | 'reveal'

export const INITIAL_POINTS_GRANT = 100
export const DAILY_PLAY_POINTS = 10
export const PERFECT_QUIZ_BONUS = 20
export const STREAK_7_BONUS = 50
export const STREAK_SAVER_COST = 40
export const MINEFIELD_SAVER_COST = 25

export const HELPER_COST: Record<HelperKind, number> = {
  peek: 10,
  length: 10,
  eliminate: 15,
  reveal: 30,
}

export const HELPER_LABEL: Record<HelperKind, string> = {
  peek: 'First letter',
  length: 'Answer length',
  eliminate: '50/50 Remove wrong',
  reveal: 'Reveal answer',
}

export const HELPER_REASON: Record<HelperKind, LedgerReason> = {
  peek: 'helper-peek',
  length: 'helper-length',
  eliminate: 'helper-eliminate',
  reveal: 'helper-reveal',
}

export type LedgerReason =
  | 'initial-grant'
  | 'daily-play'
  | 'perfect-quiz'
  | 'streak-bonus'
  | 'helper-peek'
  | 'helper-length'
  | 'helper-eliminate'
  | 'helper-reveal'
  | 'streak-saver'
  | 'minefield-saver'
  | 'quest-reward'
  | 'admin-adjust'

/**
 * Helpers are strictly disabled in all competitive play (challenges, leagues, tournaments, 1v1).
 */
export function areHelpersAllowed(params: {
  challengeId?: number | string | null
  tournamentId?: number | string | null
}): boolean {
  return !params.challengeId && !params.tournamentId
}

export function canAfford(balance: number, cost: number): boolean {
  return Number.isFinite(balance) && Number.isFinite(cost) && cost >= 0 && balance >= cost
}

export function buildPeekHint(answer: string): string {
  const trimmed = String(answer ?? '').trim()
  if (!trimmed) return ''
  const words = trimmed.split(/\s+/)
  return words.map((w) => `${w[0]}${'_'.repeat(Math.max(0, w.length - 1))}`).join(' ')
}

export function buildLengthHint(answer: string): string {
  const trimmed = String(answer ?? '').trim()
  if (!trimmed) return ''
  const words = trimmed.split(/\s+/)
  const letters = trimmed.replace(/\s+/g, '').length
  return `${words.length} word${words.length === 1 ? '' : 's'} · ${letters} letter${letters === 1 ? '' : 's'}`
}

/**
 * Picks up to `maxRemove` wrong option indices to hide (always leaving the correct answer
 * and at least one wrong distractor visible).
 */
export function pickWrongIndicesToEliminate(
  optionCount: number,
  correctIndex: number,
  maxRemove = 2,
): number[] {
  if (optionCount <= 2) return []
  const wrong: number[] = []
  for (let i = 0; i < optionCount; i++) {
    if (i !== correctIndex) wrong.push(i)
  }
  const allowedRemove = Math.min(maxRemove, Math.max(0, optionCount - 2))
  return wrong.slice(0, allowedRemove)
}
