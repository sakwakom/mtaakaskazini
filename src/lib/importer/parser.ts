import { MAX_SHIRT_NUMBER, MIN_SHIRT_NUMBER } from './constants'
import { extractRoleTags, normalizePlayerName } from './normalizer'
import type { ParsedSheetRow } from './types'

const SUB_HEADER_RE =
  /^(?:substitutes?|subs?|replacements?|reserves?|bench|bomb\s*squad|finishers?)\b[:\s-]*/i
const STARTER_HEADER_RE =
  /^(?:starting\s*(?:xi|xv|11|15|7|5|lineup)?|first\s*(?:xi|xv)|lineup)\b[:\s-]*/i
const GK_PREFIX_RE = /^(?:gk|goalkeeper)\s*[:\-]\s*(.+)$/i
const NOISE_LINE_RE =
  /^(?:tech(?:nical)?\s*bench|coach|head\s*coach|assistant\s*coach|team\s*manager|physio|doctor|vs\b|kickoff|venue|stadium)/i

export function parseRawTeamSheet(rawText: string, starterCount = 11): ParsedSheetRow[] {
  const lines = String(rawText ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const rows: ParsedSheetRow[] = []
  let section: 'starter' | 'substitute' = 'starter'

  for (const line of lines) {
    if (NOISE_LINE_RE.test(line)) continue

    if (STARTER_HEADER_RE.test(line)) {
      section = 'starter'
      const rest = line.replace(STARTER_HEADER_RE, '').trim()
      if (!rest) continue
    }

    if (SUB_HEADER_RE.test(line)) {
      section = 'substitute'
      const rest = line.replace(SUB_HEADER_RE, '').trim()
      if (!rest) continue
      const inlineItems = rest.includes(',')
        ? rest.split(',')
        : rest.includes('\u2022')
          ? rest.split('\u2022')
          : rest.split(/\s*-\s*/).length >= 3
            ? rest.split(/\s*-\s*/)
            : [rest]

      for (const item of inlineItems) {
        const parsed = parseSingleEntry(item, section, rows.length + 1)
        if (parsed) rows.push(parsed)
      }
      continue
    }

    if (section === 'substitute' && (line.includes(',') || line.includes('\u2022'))) {
      for (const item of line.split(/[,\u2022]/)) {
        const parsed = parseSingleEntry(item, section, rows.length + 1)
        if (parsed) rows.push(parsed)
      }
      continue
    }

    const effectiveSection =
      section === 'starter' && rows.filter((r) => r.section === 'starter').length >= starterCount
        ? 'substitute'
        : section

    const parsed = parseSingleEntry(line, effectiveSection, rows.length + 1)
    if (parsed) rows.push(parsed)
  }

  // In 11-a-side football, GK is listed first unless another starter has an explicit GK tag
  const starters = rows.filter((r) => r.section === 'starter')
  if (starterCount === 11 && starters.length > 0 && !starters.some((r) => r.positionHint === 'GK')) {
    starters[0].positionHint = 'GK'
  }

  return rows
}

function parseSingleEntry(
  rawLine: string,
  section: 'starter' | 'substitute',
  rowIndex: number,
): ParsedSheetRow | null {
  let trimmed = rawLine.trim()
  if (!trimmed) return null

  let explicitGk = false
  const gkPrefix = trimmed.match(GK_PREFIX_RE)
  if (gkPrefix) {
    explicitGk = true
    trimmed = gkPrefix[1].trim()
  }

  const { cleaned, role, positionHint } = extractRoleTags(trimmed)
  if (!cleaned) return null

  let shirtNumber: number | null = null
  let namePart = cleaned

  const leadingNum = namePart.match(/^#?(\d{1,3})[.):\-\s]+(.+)$/)
  const trailingNum = !leadingNum ? namePart.match(/^(.+?)\s+#?(\d{1,3})$/) : null

  if (leadingNum) {
    const n = Number(leadingNum[1])
    if (Number.isInteger(n) && n >= MIN_SHIRT_NUMBER && n <= MAX_SHIRT_NUMBER) {
      shirtNumber = n
      namePart = leadingNum[2].trim()
    }
  } else if (trailingNum) {
    const n = Number(trailingNum[2])
    if (Number.isInteger(n) && n >= MIN_SHIRT_NUMBER && n <= MAX_SHIRT_NUMBER) {
      shirtNumber = n
      namePart = trailingNum[1].trim()
    }
  }

  const displayRawName =
    namePart === namePart.toUpperCase()
      ? namePart.toLowerCase().replace(/(?:^|\s|['-])([a-z])/g, (m) => m.toUpperCase())
      : namePart

  const normalizedName = normalizePlayerName(displayRawName)
  if (!normalizedName) return null

  return {
    rowIndex,
    section,
    rawLine: rawLine.trim(),
    rawName: displayRawName,
    normalizedName,
    shirtNumber,
    role,
    positionHint: explicitGk ? 'GK' : positionHint,
  }
}
