/**
 * quiz/tournaments/page.tsx
 * Browse public Group & Individual leagues and short-term tournaments, create a new competition,
 * join by code, launch a 1v1 head-to-head challenge, or queue for live random 1v1 matchmaking.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor } from '@/lib/quizAccess'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import {
  createIndividualChallenge,
  createTournament,
  findRandomMatch,
  joinTournament,
} from '../actions-tournaments'

export const metadata = pageMeta({
  title: 'Leagues, Tournaments & Live 1v1',
  description:
    'Join group or individual quiz leagues, short-term tournaments, head-to-head challenges, or live random 1v1 matches.',
  path: '/quiz/tournaments',
})

export const dynamic = 'force-dynamic'

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; mode?: string }>
}) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null

  const [tournamentsRes, openIndChallengesRes, waitingRandomCount, quizzesRes, ownedGroupsRes] =
    await Promise.all([
      payload.find({
        collection: 'quiz-tournaments',
        where: { visibility: { equals: 'public' } },
        sort: '-createdAt',
        limit: 40,
        depth: 0,
        overrideAccess: true,
      }),
      payload.find({
        collection: 'quiz-challenges',
        where: {
          and: [
            { mode: { in: ['individual', 'random'] } },
            { visibility: { equals: 'public' } },
            { status: { equals: 'open' } },
          ],
        },
        sort: '-createdAt',
        limit: 20,
        depth: 1,
        overrideAccess: true,
      }),
      payload.count({
        collection: 'quiz-challenges',
        where: { and: [{ mode: { equals: 'random' } }, { status: { equals: 'waiting' } }] },
        overrideAccess: true,
      }),
      payload.find({
        collection: 'quizzes',
        where: {
          and: [
            { status: { equals: 'live' } },
            player
              ? { or: [{ visibility: { equals: 'public' } }, { owner: { equals: user.id } }] }
              : { visibility: { equals: 'public' } },
          ],
        },
        sort: '-createdAt',
        limit: 100,
        depth: 0,
        overrideAccess: true,
      }),
      player
        ? payload.find({
            collection: 'quiz-groups',
            where: { owner: { equals: player.id } },
            limit: 25,
            depth: 0,
            overrideAccess: true,
          })
        : Promise.resolve({ docs: [] as any[] }),
    ])

  const allTournaments = tournamentsRes.docs as any[]
  const filterMode = sp.mode === 'group' || sp.mode === 'individual' ? sp.mode : ''
  const shown = filterMode
    ? allTournaments.filter((t) => t.participantMode === filterMode)
    : allTournaments
  const quizzes = quizzesRes.docs as any[]
  const ownedGroups = ownedGroupsRes.docs as any[]
  const openIndChallenges = openIndChallengesRes.docs as any[]

  const chip = (on: boolean) =>
    `kicker border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">Compete</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">
        Leagues, Tournaments &amp; Live 1v1
      </h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
      <ShareBar
        path="/quiz/tournaments"
        title="Join quiz leagues, short tournaments & live 1v1 on Kaskazini Intel"
      />

      <div className="mb-8 grid gap-4 md:grid-cols-2">
        <section className="border-2 border-ink bg-neutral-50 p-5">
          <p className="kicker text-accent">Live matchmaking</p>
          <h2 className="headline mb-2 text-3xl">Random 1v1 Match</h2>
          <p className="mb-3 text-sm text-neutral-700">
            Get paired live with another player waiting in the queue for a head-to-head duel.{' '}
            <strong>{waitingRandomCount.totalDocs}</strong>{' '}
            {waitingRandomCount.totalDocs === 1 ? 'player' : 'players'} waiting right now.
          </p>
          {player ? (
            <form action={findRandomMatch} className="space-y-3">
              <select name="quizId" className="w-full border border-ink bg-white p-2 text-sm">
                <option value="">Any live quiz from the bank</option>
                {quizzes
                  .filter((q) => q.visibility === 'public')
                  .map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.title}
                    </option>
                  ))}
              </select>
              <button className="kicker w-full bg-ink px-4 py-3 text-white hover:bg-accent">
                Find live 1v1 opponent
              </button>
            </form>
          ) : (
            <Link
              href={user ? '/quiz/profile' : '/login'}
              className="kicker inline-block bg-ink px-4 py-3 text-white hover:bg-accent"
            >
              {user ? 'Create quiz profile to play' : 'Log in to match live'}
            </Link>
          )}
        </section>

        <section className="border border-ink p-5">
          <p className="kicker text-neutral-500">Head-to-head</p>
          <h2 className="headline mb-2 text-3xl">Start a 1v1 Challenge</h2>
          <p className="mb-3 text-sm text-neutral-700">
            Pick a quiz and challenge a friend (or up to 8 players) via invite link or public room.
          </p>
          {player ? (
            <form action={createIndividualChallenge} className="space-y-3">
              <select name="quizId" required className="w-full border border-ink p-2 text-sm">
                <option value="">Choose a quiz</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                    {q.visibility === 'private' ? ' (private)' : ''}
                  </option>
                ))}
              </select>
              <select name="visibility" className="w-full border border-ink p-2 text-sm">
                <option value="invite-only">Invite only (share link or code)</option>
                <option value="public">Public (anyone can join)</option>
              </select>
              <button className="kicker w-full border border-ink px-4 py-3 hover:bg-ink hover:text-white">
                Create 1v1 challenge
              </button>
            </form>
          ) : (
            <p className="kicker text-neutral-500">Log in with a quiz profile to host a 1v1.</p>
          )}
        </section>
      </div>

      {openIndChallenges.length > 0 && (
        <section className="mb-8">
          <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">
            Open public 1v1 &amp; individual rooms
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {openIndChallenges.map((ch) => (
              <Link
                key={ch.id}
                href={`/quiz/challenge/${ch.id}`}
                className="border border-rule p-3 hover:border-ink"
              >
                <p className="headline text-xl">
                  {typeof ch.quiz === 'object' && ch.quiz ? ch.quiz.title : 'Quiz challenge'}
                </p>
                <p className="kicker text-neutral-500">
                  {ch.mode === 'random' ? 'Random 1v1' : 'Public individual'} ·{' '}
                  {(ch.players ?? []).length} joined
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="kicker inline-block bg-ink px-2 py-1 text-white">
            Public leagues &amp; short tournaments
          </h2>
          <div className="flex gap-2">
            <Link href="/quiz/tournaments" className={chip(!filterMode)}>
              All
            </Link>
            <Link href="/quiz/tournaments?mode=group" className={chip(filterMode === 'group')}>
              Groups
            </Link>
            <Link
              href="/quiz/tournaments?mode=individual"
              className={chip(filterMode === 'individual')}
            >
              Individuals
            </Link>
          </div>
        </div>
        {shown.length === 0 ? (
          <p className="kicker border border-rule p-4 text-neutral-500">
            No public leagues or tournaments yet. Start the first one below.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {shown.map((t) => {
              const count =
                t.participantMode === 'group' ? (t.groups ?? []).length : (t.players ?? []).length
              return (
                <Link
                  key={t.id}
                  href={`/quiz/tournaments/${t.id}`}
                  className="border border-rule p-4 hover:border-ink"
                >
                  <p className="kicker text-neutral-500">
                    {t.participantMode === 'group' ? 'Group' : 'Individual'}{' '}
                    {t.format === 'short-tournament' ? 'short tournament' : 'league'} · {t.status}
                  </p>
                  <p className="headline text-2xl">{t.title}</p>
                  <p className="kicker mt-1 text-neutral-500">
                    {(t.quizzes ?? []).length} rounds · {count}/{t.maxParticipants || 16}{' '}
                    {t.participantMode === 'group' ? 'groups' : 'players'}
                  </p>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {player && (
        <div className="grid gap-6 md:grid-cols-3">
          <form action={joinTournament} className="border border-ink p-4">
            <h2 className="kicker mb-2 border-b border-rule pb-1">Join by invite code</h2>
            <input
              name="code"
              required
              maxLength={6}
              placeholder="6-letter code"
              className="mb-2 w-full border border-ink p-2 uppercase"
            />
            {ownedGroups.length > 0 && (
              <select name="groupId" className="mb-2 w-full border border-ink p-2 text-sm">
                <option value="">Join as myself (or pick group)</option>
                {ownedGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Enter group: {g.name}
                  </option>
                ))}
              </select>
            )}
            <button className="kicker w-full bg-ink px-4 py-3 text-white hover:bg-accent">
              Join competition
            </button>
          </form>

          <form action={createTournament} className="border border-ink p-4 md:col-span-2">
            <h2 className="kicker mb-3 border-b border-rule pb-1">
              Create a league or short tournament
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="kicker mb-1 block">Title</label>
                <input
                  name="title"
                  required
                  maxLength={100}
                  placeholder="e.g. Friday Nairobi Tech Cup"
                  className="w-full border border-ink p-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="kicker mb-1 block">Description (optional)</label>
                <textarea name="description" rows={2} maxLength={500} className="w-full border border-ink p-2" />
              </div>
              <div>
                <label className="kicker mb-1 block">Format</label>
                <select name="format" className="w-full border border-ink p-2">
                  <option value="league">League (multi-round points)</option>
                  <option value="short-tournament">Short tournament (time-boxed)</option>
                </select>
              </div>
              <div>
                <label className="kicker mb-1 block">Who competes</label>
                <select name="participantMode" className="w-full border border-ink p-2">
                  <option value="individual">Individuals</option>
                  <option value="group">Groups (group vs group)</option>
                </select>
              </div>
              <div>
                <label className="kicker mb-1 block">Visibility</label>
                <select name="visibility" className="w-full border border-ink p-2">
                  <option value="public">Public (listed here)</option>
                  <option value="invite-only">Invite only (link or code)</option>
                </select>
              </div>
              <div>
                <label className="kicker mb-1 block">Max teams / players</label>
                <input
                  name="maxParticipants"
                  type="number"
                  min={2}
                  max={64}
                  defaultValue={16}
                  className="w-full border border-ink p-2"
                />
              </div>
              {ownedGroups.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="kicker mb-1 block">
                    Host group (optional, for Group leagues)
                  </label>
                  <select name="groupId" className="w-full border border-ink p-2">
                    <option value="">None / decide later</option>
                    {ownedGroups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="kicker mb-1 block">Starts (optional)</label>
                <input name="startsAt" type="datetime-local" className="w-full border border-ink p-2" />
              </div>
              <div>
                <label className="kicker mb-1 block">Ends (optional)</label>
                <input name="endsAt" type="datetime-local" className="w-full border border-ink p-2" />
              </div>
            </div>

            <fieldset className="mt-4">
              <legend className="kicker mb-2">Select quiz rounds (1 to 20)</legend>
              <div className="max-h-48 space-y-1 overflow-y-auto border border-rule p-2">
                {quizzes.map((q) => (
                  <label key={q.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="quizIds" value={q.id} />
                    <span>{q.title}</span>
                  </label>
                ))}
                {quizzes.length === 0 && (
                  <p className="kicker text-neutral-500">
                    No live quizzes yet.{' '}
                    <Link href="/quiz/create" className="underline">
                      Create one first.
                    </Link>
                  </p>
                )}
              </div>
            </fieldset>

            <button className="kicker mt-4 bg-ink px-5 py-3 text-white hover:bg-accent">
              Create competition
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
