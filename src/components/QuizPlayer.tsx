/**
 * QuizPlayer.tsx (client component)
 * Shared game engine shell supporting:
 * - Registered attempts (server-timed, KI Points helpers hidden in competitive play,
 *   Minefield / Practice / Forced-Order modes, new badges & streak summary on finish)
 * - Anonymous/guest play on public non-prize quizzes (answers NEVER leave the server;
 *   gentle signup CTA appears on finish to save score & claim Kurutu badge)
 */
'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAttemptState,
  getGuestQuestion,
  startAttempt,
  submitAnswer,
  submitGuestAnswer,
  applyQuizHelper,
  type PlayState,
} from '@/app/(frontend)/quiz/actions-play'
import { HELPER_COST, HELPER_LABEL, QUIZ_FORMAT_LABEL, type HelperKind } from '@/lib/quizEconomy'
import { ShareBar } from './ShareBar'
import { RankBadge } from './RankBadge'

type Fb = {
  correct: boolean
  right: string
  explanation: string | null
  points: number
  timedOut: boolean
  done: boolean
  minefieldEnded: boolean
}

type GuestRow = {
  index: number
  prompt: string
  yours: string
  right: string
  correct: boolean
  timedOut: boolean
}

const btn = 'kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50'

export function QuizPlayer({
  quizId,
  quizTitle,
  quizSlug,
  challengeId,
  tournamentId,
  guest = false,
  autoStart = false,
  backHref,
}: {
  quizId: number
  quizTitle?: string
  quizSlug?: string
  challengeId?: number
  tournamentId?: number
  guest?: boolean
  autoStart?: boolean
  backHref: string
}) {
  const [attemptId, setAttemptId] = useState<number | null>(null)
  const [state, setState] = useState<PlayState | null>(null)
  const [fb, setFb] = useState<Fb | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [helperBusy, setHelperBusy] = useState<HelperKind | null>(null)
  const [left, setLeft] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [guestScore, setGuestScore] = useState(0)
  const [guestRows, setGuestRows] = useState<GuestRow[]>([])
  const [guestStartedAt, setGuestStartedAt] = useState<number>(0)
  const textRef = useRef('')
  const deadline = useRef<number | null>(null)
  const sent = useRef(false)
  const autoStarted = useRef(false)

  const load = useCallback(async (id: number) => {
    const s = await getAttemptState(id)
    setFb(null)
    setText('')
    textRef.current = ''
    sent.current = false
    setState(s)
    if (s.status === 'question' && s.secondsLeft !== null) {
      deadline.current = Date.now() + s.secondsLeft * 1000
      setLeft(s.secondsLeft)
    } else {
      deadline.current = null
      setLeft(null)
    }
  }, [])

  const loadGuest = useCallback(async (index: number) => {
    const s = await getGuestQuestion(quizId, index)
    setFb(null)
    setText('')
    textRef.current = ''
    sent.current = false
    setState(s)
    deadline.current = null
    setLeft(null)
  }, [quizId])

  const begin = useCallback(async () => {
    setBusy(true)
    setErr('')
    if (guest) {
      setGuestScore(0)
      setGuestRows([])
      setGuestStartedAt(Date.now())
      await loadGuest(0)
      setBusy(false)
      return
    }
    const r = await startAttempt(quizId, challengeId, tournamentId)
    if (!r.ok) {
      setErr(r.message)
      setBusy(false)
      return
    }
    setAttemptId(r.attemptId)
    await load(r.attemptId)
    setBusy(false)
  }, [guest, quizId, challengeId, tournamentId, load, loadGuest])

  useEffect(() => {
    if (autoStart && !autoStarted.current) {
      autoStarted.current = true
      void begin()
    }
  }, [autoStart, begin])

  async function answer(opt: number | null, t: string) {
    if (state?.status !== 'question' || sent.current) return
    sent.current = true
    setBusy(true)
    if (guest) {
      const r = await submitGuestAnswer(quizId, state.index, opt, t)
      setBusy(false)
      if (!r.ok) {
        setErr(r.message)
        return
      }
      setGuestScore((s) => s + r.points)
      setGuestRows((rows) => [
        ...rows,
        {
          index: state.index,
          prompt: state.prompt,
          yours: r.yours ?? t,
          right: r.right,
          correct: r.correct,
          timedOut: r.timedOut,
        },
      ])
      setFb(r)
      return
    }

    if (attemptId === null) {
      setBusy(false)
      return
    }
    const r = await submitAnswer(attemptId, state.index, opt, t)
    setBusy(false)
    if (!r.ok) {
      setErr(r.message)
      return
    }
    deadline.current = null
    setFb(r)
  }

  async function triggerHelper(kind: HelperKind) {
    if (guest || state?.status !== 'question' || attemptId === null || helperBusy) return
    setHelperBusy(kind)
    setErr('')
    const r = await applyQuizHelper(attemptId, state.index, kind)
    setHelperBusy(null)
    if (!r.ok) {
      setErr(r.message)
      return
    }
    setState((prev) =>
      prev && prev.status === 'question'
        ? {
            ...prev,
            pointsBalance: r.balanceAfter,
            eliminated: r.eliminated ?? prev.eliminated,
            hintText: r.hintText ?? prev.hintText,
            revealedAnswer: r.revealedAnswer ?? prev.revealedAnswer,
          }
        : prev,
    )
  }

  async function advance() {
    if (!state || state.status !== 'question') return
    if (guest) {
      if (fb?.done) {
        const elapsed = Math.max(0, Date.now() - guestStartedAt)
        const correct = guestRows.filter((x) => x.correct).length
        setState({
          status: 'finished',
          score: guestScore,
          totalMs: elapsed,
          correct,
          total: state.total,
          minefieldEnded: Boolean(fb.minefieldEnded),
          guest: true,
          review: guestRows,
        })
        return
      }
      await loadGuest(state.index + 1)
      return
    }
    if (attemptId !== null) await load(attemptId)
  }

  useEffect(() => {
    if (state?.status !== 'question' || !state.timer || fb) return
    const t = setInterval(() => {
      const rem = Math.max(0, Math.ceil(((deadline.current ?? 0) - Date.now()) / 1000))
      setLeft(rem)
      if (rem <= 0) {
        clearInterval(t)
        void answer(null, textRef.current)
      }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, fb])

  if (!state) {
    return (
      <div>
        {guest && (
          <p className="mb-3 text-sm text-neutral-700">
            Playing as a guest — instant play, no login needed. Create a profile later to save your
            scores, earn your Kurutu badge, and climb the leaderboard.
          </p>
        )}
        {err && <p className="kicker mb-3 text-red-700">{err}</p>}
        <button onClick={begin} disabled={busy} className={btn}>
          {busy ? 'Starting...' : guest ? 'Play now (guest)' : 'Start the quiz'}
        </button>
      </div>
    )
  }
  if (state.status === 'error') return <p className="kicker text-red-700">{state.message}</p>

  if (state.status === 'finished') {
    return (
      <div>
        <p className="kicker text-neutral-500">
          {state.minefieldEnded ? 'Minefield ended' : 'Finished'}
        </p>
        <p className="headline text-6xl">{state.score} points</p>
        <p className="kicker mt-1">
          {state.correct} of {state.total} correct · {(state.totalMs / 1000).toFixed(1)}s
        </p>

        {state.guest && (
          <div className="mt-5 border border-ink bg-neutral-50 p-4">
            <p className="kicker font-bold">Save your score & claim your Kurutu badge</p>
            <p className="mt-1 text-sm text-neutral-700">
              Guest plays aren’t added to the leaderboard. Log in and create a free quiz profile to
              track streaks, unlock badges up to Otero, and challenge friends.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/login" className={btn}>
                Log in to save scores
              </Link>
              <Link href="/quiz/profile" className="kicker border border-ink px-4 py-3 hover:bg-neutral-100">
                Create profile
              </Link>
            </div>
          </div>
        )}

        {!state.guest && state.completion && (
          <div className="mt-5 border border-ink bg-neutral-50 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <RankBadge rank={state.completion.rank} />
              <span className="kicker">
                Streak: {state.completion.streakCount} day{state.completion.streakCount === 1 ? '' : 's'}
              </span>
              {state.completion.pointsEarned > 0 && (
                <span className="kicker font-bold text-accent">
                  +{state.completion.pointsEarned} KI Points earned
                </span>
              )}
            </div>
            {state.completion.newBadges.length > 0 && (
              <p className="mt-2 text-sm font-bold text-ink">
                New badge{state.completion.newBadges.length > 1 ? 's' : ''} unlocked:{' '}
                {state.completion.newBadges.map((b) => b.label).join(', ')}
              </p>
            )}
          </div>
        )}

        <ol className="mt-6 space-y-3">
          {state.review.map((q, i) => (
            <li key={i} className="border-b border-rule pb-3 text-sm">
              <p className="font-bold">
                {i + 1}. {q.prompt}
              </p>
              <p className={q.correct ? 'text-green-600' : 'text-red-600'}>
                {q.timedOut ? 'Out of time' : `You: ${q.yours || '(no answer)'}`}
              </p>
              {!q.correct && <p>Answer: {q.right}</p>}
            </li>
          ))}
        </ol>
        <ShareBar
          path={quizSlug ? `/quiz/${quizSlug}` : backHref}
          title={
            quizTitle
              ? `I scored ${state.score} points on "${quizTitle}"`
              : `I scored ${state.score} points!`
          }
          text={`I got ${state.correct}/${state.total} (${state.score} pts in ${(state.totalMs / 1000).toFixed(1)}s) on ${quizTitle || 'this quiz'}! Can you beat my score?`}
          label="Share my score"
        />
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={backHref} className={btn}>
            See the rankings
          </Link>
          {guest && (
            <button onClick={begin} className="kicker border border-ink px-4 py-3 hover:bg-neutral-100">
              Play again
            </button>
          )}
        </div>
      </div>
    )
  }

  const pct = state.timer && left !== null ? (left / state.limit) * 100 : 0
  const helpersList: HelperKind[] =
    state.type === 'choice' ? ['eliminate', 'reveal'] : ['peek', 'length', 'reveal']

  return (
    <div aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="kicker text-neutral-500">
          Question {state.index + 1} of {state.total} ·{' '}
          {guest ? `${guestScore} points` : `${state.score} points`}
        </p>
        <span className="kicker border border-rule px-2 py-0.5 text-[10px]">
          {QUIZ_FORMAT_LABEL[state.formatMode]}
        </span>
      </div>

      {state.timer && (
        <div className="my-3" role="timer" aria-label={`${left} seconds left`}>
          <div className="h-2 bg-neutral-200">
            <div className="h-2 bg-accent transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="kicker mt-1">{left}s</p>
        </div>
      )}

      <h2 className="headline mt-3 text-3xl md:text-4xl">{state.prompt}</h2>
      {err && <p className="kicker mt-3 text-red-700">{err}</p>}

      {state.hintText && (
        <p className="mt-3 border-l-4 border-ink bg-neutral-50 px-3 py-2 text-sm font-mono">
          Hint: {state.hintText}
        </p>
      )}
      {state.revealedAnswer && (
        <p className="mt-3 border-l-4 border-accent bg-neutral-50 px-3 py-2 text-sm">
          Revealed answer (0 pts): <strong>{state.revealedAnswer}</strong>
        </p>
      )}

      {!fb && state.type === 'choice' && (
        <ul className="mt-5 grid gap-2">
          {state.options.map((o, i) => {
            const removed = state.eliminated.includes(i)
            return (
              <li key={i}>
                <button
                  disabled={busy || removed}
                  onClick={() => answer(i, '')}
                  className={`w-full border border-ink p-3 text-left transition-colors ${
                    removed
                      ? 'cursor-not-allowed opacity-30 line-through'
                      : 'hover:bg-ink hover:text-white disabled:opacity-50'
                  }`}
                >
                  {o}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {!fb && state.type === 'text' && (
        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void answer(null, text)
          }}
        >
          <input
            autoFocus
            value={text}
            maxLength={120}
            onChange={(e) => {
              setText(e.target.value)
              textRef.current = e.target.value
            }}
            className="min-w-0 flex-1 border border-ink p-3"
            placeholder="Type your answer"
          />
          <button disabled={busy} className={btn}>
            Answer
          </button>
        </form>
      )}

      {!fb && !guest && state.helpersAllowed && (
        <div className="mt-5 border-t border-rule pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="kicker text-neutral-500">
              Helpers · {state.pointsBalance} KI Points
            </span>
            <div className="flex flex-wrap gap-2">
              {helpersList.map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={busy || helperBusy !== null || state.pointsBalance < HELPER_COST[k]}
                  onClick={() => triggerHelper(k)}
                  className="kicker border border-rule px-2.5 py-1.5 text-[11px] hover:border-ink disabled:opacity-40"
                >
                  {helperBusy === k ? '...' : `${HELPER_LABEL[k]} (${HELPER_COST[k]})`}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {fb && (
        <div className="mt-5 border border-ink p-4" role="status">
          <p className={`headline text-3xl ${fb.correct ? 'text-green-600' : 'text-red-600'}`}>
            {fb.timedOut
              ? 'Out of time'
              : fb.correct
                ? `Correct, +${fb.points}`
                : fb.minefieldEnded
                  ? 'Minefield hit — game over'
                  : 'Not quite'}
          </p>
          {!fb.correct && (
            <p className="mt-1">
              Answer: <strong>{fb.right}</strong>
            </p>
          )}
          {fb.explanation && <p className="mt-1 text-sm text-neutral-700">{fb.explanation}</p>}
          <button autoFocus onClick={advance} className={`${btn} mt-4`}>
            {fb.done ? 'See my result' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  )
}
