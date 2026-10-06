/**
 * quiz/manage/[kind]/[id]/page.tsx
 * The prize and payout page for one quiz or series (kind = quiz or series). Shows the
 * prizes, every FINISHED period (and Overall, once closed) with its winners, a button to
 * create the payout records, and a form to mark each one paid with the method and reference.
 * Open or close the quiz (or end the series) here. Paid records are permanent.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { canManageDoc, idOf } from '@/lib/quizAccess'
import { PERIODS, PERIOD_LABEL, keyOfPeriod, kes, ordinal } from '@/lib/quizCore'
import { rankings } from '@/lib/quizRank'
import { createPayouts, markPaid, setStatus } from '../../../actions-manage'
import { QuizNav, QuizNotice } from '@/components/QuizNav'

export const dynamic = 'force-dynamic'

export default async function ManageScope({
  params,
  searchParams,
}: {
  params: Promise<{ kind: string; id: string }>
  searchParams: Promise<{ msg?: string }>
}) {
  const { kind, id } = await params
  const sp = await searchParams
  if (kind !== 'quiz' && kind !== 'series') notFound()
  const payload = await getPayloadClient()
  const doc: any = await payload
    .findByID({
      collection: kind === 'quiz' ? 'quizzes' : 'quiz-series',
      id: Number(id),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!doc || !(await canManageDoc(await getCurrentUser(), doc))) notFound()

  const back = `/quiz/manage/${kind}/${doc.id}`
  const ended = kind === 'quiz' ? doc.status === 'closed' : !!doc.ended
  const prizes: any[] = doc.prizes ?? []

  const att: any[] = (
    await payload.find({
      collection: 'quiz-attempts',
      where: {
        and: [
          { [kind]: { equals: doc.id } },
          { status: { equals: 'finished' } },
          { challenge: { exists: false } },
        ],
      },
      limit: 20000,
      pagination: false,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]
  const payouts: any[] = (
    await payload.find({
      collection: 'quiz-payouts',
      where: { [kind]: { equals: doc.id } },
      sort: '-createdAt',
      limit: 1000,
      pagination: false,
      depth: 1,
      overrideAccess: true,
    })
  ).docs as any[]

  const cards: { period: (typeof PERIODS)[number]; key: string }[] = []
  for (const p of PERIODS.filter((x) => prizes.some((z) => z.period === x))) {
    if (p === 'overall') {
      if (ended) cards.push({ period: p, key: 'overall' })
      continue
    }
    const field = p === 'daily' ? 'day' : p === 'weekly' ? 'week' : 'month'
    const keys = [...new Set(att.map((a) => a[field] as string))]
      .filter((k) => k < keyOfPeriod(p))
      .sort()
      .reverse()
      .slice(0, 12)
    keys.forEach((k) => cards.push({ period: p, key: k }))
  }
  const winners = await Promise.all(
    cards.map((c) => rankings({ kind, id: doc.id }, c.period, c.key)),
  )

  const btn = 'kicker bg-ink px-4 py-2 text-white hover:bg-accent'
  return (
    <div className="mx-auto max-w-3xl py-10">
      <p className="kicker">Prizes and payouts</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-4xl md:text-5xl">{doc.title}</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />

      <form action={setStatus} className="mb-6 flex flex-wrap items-center gap-3">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={doc.id} />
        <input type="hidden" name="back" value={back} />
        <span className="kicker">
          Status: {kind === 'quiz' ? doc.status : doc.ended ? 'ended' : 'running'}
        </span>
        {ended ? (
          <button name="value" value="live" className="kicker border border-ink px-3 py-2">
            Reopen
          </button>
        ) : (
          <button name="value" value="closed" className="kicker border border-ink px-3 py-2">
            {kind === 'quiz' ? 'Close the quiz' : 'End the series'}
          </button>
        )}
        <span className="kicker text-neutral-500">
          Overall prizes are created once it is closed.
        </span>
      </form>

      {prizes.length === 0 && (
        <p className="kicker mb-6 text-neutral-500">
          No prizes are set. Add them in the admin panel under this {kind}.
        </p>
      )}

      {cards.map((c, i) => {
        const rows = winners[i]
        const rowsPrizes = prizes
          .filter((z) => z.period === c.period)
          .sort((a, b) => a.place - b.place)
        const have = payouts.filter((p) => p.period === c.period && p.periodKey === c.key)
        const missing = rowsPrizes.some(
          (z) => rows[z.place - 1] && !have.some((p) => p.place === z.place),
        )
        return (
          <section key={`${c.period}-${c.key}`} className="mb-5 border border-rule p-3">
            <p className="headline text-2xl">
              {PERIOD_LABEL[c.period]} {c.key !== 'overall' ? c.key : ''}
            </p>
            {rowsPrizes.map((z) => {
              const w = rows[z.place - 1]
              return (
                <p key={z.place} className="text-sm">
                  {ordinal(z.place)}:{' '}
                  {w ? (
                    <strong>{w.username}</strong>
                  ) : (
                    <span className="text-neutral-500">no winner</span>
                  )}{' '}
                  ·{' '}
                  {[z.amountKes ? kes(z.amountKes) : '', z.gift ?? ''].filter(Boolean).join(' + ')}
                </p>
              )
            })}
            {missing && (
              <form action={createPayouts} className="mt-2">
                <input type="hidden" name="kind" value={kind} />
                <input type="hidden" name="id" value={doc.id} />
                <input type="hidden" name="period" value={c.period} />
                <input type="hidden" name="key" value={c.key} />
                <input type="hidden" name="back" value={back} />
                <button className={btn}>Create payout records</button>
              </form>
            )}
          </section>
        )
      })}

      <h2 className="kicker mb-2 mt-8 border-b border-ink pb-1">Payout records (permanent)</h2>
      {payouts.length === 0 ? (
        <p className="kicker text-neutral-500">None yet.</p>
      ) : (
        payouts.map((p) => (
          <div key={p.id} className="mb-3 border-b border-rule pb-3 text-sm">
            <p>
              <strong>
                {typeof p.player === 'object' && p.player ? p.player.username : idOf(p.player)}
              </strong>{' '}
              · {PERIOD_LABEL[p.period as keyof typeof PERIOD_LABEL]}{' '}
              {p.periodKey !== 'overall' ? p.periodKey : ''}, place {p.place} ·{' '}
              {[p.amountKes ? kes(p.amountKes) : '', p.gift ?? ''].filter(Boolean).join(' + ')}
            </p>
            {p.status === 'paid' ? (
              <p className="kicker text-green-600">
                Paid {p.paidAt ? new Date(p.paidAt).toLocaleDateString('en-GB') : ''} · {p.method}
                {p.reference ? ` · ${p.reference}` : ''}
                {p.note ? ` · ${p.note}` : ''}
              </p>
            ) : (
              <form action={markPaid} className="mt-1 flex flex-wrap items-center gap-2">
                <input type="hidden" name="payoutId" value={p.id} />
                <input type="hidden" name="back" value={back} />
                <select name="method" className="border border-ink p-1">
                  <option value="mpesa">M-Pesa</option>
                  <option value="bank">Bank</option>
                  <option value="cash">Cash</option>
                  <option value="gift">Gift handed over</option>
                  <option value="other">Other</option>
                </select>
                <input
                  name="reference"
                  maxLength={80}
                  placeholder="Reference, e.g. M-Pesa code"
                  className="border border-ink p-1"
                />
                <input
                  name="note"
                  maxLength={160}
                  placeholder="Note (optional)"
                  className="border border-ink p-1"
                />
                <button className={btn}>Mark as paid</button>
              </form>
            )}
          </div>
        ))
      )}
      <p className="kicker mt-6 text-neutral-500">
        Winners&apos; phone numbers are visible to editors and admins in the admin panel under Quiz
        players.
      </p>
      <p className="kicker mt-2">
        <Link href="/quiz/manage" className="underline">
          Back to Manage
        </Link>
      </p>
    </div>
  )
}
