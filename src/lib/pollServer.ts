/**
 * pollServer.ts
 * Server-only poll helpers: work out who is voting (a logged-in account, or the anonymous
 * browser cookie), check whether they already voted, and load the votes of a poll for tallying.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { cookies } from 'next/headers'
import { getPayloadClient } from './articles'
import type { VoteRow } from './polls'

export async function voterKey(user: any): Promise<string | null> {
  if (user) return `u:${user.id}`
  const t = (await cookies()).get('mk_voter')?.value
  return t && /^[\w-]{16,64}$/.test(t) ? `a:${t}` : null
}

export async function hasVoted(pollId: number, key: string): Promise<boolean> {
  const payload = await getPayloadClient()
  const n = await payload.count({
    collection: 'poll-votes',
    where: { and: [{ poll: { equals: pollId } }, { voter: { equals: key } }] },
    overrideAccess: true,
  })
  return n.totalDocs > 0
}

export async function getVotes(pollId: number): Promise<VoteRow[]> {
  const payload = await getPayloadClient()
  const res = await payload.find({
    collection: 'poll-votes',
    where: { poll: { equals: pollId } },
    limit: 50000,
    pagination: false,
    depth: 0,
    overrideAccess: true,
  })
  return (res.docs as any[]).map((v) => ({
    voter: v.voter,
    questionKey: v.questionKey,
    optionKey: v.optionKey,
    answer: v.answer,
    answerNorm: v.answerNorm,
  }))
}
