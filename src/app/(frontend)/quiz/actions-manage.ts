/**
 * actions-manage.ts
 * Actions for quiz owners, organisation managers and editors: open or close a quiz (or end a
 * series), create the payout records for a finished period (who won which prize), and mark
 * a payout as paid with the method and reference. Paid records are permanent. Every action
 * checks that the person may manage that quiz or series.
 */
'use server'

import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { canManageDoc, idOf } from '@/lib/quizAccess'
import { PERIODS, keyOfPeriod, type Period } from '@/lib/quizCore'
import { rankings } from '@/lib/quizRank'
import { go, safeBack } from '@/lib/quizNav'

async function scopeDoc(kind: string, id: number) {
  if (kind !== 'quiz' && kind !== 'series') return null
  const payload = await getPayloadClient()
  const doc: any = await payload
    .findByID({
      collection: kind === 'quiz' ? 'quizzes' : 'quiz-series',
      id,
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  return doc ? { payload, doc, kind: kind as 'quiz' | 'series' } : null
}

export async function setStatus(form: FormData) {
  const back = safeBack(form.get('back'), '/quiz/manage')
  const user = await getCurrentUser()
  const s = await scopeDoc(String(form.get('kind')), Number(form.get('id')))
  if (!s || !(await canManageDoc(user, s.doc))) go(back, 'You cannot manage that.')
  const value = String(form.get('value'))
  if (s.kind === 'quiz') {
    if (!['live', 'closed'].includes(value)) go(back)
    await s.payload.update({
      collection: 'quizzes',
      id: s.doc.id,
      data: { status: value } as any,
      overrideAccess: true,
    })
  } else {
    await s.payload.update({
      collection: 'quiz-series',
      id: s.doc.id,
      data: { ended: value === 'closed' } as any,
      overrideAccess: true,
    })
  }
  go(back, value === 'closed' ? 'Closed. Overall prizes can now be created.' : 'Reopened.')
}

export async function createPayouts(form: FormData) {
  const back = safeBack(form.get('back'), '/quiz/manage')
  const user = await getCurrentUser()
  const s = await scopeDoc(String(form.get('kind')), Number(form.get('id')))
  if (!s || !(await canManageDoc(user, s.doc))) go(back, 'You cannot manage that.')
  const period = String(form.get('period')) as Period
  const key = String(form.get('key'))
  if (!PERIODS.includes(period)) go(back)

  const ended = s.kind === 'quiz' ? s.doc.status === 'closed' : !!s.doc.ended
  if (period === 'overall' ? !ended || key !== 'overall' : !(key < keyOfPeriod(period)))
    go(back, 'That period has not finished yet.')

  const prizes: any[] = (s.doc.prizes ?? []).filter((p: any) => p.period === period)
  const rows = await rankings({ kind: s.kind, id: s.doc.id }, period, key)
  let created = 0
  for (const pr of prizes) {
    const w = rows[pr.place - 1]
    if (!w) continue
    const exists = await s.payload.count({
      collection: 'quiz-payouts',
      where: {
        and: [
          { [s.kind]: { equals: s.doc.id } },
          { period: { equals: period } },
          { periodKey: { equals: key } },
          { place: { equals: pr.place } },
        ],
      },
      overrideAccess: true,
    })
    if (exists.totalDocs) continue
    await s.payload.create({
      collection: 'quiz-payouts',
      data: {
        [s.kind]: s.doc.id,
        scopeTitle: s.doc.title,
        period,
        periodKey: key,
        place: pr.place,
        player: w.playerId,
        amountKes: pr.amountKes ?? undefined,
        gift: pr.gift ?? undefined,
        status: 'pending',
      } as any,
      overrideAccess: true,
    })
    created++
  }
  go(back, created ? `Created ${created} payout record(s).` : 'Nothing new to create.')
}

export async function markPaid(form: FormData) {
  const back = safeBack(form.get('back'), '/quiz/manage')
  const user: any = await getCurrentUser()
  const payload = await getPayloadClient()
  const p: any = await payload
    .findByID({
      collection: 'quiz-payouts',
      id: Number(form.get('payoutId')),
      depth: 0,
      overrideAccess: true,
    })
    .catch(() => null)
  if (!p) go(back, 'Payout not found.')
  const doc: any = p.quiz
    ? await payload
        .findByID({ collection: 'quizzes', id: idOf(p.quiz), depth: 0, overrideAccess: true })
        .catch(() => null)
    : await payload
        .findByID({ collection: 'quiz-series', id: idOf(p.series), depth: 0, overrideAccess: true })
        .catch(() => null)
  if (!doc || !(await canManageDoc(user, doc))) go(back, 'You cannot manage that.')
  if (p.status === 'paid') go(back, 'Already marked as paid.')
  const method = ['mpesa', 'bank', 'cash', 'gift', 'other'].includes(String(form.get('method')))
    ? String(form.get('method'))
    : 'other'
  await payload.update({
    collection: 'quiz-payouts',
    id: p.id,
    overrideAccess: true,
    data: {
      status: 'paid',
      paidAt: new Date().toISOString(),
      paidBy: user.id,
      method,
      reference: String(form.get('reference') ?? '').slice(0, 80),
      note: String(form.get('note') ?? '').slice(0, 160),
    } as any,
  })
  go(back, 'Marked as paid. The record is permanent.')
}
