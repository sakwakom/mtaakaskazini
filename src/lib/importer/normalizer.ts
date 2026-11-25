import type { PlayerRole } from './types'

export function normalizePlayerName(raw: unknown): string {
  return String(raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

export function reversedNameVariants(normalized: string): string[] {
  const parts = normalized.split(' ').filter(Boolean)
  if (parts.length < 2) return [normalized]
  const reversed = [...parts].reverse().join(' ')
  const lastFirst = `${parts[parts.length - 1]} ${parts.slice(0, -1).join(' ')}`
  return Array.from(new Set([normalized, reversed, lastFirst]))
}

export function extractRoleTags(rawLine: string): {
  cleaned: string
  role: PlayerRole
  positionHint: 'GK' | null
} {
  let text = rawLine.trim()
  let role: PlayerRole = 'none'
  let positionHint: 'GK' | null = null

  if (/\((?:c|capt|captain)\)|\[c\]|\*$/i.test(text)) {
    role = 'captain'
    text = text.replace(/\((?:c|capt|captain)\)|\[c\]|\*+$/gi, ' ')
  } else if (/\((?:vc|vice[- ]?captain)\)|\[vc\]/i.test(text)) {
    role = 'vice-captain'
    text = text.replace(/\((?:vc|vice[- ]?captain)\)|\[vc\]/gi, ' ')
  }

  if (/\((?:gk|goalkeeper)\)|\[gk\]/i.test(text)) {
    positionHint = 'GK'
    text = text.replace(/\((?:gk|goalkeeper)\)|\[gk\]/gi, ' ')
  }

  // Strip trailing club/role notes in parentheses e.g. "(Tusker)"
  text = text
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return { cleaned: text, role, positionHint }
}

export function matchesInitialAndSurname(queryNorm: string, candidateNorm: string): boolean {
  const qParts = queryNorm.split(' ').filter(Boolean)
  const cParts = candidateNorm.split(' ').filter(Boolean)
  if (qParts.length !== 2 || cParts.length < 2) return false
  const [qFirst, qLast] = qParts
  if (qFirst.length !== 1) return false
  const cFirst = cParts[0]
  const cLast = cParts[cParts.length - 1]
  return cFirst.startsWith(qFirst) && cLast === qLast
}
