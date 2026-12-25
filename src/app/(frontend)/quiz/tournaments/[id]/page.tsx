/**
 * quiz/tournaments/[id]/page.tsx
 * Detail view for one Group or Individual League / Short-term Tournament:
 * rounds with Play links, standings table (3/1/0 round points + score/speed tiebreak),
 * join control (public or by invite code), share bar, and creator Close button.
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
import { tournamentStandings } from '@/lib/quizRank'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { ShareBar } from '@/components/ShareBar'
import { closeTournament, joinTournament } from '../../actions-tournaments'
import { isEditorOrAdmin } from '@/access/roles'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const payload = await getPayloadClient()
  const t: any = await payload
    .findByID({ collection: 'quiz-tournaments', id: Number(id), depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!t || t.visibility !== 'public') return {}
  return pageMeta({
    title: t.title,
    description:
      t.description ||
      `${t.participantMode === 'group' ? 'Group' : 'Individual'} ${t.format === 'short-tournament' ? 'short tournament' : 'league'} on Kaskazini Intel.`,
    path: `/quiz/tournaments/${t.id}`,
  })
}

export default async function TournamentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { id } = await params
  const sp = await searchParams
  const st = await tournamentStandings(Number(id))
  if (!st) notFound()

  const { t, mode, groupRows, individualRows, attempts } = st
  const user: any = await getCurrentUser()
  const player: any = user ? await getPlayerFor(user.id) : null
  const payload = await getPayloadClient()
  const creator = !!player && sameId(t.createdBy, player.id)

  const roundIds = (t.quizzes ?? []).map(idOf).filter(Boolean)
  const roundsRes = roundIds.length
    ? await payload.find({
        collection: 'quizzes',
        where: { id: { in: roundIds } },
        limit: 50,
        depth: 0,
        overrideAccess: true,
      })
    : { docs: [] as any[] }
  const rounds = roundsRes.docs as any[]

  const myGroupsRes = player
    ? await payload.find({
        collection: 'quiz-groups',
        where: { owner: { equals: player.id } },
        limit: 20,
        depth: 0,
        overrideAccess: true,
      })
    : { docs: [] as any[] }
  const myGroups = myGroupsRes.docs as any[]
  const enteredGroupIds = new Set((t.groups ?? []).map((g: any) => String(idOf(g))))
  const enteredPlayerIds = new Set((t.players ?? []).map((p: any) => String(idOf(p))))

  const isMember =
    !!player &&
    (mode === 'group'
      ? groupRows.some((g) => g.groupId && enteredGroupIds.has(String(g.groupId))) &&
        myGroups.some((g) => enteredGroupIds.has(String(g.id)))
      : enteredPlayerIds.has(String(player.id)))
  // Check member membership even if player is not the group owner
  let inAnyEnteredGroup = isMember
  if (player && mode === 'group' && !inAnyEnteredGroup && enteredGroupIds.size) {
    const memberCheck = await payload.find({
      collection: 'quiz-groups',
      where: {
        and: [{ id: { in: [...enteredGroupIds].map(Number) } }, { members: { equals: player.id } }],
      },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    inAnyEnteredGroup = memberCheck.docs.length > 0
  }

  const canView = t.visibility === 'public' || creator || inAnyEnteredGroup || isEditorOrAdmin(user)
  const joinableGroups = myGroups.filter((g) => !enteredGroupIds.has(String(g.id)))
  const canJoin =
    t.status !== 'closed' &&
    ((mode === 'group' && joinableGroups.length > 0) ||
      (mode === 'individual' && !!player && !enteredPlayerIds.has(String(player.id))))

  const myPlayedRoundIds = new Set(
    player ? attempts.filter((a) => a.playerId === Number(player.id)).map((a) => a.quizId) : [],
  )

  return (
    <div className="mx-auto max-w-4xl py-10">
      <p className="kicker">
        {mode === 'group' ? 'Group' : 'Individual'}{' '}
        {t.format === 'short-tournament' ? 'short tournament' : 'league'} · {t.status} ·{' '}
        {t.visibility === 'public' ? 'public' : 'invite only'}
      </p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">{t.title}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      {t.description && <p className="mb-3 text-neutral-700">{t.description}</p>}
      <p className="kicker mb-2 text-neutral-500">
        {rounds.length} rounds · max {t.maxParticipants || 16}{' '}
        {mode === 'group' ? 'groups' : 'players'}
        {canView ? (
          <>
            {' '}
            · join code <strong>{t.joinCode}</strong>
          </>
        ) : null}
        {t.startsAt ? ` · starts ${new Date(t.startsAt).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' })}` : ''}
        {t.endsAt ? ` · ends ${new Date(t.endsAt).toLocaleString('en-GB', { timeZone: 'Africa/Nairobi' })}` : ''}
      </p>

      <ShareBar
        path={`/quiz/tournaments/${t.id}`}
        title={`Join "${t.title}" on Kaskazini Intel`}
        text={`Compete in ${t.title}${t.visibility === 'invite-only' && canView ? ` (code: ${t.joinCode})` : ''}`}
      />

      {canJoin && (
        <form action={joinTournament} className="mb-6 border border-ink bg-neutral-50 p-4">
          <input type="hidden" name="tournamentId" value={t.id} />
          <h2 className="kicker mb-2">
            {mode === 'group' ? 'Enter your group' : 'Join this competition'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {mode === 'group' && (
              <select name="groupId" required className="min-w-0 flex-1 border border-ink bg-white p-2">
                {joinableGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
            {t.visibility === 'invite-only' && (
              <input
                name="code"
                required
                maxLength={6}
                placeholder="Invite code"
                className="w-40 border border-ink bg-white p-2 uppercase"
              />
            )}
            <button className="kicker bg-ink px-4 py-2 text-white hover:bg-accent">Join</button>
          </div>
        </form>
      )}

      {!canView ? (
        <p className="border border-rule p-4 text-neutral-700">
          This competition is invite-only. Log in and enter the invite code above to join.
        </p>
      ) : (
        <>
          <section className="mb-8">
            <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Rounds</h2>
            <ul className="divide-y divide-rule border border-rule">
              {rounds.map((q, idx) => {
                const played = myPlayedRoundIds.has(Number(q.id))
                return (
                  <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 p-3">
                    <div>
                      <p className="kicker text-neutral-500">Round {idx + 1}</p>
                      <Link href={`/quiz/${q.slug}`} className="headline text-xl hover:underline">
                        {q.title}
                      </Link>
                    </div>
                    {t.status !== 'closed' && inAnyEnteredGroup ? (
                      played ? (
                        <span className="kicker text-green-700">Completed</span>
                      ) : (
                        <Link
                          href={`/quiz/${q.slug}/play?tournament=${t.id}`}
                          className="kicker bg-ink px-4 py-2 text-white hover:bg-accent"
                        >
                          Play round
                        </Link>
                      )
                    ) : (
                      <span className="kicker text-neutral-500">
                        {played ? 'Completed' : 'View only'}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="kicker mb-3 inline-block bg-ink px-2 py-1 text-white">Standings</h2>
            <p className="kicker mb-2 text-neutral-500">
              3 points for a round win · 1 point for a tied lead · tiebreaks: total score, then
              fastest time.
            </p>
            <div className="overflow-x-auto">
              {mode === 'group' ? (
                <table className="w-full text-sm">
                  <thead className="kicker border-b border-ink text-left">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Group</th>
                      <th className="py-2 pr-3 text-right">Table pts</th>
                      <th className="py-2 pr-3 text-right">Rounds</th>
                      <th className="py-2 pr-3 text-right">Sum avg</th>
                      <th className="py-2 text-right">Total score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groupRows.map((g, i) => (
                      <tr key={g.groupId} className="border-b border-rule">
                        <td className="py-2 pr-3">{i + 1}</td>
                        <td className="py-2 pr-3 font-medium">
                          {g.name}{' '}
                          {sameId(t.winnerGroup, g.groupId) && (
                            <span className="kicker ml-1 text-accent">Winner</span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-right font-bold">{g.leaguePoints}</td>
                        <td className="py-2 pr-3 text-right">{g.roundsPlayed}</td>
                        <td className="py-2 pr-3 text-right">{Math.round(g.avgSum)}</td>
                        <td className="py-2 text-right">{g.totalScore}</td>
                      </tr>
                    ))}
                    {groupRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="kicker py-4 text-neutral-500">
                          No groups entered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="w-full text-sm">
                  <thead className="kicker border-b border-ink text-left">
                    <tr>
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Player</th>
                      <th className="py-2 pr-3 text-right">Table pts</th>
                      <th className="py-2 pr-3 text-right">Rounds</th>
                      <th className="py-2 pr-3 text-right">Score</th>
                      <th className="py-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {individualRows.map((p, i) => (
                      <tr key={p.playerId} className="border-b border-rule">
                        <td className="py-2 pr-3">{i + 1}</td>
                        <td className="py-2 pr-3 font-medium">
                          {p.username}{' '}
                          {sameId(t.winnerPlayer, p.playerId) && (
                            <span className="kicker ml-1 text-accent">Winner</span>
                          )}
                        </td>
                        <td className="py-2 pr-3 text-right font-bold">{p.leaguePoints}</td>
                        <td className="py-2 pr-3 text-right">{p.roundsPlayed}</td>
                        <td className="py-2 pr-3 text-right">{p.totalScore}</td>
                        <td className="py-2 text-right">{fmtMs(p.totalMs)}</td>
                      </tr>
                    ))}
                    {individualRows.length === 0 && (
                      <tr>
                        <td colSpan={6} className="kicker py-4 text-neutral-500">
                          No players entered yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          {creator && t.status !== 'closed' && (
            <form action={closeTournament}>
              <input type="hidden" name="tournamentId" value={t.id} />
              <button className="kicker border border-ink px-4 py-3 hover:bg-ink hover:text-white">
                Close and crown the winner
              </button>
            </form>
          )}
        </>
      )}
    </div>
  )
}
