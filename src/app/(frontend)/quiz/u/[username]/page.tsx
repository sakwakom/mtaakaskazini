/**
 * quiz/u/[username]/page.tsx
 * Public player profile showing ONLY public fields: username, Kurutu -> Stude -> Master -> Otero
 * rank badge & progress, daily streak, persistent earned badges, followers, lifetime summary stats,
 * and published quizzes. NEVER exposes phone number, email, first name, or last name.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf, sameId } from '@/lib/quizAccess'
import { computePlayerStats } from '@/lib/quizBadges'
import { getNextRankProgress, normalizeRank } from '@/lib/quizProgression'
import { pageMeta } from '@/lib/seo'
import { QuizNav } from '@/components/QuizNav'
import { BadgesGrid, RankProgressCard, RankBadge } from '@/components/RankBadge'
import { FollowButton } from '@/components/QuizSocialButtons'
import { ShareBar } from '@/components/ShareBar'
import { formatEloDisplay } from '@/lib/quizGeoElo'
import { getEloActivationStatus } from '@/lib/quizRank'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>
}): Promise<Metadata> {
  const { username } = await params
  return pageMeta({
    title: `${username} — Quiz Profile`,
    description: `Rank, badges, streak, and quiz stats for ${username} on Kaskazini Intel.`,
    path: `/quiz/u/${encodeURIComponent(username)}`,
  })
}

export default async function PublicPlayerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const { username } = await params
  const clean = decodeURIComponent(username).trim().toLowerCase()
  const payload = await getPayloadClient()

  const found = await payload.find({
    collection: 'quiz-players',
    where: { usernameLower: { equals: clean } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const player: any = found.docs[0]
  if (!player) notFound()

  const [stats, user, createdRes, eloStatus] = await Promise.all([
    computePlayerStats(payload, player),
    getCurrentUser().catch(() => null),
    payload.find({
      collection: 'quizzes',
      where: {
        and: [
          { owner: { equals: idOf(player.user) } },
          { status: { equals: 'live' } },
          { visibility: { equals: 'public' } },
        ],
      },
      sort: '-createdAt',
      limit: 20,
      depth: 0,
      overrideAccess: true,
    }),
    getEloActivationStatus(),
  ])

  const viewerPlayer: any = user ? await getPlayerFor(user.id).catch(() => null) : null
  const followerIds: any[] = Array.isArray(player.followers) ? player.followers.map(idOf) : []
  const isFollowing = viewerPlayer ? followerIds.some((id) => sameId(id, viewerPlayer.id)) : false
  const isSelf = viewerPlayer ? sameId(viewerPlayer.id, player.id) : false

  const rank = normalizeRank(player.rank)
  const progress = getNextRankProgress(stats)
  const badges: any[] = Array.isArray(player.badges) ? player.badges : []
  const createdQuizzes = (createdRes.docs ?? []) as any[]
  const eloInfo = formatEloDisplay(player.eloRating, player.eloMatches, eloStatus.active)
  const confirmedPlace = player.locationConfirmed
    ? [player.county, player.country].filter(Boolean).join(', ')
    : null

  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">
        Quiz Player
        {confirmedPlace ? ` · ${confirmedPlace}` : ''}
        {eloInfo.active ? ` · Elo ${eloInfo.label}` : ''}
      </p>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-ink pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="headline text-4xl md:text-5xl">{player.username}</h1>
          <RankBadge rank={rank} />
        </div>
        {!isSelf && (
          <FollowButton
            username={player.username}
            initialCount={followerIds.length}
            initialFollowing={isFollowing}
          />
        )}
      </div>
      <QuizNav />

      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Quizzes</p>
          <p className="headline text-3xl tabular-nums">{stats.finishedPlays}</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Accuracy</p>
          <p className="headline text-3xl tabular-nums">{stats.avgAccuracy}%</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Streak</p>
          <p className="headline text-3xl tabular-nums">
            {Number(player.streakCount ?? 0)}d
          </p>
          <p className="text-[11px] text-neutral-500">Best: {Number(player.longestStreak ?? 0)}d</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Total Points</p>
          <p className="headline text-3xl tabular-nums">{stats.totalScore.toLocaleString()}</p>
        </div>
      </div>

      <RankProgressCard
        rank={progress.current.key}
        nextLabel={progress.next?.label ?? null}
        pct={progress.pct}
        missing={progress.missing}
      />

      <ShareBar
        path={`/quiz/u/${encodeURIComponent(player.username)}`}
        title={`${player.username} (${progress.current.label}) on Kaskazini Intel Quizzes`}
      />

      <section className="mt-8">
        <h2 className="kicker mb-3 border-b border-ink pb-1">
          Badges ({badges.length})
        </h2>
        <BadgesGrid badges={badges} />
      </section>

      <section className="mt-8">
        <h2 className="kicker mb-3 border-b border-ink pb-1">
          Published quizzes ({createdQuizzes.length})
        </h2>
        {createdQuizzes.length === 0 ? (
          <p className="kicker text-neutral-500">No published quizzes yet.</p>
        ) : (
          <ul>
            {createdQuizzes.map((q) => (
              <li
                key={q.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-2 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/quiz/${q.slug}`} className="font-bold underline">
                    {q.title}
                  </Link>
                  {q.editorsPick && (
                    <span className="border border-accent px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                      Editor&apos;s Pick
                    </span>
                  )}
                </div>
                <span className="kicker text-neutral-500 tabular-nums">
                  {Number(q.playCount ?? 0)} plays · {Number(q.kudosCount ?? 0)} kudos
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
