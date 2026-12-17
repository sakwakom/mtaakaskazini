/**
 * quiz/challenge/[id]/page.tsx
 * A group challenge. Members of a taking-part group see the standings: groups ranked by the
 * average of members who played, and members ranked inside each group, plus the friendly
 * stake, a Play button, and the creator's Close and Mark settled buttons. A group owner who
 * is not in it yet can enter their group with the challenge code (maximum 4 groups).
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf, sameId } from '@/lib/quizAccess'
import { fmtMs } from '@/lib/quizCore'
import { challengeStandings } from '@/lib/quizRank'
import { closeChallenge, joinChallenge, settleChallenge } from '../../actions-groups'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

export default async function ChallengePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const st = await challengeStandings(Number(id))
  if (!st) notFound()
  const { ch, groups } = st
  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null
  const payload = await getPayloadClient()
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: idOf(ch.quiz), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz) notFound()

  const inGroup = !!player && groups.some((g) => g.members.some((m: any) => m.id === player.id))
  const creator = !!player && sameId(ch.createdBy, player.id)
  const me = player ? groups.flatMap((g) => g.members).find((m: any) => m.id === player.id) : null
  const mine = player
    ? ((
        await payload.find({
          collection: 'quiz-groups',
          where: { owner: { equals: player.id } },
          limit: 20,
          depth: 0,
          overrideAccess: true,
        })
      ).docs as any[])
    : []
  const joinable = mine.filter((g) => !groups.some((x) => x.id === g.id))
  const back = `/quiz/challenge/${ch.id}`

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Group challenge · {ch.status}</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">{quiz.title}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      {inGroup || creator || isEditorOrAdmin(user) ? (
        <>
          <p className="kicker mb-4 text-neutral-500">
            {groups.length} of 4 groups · challenge code <strong>{ch.joinCode}</strong>
            {ch.stakeKes ? ` · friendly stake KES ${ch.stakeKes} per person` : ''}
            {ch.stakeNote ? ` (${ch.stakeNote})` : ''}
            {ch.settled ? ' · settled' : ''}
          </p>
          {ch.status === 'open' && inGroup && !me?.started && (
            <Link
              href={`/quiz/${quiz.slug}/play?challenge=${ch.id}`}
              className="kicker mb-6 inline-block bg-ink px-5 py-3 text-white hover:bg-accent"
            >
              Play for my group
            </Link>
          )}
          {me?.started && !me.done && ch.status === 'open' && (
            <Link
              href={`/quiz/${quiz.slug}/play?challenge=${ch.id}`}
              className="kicker mb-6 inline-block bg-ink px-5 py-3 text-white hover:bg-accent"
            >
              Continue playing
            </Link>
          )}

          <h2 className="kicker mb-2 inline-block bg-ink px-2 py-1 text-white">Groups</h2>
          {groups.map((g, i) => (
            <section key={g.id} className="mb-5 border border-rule p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="headline text-2xl">
                  {i + 1}. {g.name}{' '}
                  {sameId(ch.winnerGroup, g.id) && (
                    <span className="kicker text-accent">Winner</span>
                  )}
                </p>
                <p className="kicker">
                  Average {Math.round(g.avg)} · total {g.total} · {g.played}/{g.members.length}{' '}
                  played
                </p>
              </div>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody>
                    {g.members.map((m: any, n: number) => (
                      <tr key={m.id} className="border-b border-rule">
                        <td className="py-1 pr-3">{n + 1}</td>
                        <td className="py-1 pr-3">{m.username}</td>
                        <td className="py-1 pr-3 text-right">
                          {m.done ? `${m.score} pts` : m.started ? 'playing' : 'not played'}
                        </td>
                        <td className="py-1 text-right">{m.done ? fmtMs(m.ms) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}

          {creator && (
            <div className="mt-6 flex flex-wrap gap-4">
              {ch.status === 'open' && (
                <form action={closeChallenge}>
                  <input type="hidden" name="challengeId" value={ch.id} />
                  <button className="kicker border border-ink px-4 py-3 hover:bg-ink hover:text-white">
                    Close and pick the winner
                  </button>
                </form>
              )}
              {ch.status === 'closed' && ch.stakeKes && !ch.settled && (
                <form action={settleChallenge} className="flex flex-wrap gap-2">
                  <input type="hidden" name="challengeId" value={ch.id} />
                  <input
                    name="note"
                    maxLength={120}
                    placeholder="Note (optional)"
                    className="min-w-0 flex-1 border border-ink p-2"
                  />
                  <button className="kicker bg-ink px-4 py-2 text-white">Mark stake settled</button>
                </form>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="mb-4 text-neutral-700">
          This challenge is private to the groups taking part.
        </p>
      )}

      {ch.status === 'open' && groups.length < 4 && joinable.length > 0 && !inGroup && (
        <form action={joinChallenge} className="mt-6 border border-ink p-4">
          <input type="hidden" name="challengeId" value={ch.id} />
          <h2 className="kicker mb-2">Enter one of my groups</h2>
          <select name="groupId" className="mb-2 w-full border border-ink p-2">
            {joinable.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
          <input
            name="code"
            required
            maxLength={6}
            placeholder="Challenge code"
            className="mb-2 w-full border border-ink p-2 uppercase"
          />
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
            Join the challenge
          </button>
        </form>
      )}
    </div>
  )
}
