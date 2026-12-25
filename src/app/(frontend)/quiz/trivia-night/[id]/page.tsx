/**
 * quiz/trivia-night/[id]/page.tsx
 * Dual-view Live Trivia Night room:
 *  - Host Screen (?host=1, authorized strictly to host/editor): big QR/join code, live question,
 *    Start / Reveal Answer / Next / End controls, and polled scoreboard.
 *  - Team View (default): displays the current question WITHOUT the answer key until the host
 *    clicks Reveal, lets teams submit one locked-in answer per question, and polls every 5s.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { isEditorOrAdmin } from '@/access/roles'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, sameId } from '@/lib/quizAccess'
import { optionTexts, rightAnswerText } from '@/lib/quizCore'
import { getSiteUrl } from '@/lib/site'
import { pageMeta } from '@/lib/seo'
import {
  advanceTriviaNight,
  submitTriviaTeamAnswer,
  type TriviaNightEntry,
} from '../../actions-phase4'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import { TriviaNightAutoRefresh } from '@/components/TriviaNightAutoRefresh'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Live Trivia Night Room',
  description: 'Join or host a live Kaskazini Intel trivia night scoreboard.',
  path: '/quiz/trivia-night',
})

export default async function TriviaNightRoomPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string; host?: string; team?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()

  const session: any = await payload
    .findByID({ collection: 'quiz-trivia-nights', id: Number(id), depth: 1, overrideAccess: true })
    .catch(() => null)
  if (!session) notFound()

  const user = await getCurrentUser().catch(() => null)
  const player: any = user ? await getPlayerFor(user.id).catch(() => null) : null
  const isHostAllowed =
    (Boolean(player) && sameId(session.host, player.id)) || isEditorOrAdmin(user)
  const hostView = sp.host === '1' && isHostAllowed

  const questions: any[] = Array.isArray(session.quiz?.questions) ? session.quiz.questions : []
  const currentIdx = Math.min(
    Math.max(0, Math.floor(Number(session.currentQuestionIndex ?? 0))),
    Math.max(0, questions.length - 1),
  )
  const currentQ = questions[currentIdx] ?? null
  const revealNow = Boolean(session.showAnswer) || session.status === 'ended'

  const entries: TriviaNightEntry[] = Array.isArray(session.entries) ? [...session.entries] : []
  const scoreboard = entries.sort(
    (a, b) => Number(b.score ?? 0) - Number(a.score ?? 0) || a.teamName.localeCompare(b.teamName),
  )

  const teamName = String(sp.team ?? '').trim().slice(0, 32)
  const teamEntry = teamName
    ? scoreboard.find((e) => e.teamName.toLowerCase() === teamName.toLowerCase())
    : null
  const alreadyAnsweredThis = teamEntry?.lastAnswerIndex === currentIdx

  const joinPath = `/quiz/trivia-night/${session.id}`
  const joinUrl = `${getSiteUrl()}${joinPath}`
  const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(joinUrl)}`

  return (
    <div className="mx-auto max-w-4xl py-10">
      <TriviaNightAutoRefresh active={session.status !== 'ended'} intervalMs={5000} />

      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <p className="kicker">
          Live Trivia Night · {session.status}
          {session.event && typeof session.event === 'object' ? ` · ${session.event.title}` : ''}
        </p>
        {isHostAllowed && (
          <Link
            href={hostView ? joinPath : `${joinPath}?host=1`}
            className="kicker underline"
          >
            {hostView ? 'Switch to team view' : 'Open host controls →'}
          </Link>
        )}
      </div>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        {session.title}
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      {hostView && (
        <div className="mb-6 grid gap-4 border-2 border-ink bg-neutral-50 p-5 md:grid-cols-[1fr_auto]">
          <div>
            <p className="kicker text-neutral-500">Join code for players</p>
            <p className="headline text-5xl tracking-widest">{session.joinCode}</p>
            <p className="mt-1 text-xs text-neutral-600">{joinUrl}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {session.status === 'lobby' && (
                <form action={advanceTriviaNight}>
                  <input type="hidden" name="nightId" value={session.id} />
                  <input type="hidden" name="action" value="start" />
                  <button className="kicker bg-accent px-4 py-2 text-white hover:bg-ink">
                    Start Round 1
                  </button>
                </form>
              )}
              {session.status === 'live' && !session.showAnswer && (
                <form action={advanceTriviaNight}>
                  <input type="hidden" name="nightId" value={session.id} />
                  <input type="hidden" name="action" value="reveal" />
                  <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
                    Reveal Answer
                  </button>
                </form>
              )}
              {session.status === 'live' && (
                <form action={advanceTriviaNight}>
                  <input type="hidden" name="nightId" value={session.id} />
                  <input type="hidden" name="action" value="next" />
                  <button className="kicker border border-ink bg-white px-4 py-2 hover:bg-ink hover:text-white">
                    {currentIdx + 1 >= questions.length ? 'Finish Trivia Night' : 'Next Question →'}
                  </button>
                </form>
              )}
              {session.status !== 'ended' && (
                <form action={advanceTriviaNight}>
                  <input type="hidden" name="nightId" value={session.id} />
                  <input type="hidden" name="action" value="end" />
                  <button className="kicker border border-rule px-3 py-2 text-neutral-600 hover:border-ink">
                    End now
                  </button>
                </form>
              )}
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrImgUrl}
            alt={`QR code to join ${session.title}`}
            width={160}
            height={160}
            className="border border-ink bg-white p-1"
          />
        </div>
      )}

      {session.status === 'lobby' && (
        <div className="mb-6 border border-rule bg-neutral-50 p-5">
          <p className="headline mb-1 text-2xl">Waiting in the lobby…</p>
          <p className="text-sm text-neutral-700">
            Room code: <strong className="tracking-widest">{session.joinCode}</strong>. This screen
            refreshes automatically every 5 seconds once the host starts Question 1.
          </p>
        </div>
      )}

      {session.status === 'live' && currentQ && (
        <section className="mb-8 border border-ink p-5">
          <p className="kicker mb-2 text-accent">
            Question {currentIdx + 1} of {questions.length}
          </p>
          <h2 className="headline mb-4 text-3xl">{currentQ.prompt}</h2>

          {revealNow && (
            <div className="mb-4 border-l-4 border-emerald-700 bg-neutral-50 p-3">
              <p className="kicker text-emerald-700">Answer revealed</p>
              <p className="font-bold">{rightAnswerText(currentQ)}</p>
              {currentQ.explanation && (
                <p className="mt-1 text-sm text-neutral-700">{currentQ.explanation}</p>
              )}
            </div>
          )}

          {!hostView && !revealNow && (
            <>
              {!teamName ? (
                <form method="GET" action={joinPath} className="space-y-2 border-t border-rule pt-4">
                  <p className="kicker text-neutral-600">Enter your team name to submit answers</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      name="team"
                      required
                      maxLength={32}
                      placeholder="Team name"
                      className="flex-1 border border-ink p-2"
                    />
                    <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
                      Set team
                    </button>
                  </div>
                </form>
              ) : alreadyAnsweredThis ? (
                <p className="kicker border border-emerald-700 bg-neutral-50 p-3 text-emerald-700">
                  Answer locked in for <strong>{teamName}</strong>. Wait for the host to reveal!
                </p>
              ) : (
                <form action={submitTriviaTeamAnswer} className="space-y-3 border-t border-rule pt-4">
                  <input type="hidden" name="nightId" value={session.id} />
                  <input type="hidden" name="joinCode" value={session.joinCode} />
                  <input type="hidden" name="teamName" value={teamName} />
                  <input type="hidden" name="questionIndex" value={currentIdx} />
                  <p className="kicker text-neutral-600">
                    Playing as <strong>{teamName}</strong>
                  </p>
                  {currentQ.type === 'choice' ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {optionTexts(currentQ).map((opt, idx) => (
                        <button
                          key={idx}
                          type="submit"
                          name="option"
                          value={idx}
                          className="border border-ink p-3 text-left text-sm font-medium hover:bg-ink hover:text-white"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <input
                        name="text"
                        required
                        maxLength={120}
                        placeholder="Type your team's answer"
                        className="flex-1 border border-ink p-2"
                      />
                      <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">
                        Lock answer
                      </button>
                    </div>
                  )}
                </form>
              )}
            </>
          )}

          {hostView && !revealNow && (
            <div className="grid gap-2 sm:grid-cols-2">
              {currentQ.type === 'choice' &&
                optionTexts(currentQ).map((opt, idx) => (
                  <div key={idx} className="border border-rule bg-neutral-50 p-3 text-sm">
                    {opt}
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      <section className="mb-8">
        <h2 className="kicker mb-2 border-b border-ink pb-1">
          Live Scoreboard ({scoreboard.length} teams)
        </h2>
        {scoreboard.length === 0 ? (
          <p className="kicker text-neutral-500">No teams have submitted answers yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="kicker border-b border-ink text-left">
                <tr>
                  <th className="py-2 pr-3">#</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Score</th>
                </tr>
              </thead>
              <tbody>
                {scoreboard.map((e, i) => (
                  <tr key={e.teamName} className="border-b border-rule">
                    <td className="py-2 pr-3 tabular-nums">{i + 1}</td>
                    <td className="py-2 pr-3 font-bold">{e.teamName}</td>
                    <td className="py-2 pr-3 text-xs text-neutral-600">
                      {revealNow && e.lastAnswerIndex === currentIdx
                        ? e.lastCorrect
                          ? 'Correct (+100)'
                          : 'Wrong'
                        : e.lastAnswerIndex === currentIdx
                          ? 'Answered'
                          : 'Waiting'}
                    </td>
                    <td className="py-2 text-right font-bold tabular-nums">{e.score} pts</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ShareBar
        path={joinPath}
        title={`Join Live Trivia Night: ${session.title}`}
        text={`Join "${session.title}" on Kaskazini Intel with code ${session.joinCode}`}
      />
    </div>
  )
}
