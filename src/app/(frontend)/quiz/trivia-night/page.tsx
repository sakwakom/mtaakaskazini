/**
 * quiz/trivia-night/page.tsx
 * Live Trivia Night hub tied to Kaskazini Intel Events.
 * Guests join with a 6-character code & team name (no phone signup needed).
 * Logged-in players/editors can host a new live trivia night linked to an Event.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor } from '@/lib/quizAccess'
import { pageMeta } from '@/lib/seo'
import { createTriviaNight, lookupTriviaNightByCode } from '../actions-phase4'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMeta({
  title: 'Live Trivia Night',
  description:
    'Host or join a live pub/event trivia night with instant QR/code entry and a polled live scoreboard.',
  path: '/quiz/trivia-night',
})

export default async function TriviaNightHubPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const [user, quizzesRes, eventsRes, activeSessionsRes] = await Promise.all([
    getCurrentUser().catch(() => null),
    payload.find({
      collection: 'quizzes',
      where: { and: [{ status: { equals: 'live' } }, { visibility: { equals: 'public' } }] },
      sort: '-createdAt',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'events',
      sort: '-date',
      limit: 50,
      depth: 0,
      overrideAccess: true,
    }).catch(() => ({ docs: [] as any[] })),
    payload.find({
      collection: 'quiz-trivia-nights',
      where: { status: { in: ['lobby', 'live'] } },
      sort: '-createdAt',
      limit: 20,
      depth: 1,
      overrideAccess: true,
    }).catch(() => ({ docs: [] as any[] })),
  ])

  const player: any = user ? await getPlayerFor(user.id).catch(() => null) : null
  const quizzes = (quizzesRes.docs ?? []) as any[]
  const events = (eventsRes.docs ?? []) as any[]
  const activeSessions = (activeSessionsRes.docs ?? []) as any[]

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">Phase 4 · Event Mode</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        Live Trivia Night
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <form action={lookupTriviaNightByCode} className="border-2 border-ink p-5">
          <h2 className="headline mb-1 text-2xl">Join a room</h2>
          <p className="mb-3 text-sm text-neutral-600">
            Enter the 6-character code on the host screen and your team name. No account required!
          </p>
          <input
            name="joinCode"
            required
            maxLength={6}
            placeholder="Room code (e.g. K7M2XQ)"
            className="mb-2 w-full border border-ink p-2 uppercase tracking-widest"
          />
          <input
            name="teamName"
            required
            maxLength={32}
            placeholder="Your team name"
            className="mb-3 w-full border border-ink p-2"
          />
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
            Join Trivia Night
          </button>
        </form>

        <div className="border border-ink p-5">
          <h2 className="headline mb-1 text-2xl">Host a Trivia Night</h2>
          {player ? (
            <form action={createTriviaNight}>
              <input
                name="title"
                required
                maxLength={80}
                placeholder="e.g. Nairobi Friday Sports Trivia"
                className="mb-2 w-full border border-ink p-2"
              />
              <select name="quizId" required className="mb-2 w-full border border-ink p-2 text-sm">
                <option value="">Choose a live quiz</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
              <select name="eventId" className="mb-3 w-full border border-ink p-2 text-sm">
                <option value="">Tie to an Event (optional)</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
              <button className="kicker bg-accent px-4 py-3 text-white hover:bg-ink">
                Create Host Screen
              </button>
            </form>
          ) : (
            <p className="text-sm text-neutral-700">
              <Link href="/quiz/profile" className="underline">
                Log in and create a quiz profile
              </Link>{' '}
              to host a live Trivia Night room.
            </p>
          )}
        </div>
      </div>

      <h2 className="kicker mb-2 border-b border-ink pb-1">
        Active rooms ({activeSessions.length})
      </h2>
      {activeSessions.length === 0 ? (
        <p className="kicker text-neutral-500">No active Trivia Nights right now.</p>
      ) : (
        <ul className="space-y-2">
          {activeSessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-2 border border-rule p-3"
            >
              <div>
                <Link href={`/quiz/trivia-night/${s.id}`} className="font-bold underline">
                  {s.title}
                </Link>
                <span className="kicker ml-2 text-neutral-500">
                  {s.status} · Code {s.joinCode}
                  {s.event && typeof s.event === 'object' ? ` · ${s.event.title}` : ''}
                </span>
              </div>
              <Link
                href={`/quiz/trivia-night/${s.id}`}
                className="kicker border border-ink px-3 py-1 hover:bg-ink hover:text-white"
              >
                Open →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
