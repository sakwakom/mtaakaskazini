/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatByValue, defaultFormat } from '../lineupFormats'
import {
  MAX_SHIRT_NUMBER,
  MIN_SHIRT_NUMBER,
  isPlaceholderPlayerName,
  isValidShirtNumber,
} from './constants'
import { normalizePlayerName } from './normalizer'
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

  // Start with clean per-row errors so re-validation on edits clears resolved issues
  const clonedRows: ResolvedRow[] = rows.map((r) => ({
    ...r,
    candidates: [...(r.candidates ?? [])],
    warnings: [...(r.warnings ?? [])],
    errors: [],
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
  const seenApprovedCreateNames = new Map<string, number>()

  for (const r of clonedRows) {
    if (!r.selectedPlayerId && !r.approvedCreate) {
      const msg = `Row ${r.rowIndex} ("${r.rawName}") has an unresolved identity. Select a candidate or approve new player creation.`
      r.errors.push(msg)
      blockingErrors.push(msg)
    }

    if (r.approvedCreate) {
      if (isPlaceholderPlayerName(r.rawName)) {
        const msg = `Row ${r.rowIndex} ("${r.rawName}") cannot create a placeholder or blank squad player.`
        r.errors.push(msg)
        blockingErrors.push(msg)
      } else {
        const norm = normalizePlayerName(r.rawName)
        const prevRow = seenApprovedCreateNames.get(norm)
        if (prevRow != null) {
          const msg = `Duplicate new player name "${r.rawName}" approved for creation (already on row ${prevRow}).`
          r.errors.push(msg)
          blockingErrors.push(msg)
        } else {
          seenApprovedCreateNames.set(norm, r.rowIndex)
        }
      }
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

    if (r.shirtNumber != null && !isValidShirtNumber(r.shirtNumber)) {
      const msg = `Row ${r.rowIndex} ("${r.rawName}") has invalid shirt number "${r.shirtNumber}". Use a whole number from ${MIN_SHIRT_NUMBER} to ${MAX_SHIRT_NUMBER}.`
      r.errors.push(msg)
      blockingErrors.push(msg)
    } else if (needsShirt && r.shirtNumber == null) {
      const msg = `Row ${r.rowIndex} ("${r.rawName}") is missing a mandatory shirt number.`
      r.errors.push(msg)
      blockingErrors.push(msg)
    }

    if (
      r.shirtNumber != null &&
      isValidShirtNumber(r.shirtNumber) &&
      !rules.allowDuplicateShirtNumbers
    ) {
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

  // Goalkeeper row alignment check for formats with a dedicated GK slot
  const requiresGkSlot =
    format.gk || format.value.startsWith('football') || format.value === 'hockey'
  if (requiresGkSlot && starters.length > 0) {
    const gkStarters = starters
      .map((s, idx) => ({ row: s, idx }))
      .filter((x) => x.row.positionHint === 'GK')
    if (gkStarters.length > 1) {
      const msg = `Multiple starters are tagged as GK (${gkStarters.map((x) => x.row.rawName).join(', ')}). Only one starter can occupy the goalkeeper slot.`
      blockingErrors.push(msg)
    } else if (gkStarters.length === 1 && gkStarters[0].idx !== 0) {
      warnings.push(
        `Goalkeeper "${gkStarters[0].row.rawName}" is listed at starter #${gkStarters[0].idx + 1} instead of #1; it will be assigned to the goalkeeper slot on commit.`,
      )
    } else if (gkStarters.length === 0) {
      warnings.push(
        `No starter is explicitly tagged as GK; starter #1 ("${starters[0].rawName}") will be assigned to the goalkeeper slot.`,
      )
    }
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
