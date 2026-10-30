/**
 * licences.ts
 * The coaching licences a coach can hold, with a TIER so that "highest licence" is exact. CAF and
 * UEFA licences are PARALLEL ladders of equivalent standard, not one ladder stacked on top of the
 * other: CAF D and UEFA C are tier 1 (grassroots), CAF C is tier 2, CAF B and UEFA B are tier 3,
 * CAF A and UEFA A are tier 4, CAF Pro and UEFA Pro are tier 5 (the highest qualification in
 * their confederation). Licences on the same tier are equal when working out the highest. "Other"
 * (a typed name) is tier 0, below every named licence. Tiers describe equivalent standards, not
 * that one confederation's licence is accepted for jobs under the other: that depends on agreements
 * between CAF, UEFA and FIFA. A licence is EXPIRED when it has an expiry date that is before today
 * (Nairobi). The highest licence of a coach is the highest-tier VALID one; if every licence has
 * expired the highest expired one is returned and marked expired. No imports, so collections, the
 * coaches table page and scripts can all use it. The stored values must match the options on the
 * Coaches collection (existing stored values never change).
 */
export type LicenceOption = {
  label: string
  value: string
  tier: number
  body: 'CAF' | 'UEFA' | ''
}

export const LICENCES: LicenceOption[] = [
  { label: 'CAF D', value: 'caf-d', tier: 1, body: 'CAF' },
  { label: 'UEFA C', value: 'uefa-c', tier: 1, body: 'UEFA' },
  { label: 'CAF C', value: 'caf-c', tier: 2, body: 'CAF' },
  { label: 'CAF B', value: 'caf-b', tier: 3, body: 'CAF' },
  { label: 'UEFA B', value: 'uefa-b', tier: 3, body: 'UEFA' },
  { label: 'CAF A', value: 'caf-a', tier: 4, body: 'CAF' },
  { label: 'UEFA A', value: 'uefa-a', tier: 4, body: 'UEFA' },
  { label: 'CAF Pro', value: 'caf-pro', tier: 5, body: 'CAF' },
  { label: 'UEFA Pro', value: 'uefa-pro', tier: 5, body: 'UEFA' },
  { label: 'Other (type the name)', value: 'other', tier: 0, body: '' },
]

export const TIER_LABEL: Record<number, string> = {
  1: 'Tier 1 (grassroots): CAF D or UEFA C',
  2: 'Tier 2 (development): CAF C',
  3: 'Tier 3 (intermediate): CAF B or UEFA B',
  4: 'Tier 4 (advanced): CAF A or UEFA A',
  5: 'Tier 5 (elite): CAF Pro or UEFA Pro',
  0: 'Other licences',
}

/** The tiers, highest first, for the licence level filter. */
export const TIERS = [5, 4, 3, 2, 1].map((t) => ({ tier: t, label: TIER_LABEL[t] }))

export const licenceTier = (v: unknown) => LICENCES.find((l) => l.value === v)?.tier ?? 0

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
const day = (v: unknown): string | null => {
  if (!v) return null
  const d = new Date(String(v))
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString('en-CA', { timeZone: 'Africa/Nairobi' })
}

export type HeldLicence = {
  licence: string
  other: string
  year: number | null
  expires: string | null
  expired: boolean
  tier: number
  label: string
}

/** The licences on a coach document, cleaned: valid ones first, then highest tier first. */
export function heldLicences(coach: any, asOf: string = today()): HeldLicence[] {
  const rows: any[] = Array.isArray(coach?.licences) ? coach.licences : []
  return rows
    .filter((r) => r && r.licence)
    .map((r) => {
      const expires = day(r.expiresOn)
      const known = LICENCES.find((l) => l.value === r.licence)
      const other = String(r.otherName ?? '').trim()
      return {
        licence: String(r.licence),
        other,
        year: typeof r.yearObtained === 'number' ? r.yearObtained : null,
        expires,
        expired: expires !== null && expires < asOf,
        tier: known?.tier ?? 0,
        label:
          r.licence === 'other' ? other || 'Other licence' : (known?.label ?? String(r.licence)),
      }
    })
    .sort(
      (a, b) =>
        Number(a.expired) - Number(b.expired) || b.tier - a.tier || a.label.localeCompare(b.label),
    )
}

/** The highest valid licence, or the highest expired one (marked expired) when none is valid. */
export function highestLicence(coach: any, asOf: string = today()): HeldLicence | null {
  return heldLicences(coach, asOf)[0] ?? null
}

/** All the licences held at the highest valid tier, e.g. CAF A and UEFA A, joined as "CAF A / UEFA A". */
export function topTierLabel(held: HeldLicence[]): string {
  const valid = held.filter((h) => !h.expired)
  if (!valid.length) return held[0]?.label ?? ''
  const top = valid[0].tier
  return valid
    .filter((h) => h.tier === top)
    .map((h) => h.label)
    .join(' / ')
}
