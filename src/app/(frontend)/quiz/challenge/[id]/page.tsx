/**
 * quiz/challenge/[id]/page.tsx
 * Supports both Group challenges AND Individual / Live Random 1v1 challenges.
 * Members see standings, Play button, ShareBar, and creator controls (Close / Mark settled).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { pageMeta } from '@/lib/seo'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf, sameId } from '@/lib/quizAccess'
import { fmtMs } from '@/lib/quizCore'
import {
  challengeStandings,
  getEloActivationStatus,
  individualChallengeStandings,
} from '@/lib/quizRank'
import { computeCountry1v1Lead, formatEloDisplay } from '@/lib/quizGeoElo'
import { closeChallenge, joinChallenge, settleChallenge } from '../../actions-groups'
import {
  cancelRandomMatch,
  closeIndividualChallenge,
  joinIndividualChallenge,
} from '../../actions-tournaments'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const payload = await getPayloadClient()
  const ch: any = await payload
    .findByID({ collection: 'quiz-challenges', id: Number(id), depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!ch || ch.visibility !== 'public') return {}
  const quizTitle = typeof ch.quiz === 'object' && ch.quiz ? ch.quiz.title : 'Quiz challenge'
  return pageMeta({
    title: `${quizTitle} — ${ch.mode === 'random' ? 'Live 1v1' : 'Challenge'}`,
    description: 'Play this quiz challenge on Kaskazini Intel.',
    path: `/quiz/challenge/${ch.id}`,
  })
}

export default async function ChallengePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()
  const rawCh: any = await payload
    .findByID({ collection: 'quiz-challenges', id: Number(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!rawCh) notFound()

  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null
  const quiz: any = await payload
    .findByID({ collection: 'quizzes', id: idOf(rawCh.quiz), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!quiz) notFound()

  const isIndividual = rawCh.mode === 'individual' || rawCh.mode === 'random'

  if (isIndividual) {
    const [st, eloStatus] = await Promise.all([
      individualChallengeStandings(Number(id)),
      getEloActivationStatus(),
    ])
    if (!st) notFound()
    const { ch, players } = st
    const creator = !!player && sameId(ch.createdBy, player.id)
    const me = player ? players.find((p: any) => p.id === player.id) : null
    const canSee =
      ch.visibility === 'public' || !!me || creator || isEditorOrAdmin(user)
    const countryLead = computeCountry1v1Lead(players)

    return (
      <div className="mx-auto max-w-3xl py-10">
        <p className="kicker">
          {ch.mode === 'random' ? 'Live random 1v1' : 'Individual challenge'} · {ch.status}
        </p>
        <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
          {quiz.title}
        </h1>
        <QuizNav />
        <QuizNotice msg={sp.msg} />

        <ShareBar
          path={`/quiz/challenge/${ch.id}`}
          title={`Challenge me on "${quiz.title}"`}
          text={
            ch.visibility !== 'public' && (creator || !!me)
              ? `Play me on "${quiz.title}" (code: ${ch.joinCode})`
              : `Play me on "${quiz.title}" on Kaskazini Intel`
          }
        />

        {ch.status === 'waiting' && (
          <div className="mb-6 border-2 border-ink bg-neutral-50 p-4">
            <p className="headline mb-1 text-2xl">Waiting for a live opponent…</p>
            <p className="mb-3 text-sm text-neutral-700">
              Share the link above to get matched right away, or refresh this page in a few moments
              while another player enters the queue.
            </p>
            {creator && (
              <form action={cancelRandomMatch}>
                <input type="hidden" name="challengeId" value={ch.id} />
                <button className="kicker border border-ink px-4 py-2 hover:bg-ink hover:text-white">
                  Leave queue
                </button>
              </form>
            )}
          </div>
        )}

        {canSee ? (
          <>
            <p className="kicker mb-4 text-neutral-500">
              {players.length} of {ch.mode === 'random' ? 2 : 8} players
              {ch.visibility !== 'public' && (
                <>
                  {' '}
                  · challenge code <strong>{ch.joinCode}</strong>
                </>
              )}
            </p>

            {ch.status === 'open' && me && !me.started && (
              <Link
                href={`/quiz/${quiz.slug}/play?challenge=${ch.id}`}
                className="kicker mb-6 inline-block bg-ink px-5 py-3 text-white hover:bg-accent"
              >
                Play now
              </Link>
            )}
            {ch.status === 'open' && me?.started && !me.done && (
              <Link
                href={`/quiz/${quiz.slug}/play?challenge=${ch.id}`}
                className="kicker mb-6 inline-block bg-ink px-5 py-3 text-white hover:bg-accent"
              >
                Continue playing
              </Link>
            )}

            {countryLead.distinctCountries >= 2 && (
              <div className="mb-6 border-2 border-ink bg-neutral-50 p-4">
                <p className="kicker mb-1 text-accent">Country vs Country</p>
                <p className="headline mb-3 text-2xl">
                  {!countryLead.hasFinished
                    ? 'Match underway — waiting for first finished score'
                    : countryLead.isTie
                      ? 'Dead heat between countries!'
                      : `${countryLead.leadingCountry} is leading`}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {countryLead.rows.map((c) => (
                    <div
                      key={c.country}
                      className={`flex items-center justify-between border p-2.5 text-sm ${
                        countryLead.leadingCountry === c.country
                          ? 'border-accent bg-white font-bold'
                          : 'border-rule bg-white'
                      }`}
                    >
                      <span>{c.country}</span>
                      <span className="tabular-nums">
                        {c.finishedCount > 0 ? `${c.score} pts` : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h2 className="kicker mb-2 inline-block bg-ink px-2 py-1 text-white">Players</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="kicker border-b border-ink text-left">
                  <tr>
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">Country</th>
                    {eloStatus.active && <th className="py-2 pr-3 text-right">Elo</th>}
                    <th className="py-2 pr-3 text-right">Score</th>
                    <th className="py-2 text-right">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {players.map((p: any, i: number) => {
                    const eloInfo = formatEloDisplay(p.eloRating, p.eloMatches, eloStatus.active)
                    return (
                      <tr key={p.id} className="border-b border-rule">
                        <td className="py-2 pr-3">{i + 1}</td>
                        <td className="py-2 pr-3 font-medium">
                          {p.username}{' '}
                          {sameId(ch.winnerPlayer, p.id) && (
                            <span className="kicker ml-1 text-accent">Winner</span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-neutral-600">{p.country}</td>
                        {eloStatus.active && (
                          <td className="py-2 pr-3 text-right tabular-nums text-neutral-600">
                            {eloInfo.label}
                          </td>
                        )}
                        <td className="py-2 pr-3 text-right tabular-nums">
                          {p.done ? `${p.score} pts` : p.started ? 'playing' : 'not played'}
                        </td>
                        <td className="py-2 text-right tabular-nums">
                          {p.done ? fmtMs(p.ms) : ''}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {creator && ch.status === 'open' && (
              <form action={closeIndividualChallenge} className="mt-6">
                <input type="hidden" name="challengeId" value={ch.id} />
                <button className="kicker border border-ink px-4 py-3 hover:bg-ink hover:text-white">
                  Close and pick the winner
                </button>
              </form>
            )}
          </>
        ) : (
          <p className="mb-4 text-neutral-700">
            This challenge is invite-only. Enter the code below to join.
          </p>
        )}

        {ch.status === 'open' && !me && players.length < (ch.mode === 'random' ? 2 : 8) && (
          <form action={joinIndividualChallenge} className="mt-6 border border-ink p-4">
            <input type="hidden" name="challengeId" value={ch.id} />
            <h2 className="kicker mb-2">Join this challenge</h2>
            {ch.visibility !== 'public' && (
              <input
                name="code"
                required
                maxLength={6}
                placeholder="Challenge code"
                className="mb-2 w-full border border-ink p-2 uppercase"
              />
            )}
            <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
              Join and play
            </button>
          </form>
        )}
      </div>
    )
  }

  // Group challenge view
  const st = await challengeStandings(Number(id))
  if (!st) notFound()
  const { ch, groups } = st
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

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Group challenge · {ch.status}</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">{quiz.title}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      {inGroup || creator || isEditorOrAdmin(user) ? (
        <>
          <ShareBar
            path={`/quiz/challenge/${ch.id}`}
            title={`Group challenge: ${quiz.title}`}
            text={`Enter your group in "${quiz.title}" (code: ${ch.joinCode})`}
          />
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
