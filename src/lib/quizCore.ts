/**
 * quizCore.ts
 * Pure helpers shared by the whole quiz system (no database access):
 * period keys in Nairobi time (day, ISO week, month) and the ranking views, answer
 * normalising and grading (forgiving of case, accents, "the" and one typo), points with the
 * speed bonus, question shape helpers, slugs and invite codes, shuffling, prize line parsing
 * and display, phone and username validation.
 */
export const TZ = 'Africa/Nairobi'
export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'overall'
export const PERIODS: Period[] = ['daily', 'weekly', 'monthly', 'yearly', 'overall']
export const PERIOD_LABEL: Record<Period, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Year wrap',
  overall: 'Overall',
}

export const BASE_POINTS = 100
export const SPEED_BONUS = 50
export const GRACE_MS = 1500
export const MAX_Q_MS = 60_000

const pad = (n: number) => String(n).padStart(2, '0')

export function periodKeys(d: Date = new Date()) {
  const n = new Date(d.getTime() + 3 * 3600_000) // Nairobi is UTC+3 all year
  const y = n.getUTCFullYear()
  const m = n.getUTCMonth() + 1
  const day = n.getUTCDate()
  const t = new Date(Date.UTC(y, m - 1, day))
  const dow = t.getUTCDay() || 7
  t.setUTCDate(t.getUTCDate() + 4 - dow)
  const wy = t.getUTCFullYear()
  const wk = Math.ceil(((t.getTime() - Date.UTC(wy, 0, 1)) / 86400000 + 1) / 7)
  return {
    day: `${y}-${pad(m)}-${pad(day)}`,
    week: `${wy}-W${pad(wk)}`,
    month: `${y}-${pad(m)}`,
    year: `${y}`,
  }
}

export const keyOfPeriod = (p: Period, k = periodKeys()) =>
  p === 'daily'
    ? k.day
    : p === 'weekly'
      ? k.week
      : p === 'monthly'
        ? k.month
        : p === 'yearly'
          ? k.year
          : 'overall'

