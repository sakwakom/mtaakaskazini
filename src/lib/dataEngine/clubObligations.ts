/**
 * clubObligations.ts
 * Pure domain logic for the 0% internal club obligations ledger (membership dues,
 * training kit fees, trip levies). Strictly internal bookkeeping — NO fundraising,
 * NO tokens, NO external escrow custody, and NO hard-blocking of match lineups.
 *
 * Playbook invariants enforced:
 * - L-3: Exact integer minor units only (no floats).
 * - R-03: Honest result objects ({ ok, error }).
 * - R-04 / R-50: Append-only entries + unique idempotency keys + compensating reversals.
 */

export type ObligationEntryType =
  | 'dues_assessed'
  | 'payment_recorded'
  | 'waiver_granted'
  | 'reversal'

export type ObligationStatus = 'open' | 'partial' | 'settled' | 'reversed'

export interface ObligationEntry {
  idempotencyKey: string
  obligationId: string
  teamId: string
  memberKey: string
  entryType: ObligationEntryType
  /** Positive integer minor units for assessments; negative integer minor units for payments/waivers/reversals. */
  amountMinor: number
  currency: string
  reversesKey?: string
  note?: string
  recordedAt: string
}

export interface ObligationSummary {
  obligationId: string
  totalAssessedMinor: number
  totalSettledMinor: number
  balanceDueMinor: number
  status: ObligationStatus
  hasOutstandingDues: boolean
}

export type ObligationPostResult =
  | { ok: true; applied: boolean; entry: ObligationEntry }
  | { ok: false; error: string }

export function assertValidMinorAmount(amount: number): { ok: true } | { ok: false; error: string } {
  if (!Number.isInteger(amount) || !Number.isSafeInteger(amount) || amount === 0) {
    return { ok: false, error: `Amount must be a non-zero safe integer in minor units; got ${amount}.` }
  }
  return { ok: true }
}

/**
 * Pure append-only posting step for internal club dues.
 * Replaying an existing `idempotencyKey` is a safe no-op returning `applied: false`.
 */
export function applyObligationEntry(
  history: readonly ObligationEntry[],
  input: Omit<ObligationEntry, 'recordedAt'> & { recordedAt?: string },
): ObligationPostResult {
  const key = String(input.idempotencyKey ?? '').trim()
  if (!key) return { ok: false, error: 'idempotencyKey is required.' }
  if (!String(input.obligationId ?? '').trim()) {
    return { ok: false, error: 'obligationId is required.' }
  }
  if (!String(input.teamId ?? '').trim() || !String(input.memberKey ?? '').trim()) {
    return { ok: false, error: 'teamId and memberKey are required.' }
  }
  const currency = String(input.currency ?? '').trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) {
    return { ok: false, error: 'Currency must be a 3-letter ISO code (e.g. KES).' }
  }
  const amtCheck = assertValidMinorAmount(input.amountMinor)
  if (!amtCheck.ok) return amtCheck

  const existing = history.find((e) => e.idempotencyKey === key)
  if (existing) {
    return { ok: true, applied: false, entry: existing }
  }

  if (input.entryType === 'dues_assessed' && input.amountMinor < 0) {
    return { ok: false, error: 'dues_assessed must use a positive integer amountMinor.' }
  }
  if (
    (input.entryType === 'payment_recorded' || input.entryType === 'waiver_granted') &&
    input.amountMinor > 0
  ) {
    return { ok: false, error: `${input.entryType} must use a negative integer amountMinor.` }
  }

  if (input.entryType === 'reversal') {
    if (!input.reversesKey) {
      return { ok: false, error: 'reversesKey is required for reversal entries.' }
    }
    const target = history.find((e) => e.idempotencyKey === input.reversesKey)
    if (!target) {
      return { ok: false, error: `Cannot reverse unknown entry: ${input.reversesKey}.` }
    }
    if (history.some((e) => e.reversesKey === input.reversesKey)) {
      return { ok: false, error: `Entry ${input.reversesKey} has already been reversed.` }
    }
    if (input.amountMinor !== -target.amountMinor) {
      return {
        ok: false,
        error: `Reversal amountMinor (${input.amountMinor}) must exactly negate target (${target.amountMinor}).`,
      }
    }
  }

  const entry: ObligationEntry = {
    idempotencyKey: key,
    obligationId: input.obligationId.trim(),
    teamId: input.teamId.trim(),
    memberKey: input.memberKey.trim(),
    entryType: input.entryType,
    amountMinor: input.amountMinor,
    currency,
    ...(input.reversesKey ? { reversesKey: input.reversesKey } : {}),
    ...(input.note ? { note: input.note.trim() } : {}),
    recordedAt: input.recordedAt ?? new Date().toISOString(),
  }

  return { ok: true, applied: true, entry }
}

/**
 * Computes the exact net summary of a single obligation from its append-only entries.
 * Soft badge only (`hasOutstandingDues`): never hard-blocks lineups or match play.
 */
export function summarizeObligation(
  obligationId: string,
  entries: readonly ObligationEntry[],
): ObligationSummary {
  const scoped = entries.filter((e) => e.obligationId === obligationId)
  const net = scoped.reduce((sum, e) => sum + e.amountMinor, 0)
  const reversedKeys = new Set(scoped.map((e) => e.reversesKey).filter(Boolean) as string[])
  const totalAssessed = scoped
    .filter((e) => e.entryType === 'dues_assessed' && !reversedKeys.has(e.idempotencyKey))
    .reduce((sum, e) => sum + e.amountMinor, 0)
  const totalSettled = scoped
    .filter(
      (e) =>
        (e.entryType === 'payment_recorded' || e.entryType === 'waiver_granted') &&
        !reversedKeys.has(e.idempotencyKey),
    )
    .reduce((sum, e) => sum + Math.abs(e.amountMinor), 0)

  const balanceDueMinor = Math.max(0, net)
  let status: ObligationStatus
  if (totalAssessed === 0 && balanceDueMinor === 0) {
    status = 'reversed'
  } else if (balanceDueMinor === 0) {
    status = 'settled'
  } else if (totalSettled > 0) {
    status = 'partial'
  } else {
    status = 'open'
  }

  return {
    obligationId,
    totalAssessedMinor: totalAssessed,
    totalSettledMinor: totalSettled,
    balanceDueMinor,
    status,
    hasOutstandingDues: balanceDueMinor > 0,
  }
}

/**
 * Computes member-level soft dues badge without blocking match participation.
 */
export function getMemberDuesBadge(
  entries: readonly ObligationEntry[],
  teamId: string,
  memberKey: string,
): { hasOutstandingDues: boolean; balanceDueMinor: number; canParticipate: true } {
  const balanceDueMinor = Math.max(
    0,
    entries
      .filter((e) => e.teamId === teamId && e.memberKey === memberKey)
      .reduce((sum, e) => sum + e.amountMinor, 0),
  )
  return {
    hasOutstandingDues: balanceDueMinor > 0,
    balanceDueMinor,
    // Architecture invariant: unpaid internal dues never hard-block lineups.
    canParticipate: true,
  }
}
