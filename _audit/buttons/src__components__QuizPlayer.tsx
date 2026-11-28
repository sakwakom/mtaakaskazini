/**
 * QuizPlayer.tsx (client component)
 * The playing screen. Starts or resumes the attempt, shows one question at a time with a
 * countdown bar when the quiz is timed (auto-submits at zero), multiple choice buttons or a
 * text box, shows the right answer and explanation after each question, then the final score
 * and a review. All grading and timing happens on the server; this only displays it.
 */
'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getAttemptState,
  startAttempt,
  submitAnswer,
  type PlayState,
} from '@/app/(frontend)/quiz/actions-play'

type Fb = {
  correct: boolean
  right: string
  explanation: string | null
  points: number
  timedOut: boolean
  done: boolean
}
const btn = 'kicker bg-ink px-4 py-3 text-white hover:bg-accent disabled:opacity-50'

export function QuizPlayer({
  quizId,
  challengeId,
  backHref,
}: {
  quizId: number
  challengeId?: number
  backHref: string
}) {
  const [attemptId, setAttemptId] = useState<number | null>(null)
  const [state, setState] = useState<PlayState | null>(null)
  const [fb, setFb] = useState<Fb | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState<number | null>(null)
  const [text, setText] = useState('')
  const textRef = useRef('')
  const deadline = useRef<number | null>(null)
  const sent = useRef(false)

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

  async function begin() {
    setBusy(true)
    setErr('')
    const r = await startAttempt(quizId, challengeId)
    if (!r.ok) {
      setErr(r.message)
      setBusy(false)
      return
    }
    setAttemptId(r.attemptId)
    await load(r.attemptId)
    setBusy(false)
  }

  async function answer(opt: number | null, t: string) {
    if (state?.status !== 'question' || sent.current || attemptId === null) return
    sent.current = true
    setBusy(true)
    const r = await submitAnswer(attemptId, state.index, opt, t)
    setBusy(false)
    if (!r.ok) {
      setErr(r.message)
      return
    }
    deadline.current = null
    setFb(r)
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
        {err && <p className="kicker mb-3 text-red-700">{err}</p>}
        <button onClick={begin} disabled={busy} className={btn}>
          {busy ? 'Starting...' : 'Start the quiz'}
        </button>
      </div>
    )
  }
  if (state.status === 'error') return <p className="kicker text-red-700">{state.message}</p>

  if (state.status === 'finished') {
    return (
      <div>
        <p className="kicker text-neutral-500">Finished</p>
        <p className="headline text-6xl">{state.score} points</p>
        <p className="kicker mt-1">
          {state.correct} of {state.total} correct · {(state.totalMs / 1000).toFixed(1)}s
        </p>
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
        <Link
          href={backHref}
          className="kicker mt-6 inline-block bg-ink px-4 py-3 text-white hover:bg-accent"
        >
          See the rankings
        </Link>
      </div>
    )
  }

  const pct = state.timer && left !== null ? (left / state.limit) * 100 : 0
  return (
    <div aria-live="polite">
      <p className="kicker text-neutral-500">
        Question {state.index + 1} of {state.total} · {state.score} points
      </p>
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

      {!fb && state.type === 'choice' && (
        <ul className="mt-5 grid gap-2">
          {state.options.map((o, i) => (
            <li key={i}>
              <button
                disabled={busy}
                onClick={() => answer(i, '')}
                className="w-full border border-ink p-3 text-left hover:bg-ink hover:text-white disabled:opacity-50"
              >
                {o}
              </button>
            </li>
          ))}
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

      {fb && (
        <div className="mt-5 border border-ink p-4" role="status">
          <p className={`headline text-3xl ${fb.correct ? 'text-green-600' : 'text-red-600'}`}>
            {fb.timedOut ? 'Out of time' : fb.correct ? `Correct, +${fb.points}` : 'Not quite'}
          </p>
          {!fb.correct && (
            <p className="mt-1">
              Answer: <strong>{fb.right}</strong>
            </p>
          )}
          {fb.explanation && <p className="mt-1 text-sm text-neutral-700">{fb.explanation}</p>}
          <button
            autoFocus
            onClick={() => attemptId !== null && load(attemptId)}
            className={`${btn} mt-4`}
          >
            {fb.done ? 'See my result' : 'Next question'}
          </button>
        </div>
      )}
    </div>
  )
}
