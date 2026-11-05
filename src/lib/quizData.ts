/**
 * quizData.ts
 * Builds quiz questions from data the site already holds, with no AI: finished match results,
 * startup raises (which startup, which investor) and club gate reports. Optional period
 * (last N days). Question sets are shuffled, so every quiz is different.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { getPayloadClient } from './articles'
import { shuffle, shuffleOptions, type GenQuestion } from './quizCore'
import { roundOf, usd } from './raises'

export type DataFilter = { topic: 'sports' | 'startups' | 'mixed'; days: number; count: number }

const day = (t: any) =>
  new Date(t).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })
const others = (pool: string[], not: string[], n: number) =>
  shuffle([...new Set(pool)].filter((x) => !not.includes(x))).slice(0, n)

function choice(
  prompt: string,
  right: string,
  wrong: string[],
  explanation: string,
): GenQuestion | null {
  if (wrong.length < 2) return null
  const s = shuffleOptions([right, ...wrong], 0)
  return {
    prompt,
    type: 'choice',
    options: s.options,
    correctIndex: s.correctIndex,
    accepted: [],
    explanation,
    sourceLabel: 'Kaskazini Intel data',
  }
}

export async function generateFromData(
  f: DataFilter,
): Promise<{ ok: true; questions: GenQuestion[] } | { ok: false; error: string }> {
  const payload = await getPayloadClient()
  const since = f.days > 0 ? new Date(Date.now() - f.days * 86400000).toISOString() : null
  const pool: GenQuestion[] = []

  if (f.topic !== 'startups') {
    const where: any[] = [
      { status: { equals: 'finished' } },
      { homeScore: { exists: true } },
      { awayScore: { exists: true } },
      { hidden: { not_equals: true } },
    ]
    if (since) where.push({ kickoff: { greater_than: since } })
    const ms = (
      await payload.find({
        collection: 'matches',
        where: { and: where },
        sort: '-kickoff',
        limit: 150,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    for (const m of ms) {
      const h = m.homeScore as number,
        a = m.awayScore as number
      const right = h > a ? m.home : a > h ? m.away : 'It was a draw'
      const q = choice(
        `Who won ${m.home} v ${m.away} on ${day(m.kickoff)}?`,
        right,
        [m.home, m.away, 'It was a draw'].filter((x) => x !== right),
        `Final score: ${m.home} ${h}-${a} ${m.away}.`,
      )
      if (q) pool.push(q)
    }
    const gwhere: any = since ? { date: { greater_than: since } } : {}
    const gs = (
      await payload.find({
        collection: 'gate-reports',
        where: gwhere,
        sort: '-date',
        limit: 150,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const clubs = gs.map((g) => g.club as string)
    for (const g of gs) {
      const q = choice(
        `Which club reported a gate collection of KES ${Number(g.amount).toLocaleString('en-KE')} against ${g.opponent} on ${day(g.date)}?`,
        g.club,
        others(clubs, [g.club, g.opponent], 3),
        `${g.club} reported KES ${Number(g.amount).toLocaleString('en-KE')}.`,
      )
      if (q) pool.push(q)
    }
  }

  if (f.topic !== 'sports') {
    const where: any[] = [{ hidden: { not_equals: true } }]
    if (since) where.push({ date: { greater_than: since } })
    const rs = (
      await payload.find({
        collection: 'startup-raises',
        where: { and: where },
        sort: '-date',
        limit: 150,
        depth: 0,
        overrideAccess: true,
      })
    ).docs as any[]
    const names = rs.map((r) => r.startup as string)
    const investors = rs.flatMap((r) => (r.investors ?? []).map((i: any) => i.name as string))
    for (const r of rs) {
      const q1 = choice(
        `Which startup announced a ${roundOf(r.round).label} raise of ${usd(r.amount)} on ${day(r.date)}?`,
        r.startup,
        others(names, [r.startup], 3),
        `Source: ${r.sourceLabel}.`,
      )
      if (q1) pool.push(q1)
      const inv = (r.investors ?? []).map((i: any) => i.name as string)
      if (inv.length) {
        const q2 = choice(
          `Which of these invested in ${r.startup}'s ${roundOf(r.round).label} round?`,
          inv[0],
          others(investors, inv, 3),
          `Source: ${r.sourceLabel}.`,
        )
        if (q2) pool.push(q2)
      }
    }
  }

  const questions = shuffle(pool).slice(0, f.count)
  if (questions.length < 3)
    return {
      ok: false,
      error:
        'Not enough data in that period to build a quiz. Try a longer period or another topic.',
    }
  return { ok: true, questions }
}
