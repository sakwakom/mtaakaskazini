/**
 * Single source of truth for match-day importer numeric bounds, guards,
 * and shared placeholder detection across UI, API routes, collections, and CLI.
 */
export const MIN_SHIRT_NUMBER = 1
export const MAX_SHIRT_NUMBER = 200

export const MIN_EVENT_MINUTE = 1
export const MAX_EVENT_MINUTE = 150

export const MAX_IMPORT_RAW_INPUT_BYTES = 100_000
export const MAX_LINEUP_IMPORT_ROWS = 40
export const MAX_EVENTS_IMPORT_ROWS = 200

export function isValidShirtNumber(v: unknown): v is number {
  return (
    typeof v === 'number' &&
    Number.isInteger(v) &&
    v >= MIN_SHIRT_NUMBER &&
    v <= MAX_SHIRT_NUMBER
  )
}

export function isValidEventMinute(v: unknown): v is number {
  return (
    typeof v === 'number' &&
    Number.isInteger(v) &&
    v >= MIN_EVENT_MINUTE &&
    v <= MAX_EVENT_MINUTE
  )
}

const PLACEHOLDER_NAME_RE =
  /^(?:tbd|tba|unknown|unnamed|placeholder|player\s*\d*|trialist\s*\d*|sub\s*\d*|n\/a|-+|\?+)$/i

export function isPlaceholderPlayerName(raw: unknown): boolean {
  const s = String(raw ?? '').trim().replace(/\s+/g, ' ')
  if (!s || s.length < 2) return true
  return PLACEHOLDER_NAME_RE.test(s)
}