export function previousKey(p: Period): string {
  const k = periodKeys()
  if (p === 'daily') return periodKeys(new Date(Date.now() - 86400000)).day
  if (p === 'weekly') return periodKeys(new Date(Date.now() - 7 * 86400000)).week
  if (p === 'monthly') {
    const [y, m] = k.month.split('-').map(Number)
    return m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`
  }
  if (p === 'yearly') return String(Number(k.year) - 1)
  return 'overall'
}

export const RANK_VIEWS: { id: string; label: string; period: Period; prev: boolean }[] = [
  { id: 'today', label: 'Today', period: 'daily', prev: false },
  { id: 'yesterday', label: 'Yesterday', period: 'daily', prev: true },
  { id: 'week', label: 'This week', period: 'weekly', prev: false },
  { id: 'lastweek', label: 'Last week', period: 'weekly', prev: true },
  { id: 'month', label: 'This month', period: 'monthly', prev: false },
  { id: 'lastmonth', label: 'Last month', period: 'monthly', prev: true },
  { id: 'year', label: 'Year wrap', period: 'yearly', prev: false },
  { id: 'overall', label: 'Overall', period: 'overall', prev: false },
]

export function resolveView(id?: string) {
  const v = RANK_VIEWS.find((x) => x.id === id) ?? RANK_VIEWS[2]
  return { ...v, key: v.prev ? previousKey(v.period) : keyOfPeriod(v.period) }
}

// ── questions ──
export type QDoc = {
  prompt: string
  type: 'choice' | 'text'
  options?: { text: string }[] | null
  correctOption?: number | null
  acceptedAnswers?: string | null
  explanation?: string | null
  sourceLabel?: string | null
  sourceUrl?: string | null
}
export const optionTexts = (q: QDoc) => (q.options ?? []).map((o) => o.text)
export const answerLines = (q: QDoc) =>
  (q.acceptedAnswers ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
export const rightAnswerText = (q: QDoc) =>
  q.type === 'choice'
    ? (optionTexts(q)[(q.correctOption ?? 1) - 1] ?? '')
    : (answerLines(q)[0] ?? '')

const DEFAULT_STOPWORDS_RE = /\b(the|a|an|ya|wa|la|na|kwa|za|ni)\b/g

export const norm = (s: string, ignoreDefaultWords = true) => {
  const base = s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
  const stripped = ignoreDefaultWords ? base.replace(DEFAULT_STOPWORDS_RE, ' ') : base
  return stripped.replace(/\s+/g, ' ').trim()
}

function lev(a: string, b: string) {
  if (!a.length) return b.length
  if (!b.length) return a.length
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[b.length]
}

export function grade(
  q: QDoc,
  option: number | null,
  text: string,
  opts?: { ignoreDefaultWords?: boolean },
): boolean {
  if (q.type === 'choice') return option !== null && option === (q.correctOption ?? 0) - 1
  const ignoreDefault = opts?.ignoreDefaultWords !== false
  const n = norm(text, ignoreDefault)
  if (!n) return false
  return answerLines(q).some((a) => {
    const na = norm(a, ignoreDefault)
    return n === na || (na.length >= 6 && lev(n, na) <= 1)
  })
}

export function pointsFor(correct: boolean, timer: boolean, limitMs: number, ms: number) {
  if (!correct) return 0
  if (!timer) return BASE_POINTS
  return BASE_POINTS + Math.round(SPEED_BONUS * (Math.max(0, limitMs - ms) / limitMs))
}

// ── misc ──
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)

export function randomCode(len = 6) {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const a = new Uint32Array(len)
  crypto.getRandomValues(a)
  return Array.from(a, (x) => abc[x % abc.length]).join('')
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function shuffleOptions(options: string[], correct: number) {
  const right = options[correct]
  const out = shuffle(options)
  return { options: out, correctIndex: out.indexOf(right) }
}

export const fmtMs = (ms: number) => `${(ms / 1000).toFixed(1)}s`
export const kes = (n: number) => `KES ${Math.round(n).toLocaleString('en-KE')}`

export type GenQuestion = {
  prompt: string
  type: 'choice' | 'text'
  options: string[]
  correctIndex: number
  accepted: string[]
  explanation?: string
  sourceLabel?: string
  sourceUrl?: string
}

export const toQuizQuestions = (list: GenQuestion[]) =>
  list.map((q) => ({
    prompt: q.prompt,
    type: q.type,
    options: q.type === 'choice' ? q.options.map((text) => ({ text })) : [],
    correctOption: q.type === 'choice' ? q.correctIndex + 1 : undefined,
    acceptedAnswers: q.type === 'text' ? q.accepted.join('\n') : undefined,
    explanation: q.explanation,
    sourceLabel: q.sourceLabel,
    sourceUrl: q.sourceUrl,
  }))

// ── prizes ──
export type PrizeRow = { period: Period; place: number; amountKes?: number; gift?: string }

/** One prize per line: period:place:amount:gift  e.g.  weekly:1:5000   or   overall:1::Branded jersey */
export function parsePrizes(
  text: string,
): { ok: true; prizes: PrizeRow[] } | { ok: false; error: string } {
  const out: PrizeRow[] = []
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim()
    if (!l) continue
    const [p, pl, amt, ...g] = l.split(':').map((s) => s.trim())
    const period = (p || '').toLowerCase() as Period
    const place = Number(pl)
    const amount = amt ? Number(amt.replace(/,/g, '')) : undefined
    const gift = g.join(':').trim() || undefined
    if (!PERIODS.includes(period))
      return {
        ok: false,
        error: `Prize line ${i + 1}: start with daily, weekly, monthly or overall.`,
      }
    if (!Number.isInteger(place) || place < 1 || place > 10)
      return { ok: false, error: `Prize line ${i + 1}: place must be 1 to 10.` }
    if (amt && (Number.isNaN(amount) || (amount ?? 0) < 0))
      return { ok: false, error: `Prize line ${i + 1}: amount is not a number.` }
    if (!amount && !gift)
      return { ok: false, error: `Prize line ${i + 1}: add an amount or a gift.` }
    out.push({ period, place, amountKes: amount, gift })
  }
  if (out.length > 20) return { ok: false, error: 'Too many prize lines (max 20).' }
  return { ok: true, prizes: out }
}

export const ordinal = (n: number) =>
  `${n}${['th', 'st', 'nd', 'rd'][((n % 100) >> 3) ^ 1 && n % 10 < 4 ? n % 10 : 0]}`

export function prizeLines(prizes: PrizeRow[] | null | undefined) {
  return PERIODS.map((p) => {
    const rows = (prizes ?? []).filter((x) => x.period === p).sort((a, b) => a.place - b.place)
    if (!rows.length) return null
    return `${PERIOD_LABEL[p]}: ${rows.map((r) => `${ordinal(r.place)} ${[r.amountKes ? kes(r.amountKes) : '', r.gift ?? ''].filter(Boolean).join(' + ')}`).join(' · ')}`
  }).filter((x): x is string => !!x)
}

// ── people ──
export function normalizePhone(raw: string): string | null {
  let p = raw.replace(/[\s\-().]/g, '')
  if (/^0[17]\d{8}$/.test(p)) p = `+254${p.slice(1)}`
  else if (/^254[17]\d{8}$/.test(p)) p = `+${p}`
  else if (/^[17]\d{8}$/.test(p)) p = `+254${p}`
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null
}
export const maskPhone = (p: string) => (p.length > 6 ? `${p.slice(0, 4)}•••${p.slice(-3)}` : '•••')
export const USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/
export const NAME_RE = /^[\p{L}][\p{L}'\- ]{1,39}$/u
