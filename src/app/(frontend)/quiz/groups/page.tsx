/**
 * quiz/groups/page.tsx
 * My groups: the groups I belong to, a form to create a group, and a form to join one with an
 * invite code.
 */
import Link from 'next/link'
import { getPayloadClient } from '@/lib/articles'
import { requirePlayer } from '@/lib/quizAccess'
import { createGroup, joinGroup } from '../actions-groups'
import { QuizNav, QuizNotice } from '@/components/QuizNav'
import { COUNTY_OPTIONS } from '@/lib/counties'

export const dynamic = 'force-dynamic'

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string }>
}) {
  const sp = await searchParams
  const r = await requirePlayer()
  const head = (
    <>
      <p className="kicker">Quiz</p>
      <h1 className="headline mb-3 border-b border-ink pb-3 text-5xl">My groups</h1>
      <QuizNav />
      <QuizNotice msg={sp.msg} />
    </>
  )
  if (!r.ok)
    return (
      <div className="mx-auto max-w-2xl py-10">
        {head}
        <p className="mb-3">{r.message}</p>
        <Link
          href={r.message.startsWith('Please log') ? '/login' : '/quiz/profile'}
          className="kicker underline"
        >
          Continue
        </Link>
      </div>
    )

  const payload = await getPayloadClient()
  const groups = (
    await payload.find({
      collection: 'quiz-groups',
      where: { members: { equals: r.player.id } },
      limit: 50,
      depth: 0,
      overrideAccess: true,
    })
  ).docs as any[]

  return (
    <div className="mx-auto max-w-2xl py-10">
      {head}
      <p className="mb-6 text-neutral-700">
        Make a group of friends or colleagues, then challenge another group (up to 4 groups) on any
        quiz. Members also rank against each other inside the group.
      </p>
      <ul className="mb-8">
        {groups.map((g) => (
          <li key={g.id} className="border-b border-rule py-3">
            <Link href={`/quiz/groups/${g.id}`} className="headline text-2xl hover:underline">
              {g.name}
            </Link>{' '}
            <span className="kicker text-neutral-500">{(g.members ?? []).length} members</span>
          </li>
        ))}
        {groups.length === 0 && (
          <li className="kicker text-neutral-500">You are not in a group yet.</li>
        )}
      </ul>
      <div className="grid gap-6 md:grid-cols-2">
        <form action={createGroup}>
          <h2 className="kicker mb-2">Create a group</h2>
          <input
            name="name"
            required
            maxLength={40}
            placeholder="Group name"
            className="mb-2 w-full border border-ink p-2"
          />
          <select name="county" className="mb-2 w-full border border-ink p-2 text-sm">
            <option value="">Represent a Kenya county (optional)</option>
            {COUNTY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <label className="mb-3 flex items-start gap-2 text-xs text-neutral-700">
            <input type="checkbox" name="showOnCountyBoard" className="mt-0.5" />
            <span>
              List this group on the public County Groups leaderboard (no individual member names
              shown)
            </span>
          </label>
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Create</button>
        </form>
        <form action={joinGroup}>
          <h2 className="kicker mb-2">Join with an invite code</h2>
          <input
            name="code"
            required
            maxLength={6}
            placeholder="e.g. K7M2XQ"
            className="mb-2 w-full border border-ink p-2 uppercase"
          />
          <button className="kicker bg-ink px-4 py-3 text-white hover:bg-accent">Join</button>
        </form>
      </div>
    </div>
  )
}
