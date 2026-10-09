/**
 * polls/manage/page.tsx
 * My polls: polls I created and polls of organisations I manage (editors and admins see all),
 * with their status, voters, a link to the results, and Close or Reopen buttons.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { managedOrgs } from '@/lib/quizAccess'
import { setPollStatus } from '../actions'
import { FlashNotice } from '@/components/FlashNotice'
import { pollState } from '@/lib/polls'

export const dynamic = 'force-dynamic'

export default async function ManagePolls({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const user: any = await getCurrentUser()
  const head = (
    <>
      <p className="kicker">Polls</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">My polls</h1>
      <FlashNotice msg={sp.msg} />
    </>
  )
  if (!user)
    return (
      <div className="mx-auto max-w-3xl py-10">
        {head}
        <p>
          Please{' '}
          <Link href="/login" className="underline">
            log in
          </Link>
          .
        </p>
      </div>
    )

  const payload = await getPayloadClient()
  const orgs = await managedOrgs(user)
  const mine: any[] = [
    { owner: { equals: user.id } },
    ...(orgs.length ? [{ organisation: { in: orgs.map((o) => o.id) } }] : []),
  ]
  const res = await payload.find({
    collection: 'polls',
    where: isEditorOrAdmin(user) ? {} : { or: mine },
    sort: '-createdAt',
    limit: 100,
    depth: 0,
    overrideAccess: true,
  })

  return (
    <div className="mx-auto max-w-3xl py-10">
      {head}
      <p className="kicker mb-4">
        <Link href="/polls/create" className="underline">
          Create a poll
        </Link>{' '}
        ·{' '}
        <Link href="/polls" className="underline">
          All polls
        </Link>
      </p>
      {(res.docs as any[]).length === 0 && <p className="kicker">You have no polls yet.</p>}
      {(res.docs as any[]).map((p) => {
        const st = pollState(p)
        return (
          <div
            key={p.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-rule py-3"
          >
            <div>
              <Link href={`/polls/${p.slug}`} className="headline text-xl hover:underline">
                {p.title}
              </Link>
              <p className="kicker text-neutral-500">
                {p.status === 'pending' ? 'Waiting for an editor' : st} · {p.ballots ?? 0} voters
              </p>
            </div>
            {(p.status === 'live' || p.status === 'closed') && (
              <form action={setPollStatus}>
                <input type="hidden" name="pollId" value={p.id} />
                <button
                  name="value"
                  value={p.status === 'closed' ? 'live' : 'closed'}
                  className="kicker border border-ink px-3 py-2 hover:bg-ink hover:text-white"
                >
                  {p.status === 'closed' ? 'Reopen' : 'Close poll'}
                </button>
              </form>
            )}
          </div>
        )
      })}
      <p className="kicker mt-6 text-neutral-500">
        To hide or merge open answers, ask an editor, or edit the poll in the admin panel if you are
        staff.
      </p>
    </div>
  )
}
