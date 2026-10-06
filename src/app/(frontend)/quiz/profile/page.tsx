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
import { kes, maskPhone, PERIOD_LABEL, type Period } from '@/lib/quizCore'
import { createProfile, requestPhoneCode, verifyPhoneCode } from '../actions-profile'
import { Turnstile } from '@/components/Turnstile'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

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
        <p className="mb-2 text-neutral-700">
          Quizzes are free and open to everyone. To play, register with your two names, a username
          and a phone number.
        </p>
        <p className="mb-4 text-neutral-700">
          Only your username is shown publicly. Your phone number stays private and is used only to
          contact prize winners. If you are under 18, please ask a parent or guardian before you
          register. Prizes for younger winners are handed to a parent or guardian.
        </p>
        <form action={createProfile}>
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
      </div>
    )
  }

  const payload = await getPayloadClient()
  const [attempts, pays] = await Promise.all([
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
  ])
  const paid = (pays.docs as any[])
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + (p.amountKes ?? 0), 0)
  const smsOn = process.env.NEXT_PUBLIC_SMS_ENABLED === 'true'

  return (
    <div className="mx-auto max-w-3xl py-10">
      {head}
      <p className="headline text-3xl">{player.username}</p>
      <p className="kicker text-neutral-500">
        {player.firstName} {player.lastName} · {maskPhone(player.phone)} ·{' '}
        {player.phoneVerified ? 'phone verified' : 'phone not verified'}
      </p>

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
