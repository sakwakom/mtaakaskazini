/**
 * polls.ts
 * Pure helpers for polls (no database access): the question and vote shapes, keys and slugs,
 * the poll state (upcoming, open, closed, hidden), who may see results, text normalising, and
 * tally() which counts the votes for a question. For open questions tally() groups answers
 * that differ only in capitals, accents or punctuation, hides answers the owner hid, and
 * merges variants listed as "variant = Name". Winners are every row with the top count.
 */
export type PollQuestion = {
  key: string
  prompt: string
  type: 'choice' | 'open'
  multi?: boolean | null
  maxChoices?: number | null
  options?: { key: string; text: string }[] | null
  hiddenAnswers?: string | null
  merges?: string | null
}
export type VoteRow = {
  voter: string
  questionKey: string
  optionKey?: string | null
  answer?: string | null
  answerNorm?: string | null
}
export type Row = { key: string; label: string; count: number; pct: number }
export type Tally = {
  key: string
  prompt: string
  type: 'choice' | 'open'
  respondents: number
  rows: Row[]
  winners: Row[]
}

export const newKey = () =>
  Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3)

export const pollSlug = (title: string) => {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
  return `${base || 'poll'}-${Math.random().toString(36).slice(2, 6)}`
}

export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const lines = (s?: string | null) =>
  (s ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

export type PollState = 'upcoming' | 'open' | 'closed' | 'hidden'
export function pollState(
  p: { status?: string | null; opensAt?: string | null; closesAt?: string | null },
  now = Date.now(),
): PollState {
  if (p.status === 'closed') return 'closed'
  if (p.status !== 'live') return 'hidden'
  if (p.opensAt && new Date(p.opensAt).getTime() > now) return 'upcoming'
  if (p.closesAt && new Date(p.closesAt).getTime() < now) return 'closed'
  return 'open'
}

export function canSeeResults(
  visibility: string | null | undefined,
  state: PollState,
  voted: boolean,
  manager: boolean,
) {
  if (manager || state === 'closed') return true
  const v = visibility ?? 'after-vote'
  return v === 'always' || (v === 'after-vote' && voted)
}

export function tally(q: PollQuestion, votes: VoteRow[]): Tally {
  const mine = votes.filter((v) => v.questionKey === q.key)
  const respondents = new Set(mine.map((v) => v.voter)).size
  let rows: Row[] = []

  if (q.type === 'choice') {
    const counts = new Map<string, number>()
    for (const v of mine)
      if (v.optionKey) counts.set(v.optionKey, (counts.get(v.optionKey) ?? 0) + 1)
    rows = (q.options ?? []).map((o) => ({
      key: o.key,
      label: o.text,
      count: counts.get(o.key) ?? 0,
      pct: 0,
    }))
    rows = rows
      .map((r, i) => ({ r, i }))
      .sort((a, b) => b.r.count - a.r.count || a.i - b.i)
      .map((x) => x.r)
  } else {
    const hidden = new Set(lines(q.hiddenAnswers).map(norm))
    const merge = new Map<string, string>()
    for (const l of lines(q.merges)) {
      const [a, ...b] = l.split('=')
      const to = b.join('=').trim()
      if (a && to) merge.set(norm(a), to)
    }
    const groups = new Map<string, { canon?: string; count: number; forms: Map<string, number> }>()
    for (const v of mine) {
      const raw = (v.answer ?? '').trim()
      const n = v.answerNorm || norm(raw)
      if (!n || hidden.has(n)) continue
      const to = merge.get(n)
      const gk = to ? norm(to) : n
      if (!gk || hidden.has(gk)) continue
      const g = groups.get(gk) ?? { count: 0, forms: new Map<string, number>() }
      g.count++
      if (to) g.canon = to
      g.forms.set(raw, (g.forms.get(raw) ?? 0) + 1)
      groups.set(gk, g)
    }
    rows = [...groups.entries()].map(([k, g]) => {
      const common = [...g.forms.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? k
      return { key: k, label: g.canon ?? common, count: g.count, pct: 0 }
    })
    rows.sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  }

  const denom = q.type === 'open' ? rows.reduce((s, r) => s + r.count, 0) : respondents
  rows = rows.map((r) => ({ ...r, pct: denom ? Math.round((r.count / denom) * 1000) / 10 : 0 }))
  const max = rows[0]?.count ?? 0
  return {
    key: q.key,
    prompt: q.prompt,
    type: q.type,
    respondents,
    rows,
    winners: max > 0 ? rows.filter((r) => r.count === max) : [],
  }
}

export const winnerText = (t: Tally) =>
  t.winners.length === 0
    ? 'No votes yet'
    : t.winners.length === 1
      ? `Winner: ${t.winners[0].label}`
      : `Joint winners: ${t.winners.map((w) => w.label).join(', ')}`
