/**
 * matchCompleteness.ts
 * Single source of truth for match completeness & pre-publish QA checks across hooks, API, and UI.
 * Prevents stale client completeness badges and catches score-vs-events or unsourced raise drift.
 */

export type MatchCompletenessInput = {
  sportKind?: 'football' | 'rugby' | string | null
  status?: string | null
  homeScore?: number | null
  awayScore?: number | null
  homeLineupComplete?: boolean | null
  awayLineupComplete?: boolean | null
  events?: Array<{ type?: string | null; team?: string | null }> | null
}

export type CompletenessReport = {
  scorePresent: boolean
  lineupsComplete: boolean
  eventCount: number
  issues: string[]
  readyToPublish: boolean
}

export function computeMatchCompleteness(input: MatchCompletenessInput): CompletenessReport {
  const issues: string[] = []
  const scorePresent =
    typeof input.homeScore === 'number' &&
    Number.isFinite(input.homeScore) &&
    typeof input.awayScore === 'number' &&
    Number.isFinite(input.awayScore)

  const lineupsComplete = Boolean(input.homeLineupComplete) && Boolean(input.awayLineupComplete)
  const events = Array.isArray(input.events) ? input.events : []
  const isFinished = String(input.status ?? '').toLowerCase() === 'finished'

  if (isFinished && !scorePresent) {
    issues.push('Finished match is missing final score.')
  }
  if (isFinished && !lineupsComplete) {
    issues.push('One or both team sheets are still marked draft/incomplete.')
  }

  // Football goal/event sanity check (ignore own-goal flipping complexity unless blatant mismatch)
  if (scorePresent && input.sportKind !== 'rugby' && events.length > 0) {
    const goalEvents = events.filter(
      (e) => e.type === 'goal' || e.type === 'penalty' || e.type === 'own-goal',
    ).length
    const totalGoals = Number(input.homeScore) + Number(input.awayScore)
    if (goalEvents !== totalGoals) {
      issues.push(
        `Goal event count (${goalEvents}) does not match scoreboard total (${totalGoals}).`,
      )
    }
  }

  return {
    scorePresent,
    lineupsComplete,
    eventCount: events.length,
    issues,
    readyToPublish: scorePresent && issues.length === 0,
  }
}

export function auditStartupRaiseQa(raise: {
  startup?: string | null
  amount?: number | null
  hideAmount?: boolean | null
  sourceLabel?: string | null
  sourceUrl?: string | null
}): { ok: boolean; warnings: string[] } {
  const warnings: string[] = []
  if (!String(raise.startup ?? '').trim()) warnings.push('Missing startup name.')
  if (!String(raise.sourceLabel ?? '').trim()) warnings.push('Missing primary source label.')
  const url = String(raise.sourceUrl ?? '').trim()
  if (!url) {
    warnings.push('Missing primary source URL.')
  } else {
    try {
      const parsed = new URL(url)
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        warnings.push('Source URL must use http:// or https://.')
      }
    } catch {
      warnings.push('Source URL is malformed.')
    }
  }
  if (!raise.hideAmount && (!Number.isFinite(Number(raise.amount)) || Number(raise.amount) <= 0)) {
    warnings.push('Raise amount must be > 0 unless hideAmount is enabled.')
  }
  return { ok: warnings.length === 0, warnings }
}
