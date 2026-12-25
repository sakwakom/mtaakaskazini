/**
 * quizWebHelpers.ts
 * Pure SSRF-safety, URL validation, deterministic fallback MCQ extraction, and strict AI JSON
 * validation helpers for web-topic quiz generation (no DB or network access).
 */
import { norm, shuffle, shuffleOptions, type GenQuestion } from './quizCore'

export const ALLOWED_WEB_HOSTS = new Set<string>(['en.wikipedia.org', 'api.wikimedia.org'])

export interface WebSourceExtract {
  title: string
  url: string
  extract: string
}

const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\./,
  /^\[?::1\]?$/,
  /^\[?fc/i,
  /^\[?fd/i,
  /^\[?fe80:/i,
]

export function isSafeExternalUrl(
  raw: string,
  allowedHosts: ReadonlySet<string> = ALLOWED_WEB_HOSTS,
): boolean {
  try {
    const u = new URL(raw)
    if (u.protocol !== 'https:') return false
    if (u.username || u.password) return false
    if (u.port && u.port !== '443') return false
    const host = u.hostname.toLowerCase()
    if (!host || PRIVATE_HOST_PATTERNS.some((re) => re.test(host))) return false
    if (!allowedHosts.has(host)) return false
    return true
  } catch {
    return false
  }
}

export function sanitizeWebTopic(raw: string): string | null {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
  if (cleaned.length < 2) return null
  return cleaned
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function maskTitleInText(title: string, text: string): string {
  const baseTitle = title.replace(/\s*\([^)]*\)\s*$/, '').trim()
  let out = text
  if (baseTitle.length >= 3) {
    out = out.replace(new RegExp(escapeRegExp(baseTitle), 'gi'), '_____')
  }
  const fullClean = title.trim()
  if (fullClean.length >= 3 && fullClean.toLowerCase() !== baseTitle.toLowerCase()) {
    out = out.replace(new RegExp(escapeRegExp(fullClean), 'gi'), '_____')
  }
  return out.replace(/\s+/g, ' ').trim()
}

export function extractLeadSentence(extract: string): string | null {
  const clean = String(extract ?? '').replace(/\s+/g, ' ').trim()
  if (clean.length < 40) return null
  const match = clean.match(/^(.{35,240}?[.!?])(?:\s|$)/)
  const sent = (match ? match[1] : clean.slice(0, 220)).trim()
  if (sent.length < 30) return null
  return sent
}

/**
 * Builds verified, zero-hallucination MCQs directly from fetched web extracts when no AI API key
 * is configured. Every question cites the exact fetched source URL.
 */
export function buildDeterministicWebQuestions(
  sources: WebSourceExtract[],
  count: number,
): GenQuestion[] {
  const usable = sources.filter((s) => s.title.trim() && extractLeadSentence(s.extract))
  if (usable.length < 4) return []

  const allTitles = [...new Set(usable.map((s) => s.title.trim()))]
  const pool: GenQuestion[] = []

  for (const s of usable) {
    const lead = extractLeadSentence(s.extract)
    if (!lead) continue
    const masked = maskTitleInText(s.title, lead)
    if (masked.length < 25 || !masked.includes('_____')) {
      // Still safe to ask a clean definition clue only if entity isn't literally revealed
      if (norm(lead).includes(norm(s.title.replace(/\s*\([^)]*\)\s*$/, '')))) continue
    }
    const distractors = shuffle(allTitles.filter((t) => norm(t) !== norm(s.title))).slice(0, 3)
    if (distractors.length < 3) continue
    const sh = shuffleOptions([s.title.trim(), ...distractors], 0)
    pool.push({
      prompt: `Which subject matches this summary? "${masked.slice(0, 230)}"`,
      type: 'choice',
      options: sh.options,
      correctIndex: sh.correctIndex,
      accepted: [],
      explanation: `${s.title}: ${lead}`.slice(0, 280),
      sourceLabel: `Wikipedia: ${s.title}`,
      sourceUrl: isSafeExternalUrl(s.url) ? s.url : undefined,
    })
  }

  return shuffle(pool).slice(0, count)
}

export function parseWebAiQuestions(
  raw: string,
  sources: WebSourceExtract[],
  maxCount: number,
): GenQuestion[] {
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end <= start) return []

  let list: unknown
  try {
    list = JSON.parse(raw.slice(start, end + 1))
  } catch {
    return []
  }
  if (!Array.isArray(list)) return []

  const out: GenQuestion[] = []
  for (const rawItem of list) {
    if (!rawItem || typeof rawItem !== 'object') continue
    const it = rawItem as Record<string, unknown>
    const src = sources[Number(it.source)]
    const prompt = String(it.question ?? '').trim()
    if (!src || prompt.length < 10 || prompt.length > 300) continue

    const base = {
      prompt,
      explanation: String(it.explanation ?? '').trim().slice(0, 300) || undefined,
      sourceLabel: `Wikipedia: ${src.title}`,
      sourceUrl: isSafeExternalUrl(src.url) ? src.url : undefined,
    }

    if (it.type === 'choice' && Array.isArray(it.options)) {
      const opts = it.options.map((o) => String(o ?? '').trim()).filter(Boolean)
      const ai = Number(it.answerIndex)
      if (
        opts.length !== 4 ||
        new Set(opts.map((o) => o.toLowerCase())).size !== 4 ||
        opts.some((o) => o.length > 120)
      ) {
        continue
      }
      if (!Number.isInteger(ai) || ai < 0 || ai > 3) continue
      const sh = shuffleOptions(opts, ai)
      out.push({
        ...base,
        type: 'choice',
        options: sh.options,
        correctIndex: sh.correctIndex,
        accepted: [],
      })
    } else if (it.type === 'text') {
      const ans = String(it.answer ?? '').trim()
      if (!ans || ans.length > 60) continue
      const alts = Array.isArray(it.alternatives)
        ? it.alternatives
            .map((a) => String(a ?? '').trim())
            .filter(Boolean)
            .slice(0, 5)
        : []
      out.push({
        ...base,
        type: 'text',
        options: [],
        correctIndex: 0,
        accepted: [ans, ...alts],
      })
    }

    if (out.length >= maxCount) break
  }

  return out
}
