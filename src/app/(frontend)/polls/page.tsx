import { pageMeta } from '@/lib/seo'
/**
 * polls/page.tsx
 * The polls list at /polls. Tabs for Open and Closed polls and a title search. On the Open tab,
 * polls with an active paid pin are shown first under "Featured". Closed means set to closed,
 * or past the closing date.
 */
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { isEditorOrAdmin } from '@/access/roles'
import { PollCard } from '@/components/PollCard'
import { AdSlot } from '@/components/AdSlot'
import { FlashNotice } from '@/components/FlashNotice'

export const metadata = pageMeta({
  title: 'Polls',
  description: 'Vote on sports, tech and community questions.',
  path: '/polls',
})
export const dynamic = 'force-dynamic'
const PAGE = 20
const CONTACT = process.env.NEXT_PUBLIC_ADS_EMAIL

export default async function PollsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; q?: string; page?: string; msg?: string }>
}) {
  const sp = await searchParams
  const user = await getCurrentUser()
  const payload = await getPayloadClient()
  const closed = sp.tab === 'closed'
  const q = (sp.q ?? '').trim().slice(0, 60)
  const page = Math.max(1, Number(sp.page) || 1)
  const now = new Date().toISOString()

  const openW: Where = {
    and: [
      { status: { equals: 'live' } },
      { or: [{ opensAt: { exists: false } }, { opensAt: { less_than_equal: now } }] },
      { or: [{ closesAt: { exists: false } }, { closesAt: { greater_than_equal: now } }] },
    ],
  }
  const closedW: Where = {
    or: [
      { status: { equals: 'closed' } },
      { and: [{ status: { equals: 'live' } }, { closesAt: { less_than: now } }] },
    ],
  }

  const pinned =
    !closed && page === 1
      ? ((
          await payload.find({
            collection: 'polls',
            where: { and: [openW, { pinnedUntil: { greater_than: now } }] },
            sort: '-pinnedUntil',
            limit: 5,
            depth: 1,
          })
        ).docs as any[])
      : []
  const and: Where[] = [closed ? closedW : openW]
  if (q) and.push({ title: { like: q } })
  if (pinned.length) and.push({ id: { not_in: pinned.map((p) => p.id) } })
  const res = await payload.find({
    collection: 'polls',
    where: { and },
    sort: closed ? '-closesAt' : '-createdAt',
    limit: PAGE,
    page,
    depth: 1,
  })

  const href = (p: Record<string, string | undefined>) => {
    const u = new URLSearchParams()
    Object.entries({ tab: closed ? 'closed' : undefined, q, ...p }).forEach(
      ([k, v]) => v && u.set(k, v),
    )
    const s = u.toString()
    return s ? `/polls?${s}` : '/polls'
  }
  const chip = (on: boolean) =>
    `kicker whitespace-nowrap border border-ink px-3 py-2 ${on ? 'bg-ink text-white' : 'hover:bg-neutral-100'}`

  return (
    <div className="py-10">
      <p className="kicker">Have your say</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl md:text-6xl">Polls</h1>
      <p className="mb-4 max-w-2xl text-neutral-700">
        Vote on sports, tech and community questions. Winners will be displayed Here. <br />
        You Can Create Your Own Polls & Share To Get Participants. <strong>Its Free!</strong>
      </p>
      <FlashNotice msg={sp.msg} />
      <p className="kicker mb-4">
        <Link href="/polls/create" className="bg-ink px-4 py-3 text-white hover:bg-accent">
          Create a poll (free)
        </Link>
        <Link href="/polls/manage" className="ml-4 underline">
          My polls
        </Link>
        {isEditorOrAdmin(user) && (
          <Link href="/Kaskazini/collections/polls" className="ml-4 underline">
            Manage in admin
          </Link>
        )}
      </p>
      <p className="kicker mb-4 text-neutral-500">
        Want your poll pinned to the top? Pinning is a paid option arranged with the editors
        {CONTACT ? (
          <>
            :{' '}
            <a href={`mailto:${CONTACT}`} className="underline">
              {CONTACT}
            </a>
          </>
        ) : (
          ''
        )}
        .
      </p>
      <AdSlot slot="category-top" />

      <div className="mb-3 flex gap-2">
        <Link href="/polls" className={chip(!closed)}>
          Open
        </Link>
        <Link href="/polls?tab=closed" className={chip(closed)}>
          Closed
        </Link>
      </div>
      <form action="/polls" className="mb-6 flex gap-2">
        {closed && <input type="hidden" name="tab" value="closed" />}
        <input
          name="q"
          defaultValue={q}
          placeholder="Search polls"
          className="min-w-0 flex-1 border border-ink p-2"
        />
        <button className="kicker bg-ink px-4 text-white">Search</button>
      </form>

      {pinned.length > 0 && (
        <section className="mb-4">
          <h2 className="kicker mb-1 inline-block bg-ink px-2 py-1 text-white">Featured</h2>
          {pinned.map((p) => (
            <PollCard key={p.id} poll={p} closed={false} featured />
          ))}
        </section>
      )}
      {res.docs.length === 0 && pinned.length === 0 ? (
        <p className="kicker">No polls here yet.</p>
      ) : (
        (res.docs as any[]).map((p) => <PollCard key={p.id} poll={p} closed={closed} />)
      )}

      <div className="mt-6 flex gap-2">
        {res.hasPrevPage && (
          <Link href={href({ page: String(page - 1) })} className={chip(false)}>
            Previous
          </Link>
        )}
        {res.hasNextPage && (
          <Link href={href({ page: String(page + 1) })} className={chip(false)}>
            Next
          </Link>
        )}
      </div>
    </div>
  )
}

