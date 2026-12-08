/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatByValue, defaultFormat } from '../lineupFormats'
import type { ResolvedRow } from './types'

export type CompetitionLineupRules = {
  shirtNumbersRequired: 'none' | 'starters-only' | 'all'
  allowDuplicateShirtNumbers: boolean
  requireCaptain: boolean
  minSubstitutes: number
  maxSubstitutes: number
}

export function extractCompetitionRules(
  comp: any,
  sportSlug: string,
): {
  format: ReturnType<typeof defaultFormat>
  rules: CompetitionLineupRules
} {
  const fmt = formatByValue(comp?.lineupFormat) ?? defaultFormat(sportSlug)
  const raw = comp?.lineupRules ?? {}
  const defaultShirts: CompetitionLineupRules['shirtNumbersRequired'] =
    fmt.value.startsWith('football') || fmt.value === 'hockey' ? 'starters-only' : 'none'

  return {
    format: fmt,
    rules: {
      shirtNumbersRequired: raw.shirtNumbersRequired ?? defaultShirts,
      allowDuplicateShirtNumbers: Boolean(raw.allowDuplicateShirtNumbers),
      requireCaptain: Boolean(raw.requireCaptain),
      minSubstitutes: typeof raw.minSubstitutes === 'number' ? raw.minSubstitutes : 1,
      maxSubstitutes: typeof raw.maxSubstitutes === 'number' ? raw.maxSubstitutes : fmt.maxSubs,
    },
  }
}

export function validateResolvedSheet(params: {
  rows: ResolvedRow[]
  comp: any
  sportSlug: string
  opposingPlayerIds?: Set<string>
}): {
  rows: ResolvedRow[]
  blockingErrors: string[]
  warnings: string[]
  canMarkComplete: boolean
} {
  const { rows, comp, sportSlug, opposingPlayerIds = new Set() } = params
  const { format, rules } = extractCompetitionRules(comp, sportSlug)
  const blockingErrors: string[] = []
  const warnings: string[] = []

  const clonedRows: ResolvedRow[] = rows.map((r) => ({
    ...r,
    candidates: [...(r.candidates ?? [])],
    warnings: [...(r.warnings ?? [])],
    errors: [...(r.errors ?? [])],
  }))

  const starters = clonedRows.filter((r) => r.section === 'starter')
  const subs = clonedRows.filter((r) => r.section === 'substitute')

  if (starters.length !== format.starters) {
    blockingErrors.push(
      `${format.label} requires exactly ${format.starters} starters, but ${starters.length} were provided.`,
    )
  }
  if (subs.length < rules.minSubstitutes) {
    blockingErrors.push(
      `At least ${rules.minSubstitutes} substitute(s) required, but ${subs.length} were provided.`,
    )
  }
  if (subs.length > rules.maxSubstitutes) {
    blockingErrors.push(
      `Maximum ${rules.maxSubstitutes} substitutes allowed, but ${subs.length} were provided.`,
    )
  }

  const seenPlayerIds = new Set<string>()
  const seenShirtNumbers = new Map<number, string>()

  for (const r of clonedRows) {
    if (!r.selectedPlayerId && !r.approvedCreate) {
      const msg = `Row ${r.rowIndex} ("${r.rawName}") has an unresolved identity. Select a candidate or approve new player creation.`
      r.errors.push(msg)
      blockingErrors.push(msg)
    }

    if (r.selectedPlayerId) {
      const pid = String(r.selectedPlayerId)
      if (seenPlayerIds.has(pid)) {
        const msg = `Duplicate player "${r.rawName}" appears more than once in this lineup.`
        r.errors.push(msg)
        blockingErrors.push(msg)
      }
      seenPlayerIds.add(pid)

      if (opposingPlayerIds.has(pid)) {
        const msg = `Player "${r.rawName}" is already assigned to the opposing team in this match.`
        r.errors.push(msg)
        blockingErrors.push(msg)
      }
    }

    const needsShirt =
      rules.shirtNumbersRequired === 'all' ||
      (rules.shirtNumbersRequired === 'starters-only' && r.section === 'starter')

    if (needsShirt && (r.shirtNumber == null || !Number.isInteger(r.shirtNumber))) {
      const msg = `Row ${r.rowIndex} ("${r.rawName}") is missing a mandatory shirt number.`
      r.errors.push(msg)
      blockingErrors.push(msg)
    }

    if (r.shirtNumber != null && !rules.allowDuplicateShirtNumbers) {
      const prevOwner = seenShirtNumbers.get(r.shirtNumber)
      if (prevOwner) {
        const msg = `Duplicate shirt #${r.shirtNumber} on "${r.rawName}" (already assigned to "${prevOwner}" in this lineup).`
        r.errors.push(msg)
        blockingErrors.push(msg)
      } else {
        seenShirtNumbers.set(r.shirtNumber, r.rawName)
      }
    }

    warnings.push(...r.warnings)
  }

  if (rules.requireCaptain && !clonedRows.some((r) => r.role === 'captain')) {
    warnings.push('No captain (C) was designated on this team sheet.')
  }

  return {
    rows: clonedRows,
    blockingErrors: Array.from(new Set(blockingErrors)),
    warnings: Array.from(new Set(warnings)),
    canMarkComplete: blockingErrors.length === 0,
  }
}
