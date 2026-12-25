/**
 * quiz/profile/page.tsx
 * The player's quiz profile. Without a profile: the registration form (first name, last name,
 * username, phone and a spam check; players of any age are welcome, with a note asking
 * younger players to check with a parent). With a profile: details (phone masked), the
 * dormant "verify phone" box (only when SMS is on), recent plays, and the payment history.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { getPlayerFor, idOf } from '@/lib/quizAccess'
import { computePlayerStats } from '@/lib/quizBadges'
import { kes, maskPhone, periodKeys, PERIOD_LABEL, type Period } from '@/lib/quizCore'
import { STREAK_SAVER_COST } from '@/lib/quizEconomy'
import { canUseStreakSaver, getNextRankProgress, normalizeRank } from '@/lib/quizProgression'
import { createProfile, requestPhoneCode, verifyPhoneCode } from '../actions-profile'
import { redeemStreakSaver } from '../actions-social'
import { Turnstile } from '@/components/Turnstile'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { BadgesGrid, RankBadge, RankProgressCard } from '@/components/RankBadge'
import { LocationConfirmCard } from '@/components/LocationConfirmCard'
import { AgeBandGate } from '@/components/AgeBandGate'
import { formatEloDisplay } from '@/lib/quizGeoElo'
import { SOLO_DEFAULT_RATING } from '@/lib/quizRatings'
import { getEloActivationStatus } from '@/lib/quizRank'

export const dynamic = 'force-dynamic'
const f = 'mb-3 w-full border border-ink p-2'

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const user: any = await getCurrentUser()
  const head = (
    <>
      <p className="kicker">Quiz</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">Profile and payouts</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
    </>
  )
  if (!user)
    return (
      <div className="mx-auto max-w-xl py-10">
        {head}
        <p>
          Please{' '}
          <Link href="/login" className="underline">
            log in
          </Link>{' '}
          first.
        </p>
      </div>
    )
  if (!user._verified)
    return (
      <div className="mx-auto max-w-xl py-10">
        {head}
        <p>Please verify your email first.</p>
      </div>
    )

  const player: any = await getPlayerFor(user.id)
  if (!player) {
    return (
      <div className="mx-auto max-w-xl py-10">
        {head}
        <AgeBandGate>
          <p className="mb-2 mt-4 text-neutral-700">
            Quizzes are free and open to everyone. To save progress, register with your two names, a
            username and a phone number.
          </p>
          <p className="mb-4 text-neutral-700">
            Only your username is shown publicly (if eligible). Your phone number stays private and
            is used only to contact prize winners.
          </p>
          <form id="quiz-profile-form" action={createProfile}>
            <div className="grid gap-x-3 sm:grid-cols-2">
              <input name="firstName" required placeholder="First name" className={f} />
              <input name="lastName" required placeholder="Last name" className={f} />
            </div>
            <input
              name="username"
              required
              placeholder="Public username (3 to 20 letters, numbers, _)"
              className={f}
            />
            <input
              name="phone"
              required
              type="tel"
              placeholder="Phone, e.g. 0712 345 678"
              className={f}
            />
            <Turnstile />
            <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">
              Create my profile
            </button>
          </form>
        </AgeBandGate>
      </div>
    )
  }

  const payload = await getPayloadClient()
  const [attempts, pays, stats, ledgerRes, eloStatus] = await Promise.all([
    payload.find({
      collection: 'quiz-attempts',
      where: { and: [{ player: { equals: player.id } }, { status: { equals: 'finished' } }] },
      sort: '-finishedAt',
      limit: 20,
      depth: 1,
      overrideAccess: true,
    }),
    payload.find({
      collection: 'quiz-payouts',
      where: { player: { equals: player.id } },
      sort: '-createdAt',
      limit: 100,
      depth: 0,
      overrideAccess: true,
    }),
    computePlayerStats(payload, player),
    payload.find({
      collection: 'quiz-points-ledger',
      where: { player: { equals: player.id } },
      sort: '-createdAt',
      limit: 10,
      depth: 0,
      overrideAccess: true,
    }),
    getEloActivationStatus(),
  ])
  const paid = (pays.docs as any[])
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + (p.amountKes ?? 0), 0)
  const smsOn = process.env.NEXT_PUBLIC_SMS_ENABLED === 'true'
  const rank = normalizeRank(player.rank)
  const progress = getNextRankProgress(stats)
  const badges: any[] = Array.isArray(player.badges) ? player.badges : []
  const pointsBalance = Math.max(0, Math.floor(Number(player.pointsBalance ?? 0)))
  const streakSaver = canUseStreakSaver({
    lastPlayedDay: player.lastPlayedDay,
    currentStreak: player.streakCount,
    todayKey: periodKeys().day,
  })
  const ledgerRows = (ledgerRes.docs ?? []) as any[]
  const eloInfo = formatEloDisplay(player.eloRating, player.eloMatches, eloStatus.active)

  return (
    <div className="mx-auto max-w-3xl py-10">
      {head}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <p className="headline text-3xl">{player.username}</p>
          <RankBadge rank={rank} />
        </div>
        <Link
          href={`/quiz/u/${encodeURIComponent(player.username)}`}
          className="kicker underline"
        >
          View public profile →
        </Link>
      </div>
      <p className="kicker mb-4 text-neutral-500">
        {player.firstName} {player.lastName} · {maskPhone(player.phone)} ·{' '}
        {player.phoneVerified ? 'phone verified' : 'phone not verified'}
      </p>

      <div className="mb-4 grid gap-3 sm:grid-cols-5">
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Solo Skill</p>
          <p className="headline text-3xl tabular-nums">
            {Math.round(Number(player.soloRating) || SOLO_DEFAULT_RATING)}
          </p>
          <p className="text-[11px] text-neutral-500">
            {Number(player.soloMatches ?? 0) < 5
              ? `Provisional (${Number(player.soloMatches ?? 0)}/5)`
              : `${Number(player.soloMatches ?? 0)} rated plays`}
          </p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">KI Points</p>
          <p className="headline text-3xl tabular-nums">{pointsBalance}</p>
          <p className="text-[11px] text-neutral-500">Helpers &amp; streak savers</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Daily streak</p>
          <p className="headline text-3xl tabular-nums">{Number(player.streakCount ?? 0)} days</p>
          <p className="text-[11px] text-neutral-500">Best: {Number(player.longestStreak ?? 0)} days</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">Accuracy</p>
          <p className="headline text-3xl tabular-nums">{stats.avgAccuracy}%</p>
          <p className="text-[11px] text-neutral-500">{stats.finishedPlays} finished</p>
        </div>
        <div className="border border-rule p-3">
          <p className="kicker text-neutral-500">1v1 Elo</p>
          <p className="headline text-2xl tabular-nums">
            {eloInfo.active ? eloInfo.label : 'Soon'}
          </p>
          <p className="text-[11px] text-neutral-500">
            {eloInfo.active
              ? `${Number(player.eloMatches ?? 0)} rated matches`
              : `${eloStatus.activeLast7Days}/${eloStatus.minThreshold} (7d active)`}
          </p>
        </div>
      </div>

      <RankProgressCard
        rank={progress.current.key}
        nextLabel={progress.next?.label ?? null}
        pct={progress.pct}
        missing={progress.missing}
      />

      <LocationConfirmCard
        initialCountry={player.country}
        initialCounty={player.county}
        initialConfirmed={Boolean(player.locationConfirmed)}
      />

      {streakSaver.allowed && (
        <div className="my-4 flex flex-wrap items-center justify-between gap-3 border border-accent bg-neutral-50 p-3">
          <p className="text-sm">
            You missed yesterday! Save your <strong>{player.streakCount}-day streak</strong> for{' '}
            <strong>{STREAK_SAVER_COST} KI Points</strong>.
          </p>
          <form action={redeemStreakSaver}>
            <button
              disabled={pointsBalance < STREAK_SAVER_COST}
              className="kicker bg-ink px-4 py-2 text-white hover:bg-accent disabled:opacity-40"
            >
              Use Streak Saver ({STREAK_SAVER_COST} pts)
            </button>
          </form>
        </div>
      )}

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">
        Badges ({badges.length})
      </h2>
      <BadgesGrid badges={badges} />

      {ledgerRows.length > 0 && (
        <>
          <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">Recent KI Points activity</h2>
          <ul className="mb-4 text-sm">
            {ledgerRows.map((entry) => (
              <li key={entry.id} className="flex justify-between border-b border-rule py-1.5">
                <span className="text-neutral-700">{String(entry.reason).replace(/-/g, ' ')}</span>
                <span className="tabular-nums font-bold">
                  {entry.delta > 0 ? `+${entry.delta}` : entry.delta} pts · bal {entry.balanceAfter}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {smsOn && !player.phoneVerified && (
        <div className="my-4 border border-rule p-3">
          <form action={requestPhoneCode}>
            <button className="kicker underline">Send me a verification code by SMS</button>
          </form>
          <form action={verifyPhoneCode} className="mt-2 flex gap-2">
            <input
              name="code"
              inputMode="numeric"
              placeholder="6-digit code"
              className="border border-ink p-2"
            />
            <button className="kicker bg-ink px-3 text-white">Verify</button>
          </form>
        </div>
      )}

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">
        Payment history · {kes(paid)} received
      </h2>
      {(pays.docs as any[]).length === 0 ? (
        <p className="kicker text-neutral-500">No prizes yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ink text-left">
                <th className="py-1 pr-3">Quiz</th>
                <th className="py-1 pr-3">Prize</th>
                <th className="py-1 pr-3">Amount</th>
                <th className="py-1 pr-3">Status</th>
                <th className="py-1">Reference</th>
              </tr>
            </thead>
            <tbody>
              {(pays.docs as any[]).map((p) => (
                <tr key={p.id} className="border-b border-rule">
                  <td className="py-2 pr-3">{p.scopeTitle}</td>
                  <td className="py-2 pr-3">
                    {PERIOD_LABEL[p.period as Period]}{' '}
                    {p.periodKey !== 'overall' ? p.periodKey : ''}, place {p.place}
                  </td>
                  <td className="py-2 pr-3">
                    {[p.amountKes ? kes(p.amountKes) : '', p.gift ?? '']
                      .filter(Boolean)
                      .join(' + ')}
                  </td>
                  <td className="py-2 pr-3">
                    {p.status === 'paid'
                      ? `Paid ${p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-GB') : ''}`
                      : 'Pending'}
                  </td>
                  <td className="py-2">
                    {p.method ? `${p.method}${p.reference ? ` · ${p.reference}` : ''}` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">Recent plays</h2>
      <ul>
        {(attempts.docs as any[]).map((a) => (
          <li key={a.id} className="flex justify-between border-b border-rule py-2 text-sm">
            <span>
              {typeof a.quiz === 'object' && a.quiz ? (
                <Link href={`/quiz/${a.quiz.slug}`} className="underline">
                  {a.quiz.title}
                </Link>
              ) : (
                idOf(a.quiz)
              )}
              {a.challenge ? ' (group challenge)' : ''}
            </span>
            <strong>{a.score} pts</strong>
          </li>
        ))}
        {(attempts.docs as any[]).length === 0 && (
          <li className="kicker text-neutral-500">Nothing played yet.</li>
        )}
      </ul>
    </div>
  )
}
