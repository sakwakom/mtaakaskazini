/**
 * quiz/groups/[id]/page.tsx
 * One group (members only): members, the invite code, its challenges, a form for the owner
 * to start a challenge on an open quiz with an optional friendly stake, and a Leave button.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { requirePlayer, sameId } from '@/lib/quizAccess'
import { createChallenge, leaveGroup } from '../../actions-groups'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const r = await requirePlayer()
  if (!r.ok) notFound()
  const payload = await getPayloadClient()
  const g: any = await payload
    .findByID({ collection: 'quiz-groups', id: Number(id), depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!g || !(g.members ?? []).some((m: any) => sameId(m, r.player.id))) notFound()
  const owner = sameId(g.owner, r.player.id)

  const [challenges, quizzes] = await Promise.all([
    payload.find({
      collection: 'quiz-challenges',
      where: { groups: { equals: g.id } },
      sort: '-createdAt',
      limit: 30,
      depth: 1,
      overrideAccess: true,
    }),
    owner
      ? payload.find({
          collection: 'quizzes',
          where: {
            and: [
              { status: { equals: 'live' } },
              { or: [{ visibility: { equals: 'public' } }, { owner: { equals: r.user.id } }] },
            ],
          },
          sort: '-createdAt',
          limit: 200,
          depth: 0,
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] as any[] }),
  ])
  const back = `/quiz/groups/${g.id}`

  return (
    <div className="mx-auto max-w-2xl py-10">
      <p className="kicker">Group</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">{g.name}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      <p className="kicker mb-1">Invite code (share it with friends)</p>
      <p className="headline mb-6 text-4xl tracking-widest">{g.inviteCode}</p>

      <h2 className="kicker mb-2 border-b border-ink pb-1">Members ({(g.members ?? []).length})</h2>
      <p className="mb-6 text-sm">{(g.members ?? []).map((m: any) => m.username).join(', ')}</p>

      <h2 className="kicker mb-2 border-b border-ink pb-1">Challenges</h2>
      <ul className="mb-6">
        {(challenges.docs as any[]).map((c) => (
          <li key={c.id} className="border-b border-rule py-2">
            <Link href={`/quiz/challenge/${c.id}`} className="underline">
              {typeof c.quiz === 'object' && c.quiz ? c.quiz.title : 'Quiz'}
            </Link>
            <span className="kicker ml-2 text-neutral-500">
              {c.status}
              {c.stakeKes ? ` · stake KES ${c.stakeKes}` : ''}
            </span>
          </li>
        ))}
        {(challenges.docs as any[]).length === 0 && (
          <li className="kicker text-neutral-500">No challenges yet.</li>
        )}
      </ul>

      {owner && (
        <form action={createChallenge} className="mb-8 border border-ink p-4">
          <input type="hidden" name="groupId" value={g.id} />
          <input type="hidden" name="back" value={back} />
          <h2 className="kicker mb-2">Start a challenge</h2>
          <select name="quizId" required className="mb-2 w-full border border-ink p-2">
            <option value="">Choose a quiz</option>
            {(quizzes.docs as any[]).map((q) => (
              <option key={q.id} value={q.id}>
                {q.title}
                {q.visibility === 'private' ? ' (private)' : ''}
              </option>
            ))}
          </select>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              name="stake"
              type="number"
              min={0}
              placeholder="Friendly stake per person (KES), optional"
              className="border border-ink p-2"
            />
            <input
              name="stakeNote"
              maxLength={120}
              placeholder="Stake note, e.g. loser buys the first round"
              className="border border-ink p-2"
            />
          </div>
          <p className="kicker mt-2 text-neutral-500">
            The stake is only recorded. Settle it between yourselves.
          </p>
          <button className="kicker mt-3 bg-ink px-4 py-3 text-white hover:bg-accent">Start</button>
        </form>
      )}

      <form action={leaveGroup}>
        <input type="hidden" name="groupId" value={g.id} />
        <button className="kicker underline">Leave this group</button>
      </form>
    </div>
  )
}
