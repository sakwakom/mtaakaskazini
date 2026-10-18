/**
 * polls/[slug]/page.tsx
 * One poll. Shows the title, organisation, closing time and description, then depending on the
 * situation: the voting form (open, not voted yet, allowed to vote), a login prompt (login
 * required), a "you have voted" message, and the results with charts when the poll's results
 * rule allows it (after voting, always, or once closed). Owners, organisation managers and
 * editors can always see results and can preview polls that are not live.
 */
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayloadClient } from '@/lib/articles'
import { getCurrentUser } from '@/lib/auth'
import { canManageDoc } from '@/lib/quizAccess'
import { canSeeResults, pollState, tally } from '@/lib/polls'
import { getVotes, hasVoted, voterKey } from '@/lib/pollServer'
import { PollVoteForm } from '@/components/PollVoteForm'
import { PollResults } from '@/components/PollResults'
import { ShareButtons } from '@/components/ShareButtons'
import { FlashNotice } from '@/components/FlashNotice'
import type { Metadata } from 'next'
import { pageMeta } from '@/lib/seo'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const p: any = (
    await (
      await getPayloadClient()
    ).find({
      collection: 'polls',
      where: { and: [{ slug: { equals: slug } }, { status: { in: ['live', 'closed'] } }] },
      limit: 1,
      depth: 1,
    })
  ).docs[0]
  return p
    ? pageMeta({
        title: p.title,
        description: p.description || 'Vote and see the results.',
        path: `/polls/${p.slug}`,
        image: typeof p.heroImage === 'object' && p.heroImage ? p.heroImage.url : null,
      })
    : {}
}
export const dynamic = 'force-dynamic'
const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Africa/Nairobi',
  })

export default async function PollPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ msg?: string; results?: string }>
}) {
  const { slug } = await params
  const sp = await searchParams
  const payload = await getPayloadClient()
  const poll: any = (
    await payload.find({
      collection: 'polls',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 1,
      overrideAccess: true,
    })
  ).docs[0]
  if (!poll) notFound()

  const user: any = await getCurrentUser()
  const manager = await canManageDoc(user, { owner: poll.owner, organisation: poll.organisation })
  const state = pollState(poll)
  if (state === 'hidden' && !manager) notFound()

  const key = await voterKey(user)
  const voted = key ? await hasVoted(poll.id, key) : false
  const loginNeeded = poll.loginRequired !== false
  const allowed = loginNeeded ? !!user && !!user._verified : true
  const showForm = state === 'open' && !voted && allowed
  const seeAllowed = canSeeResults(poll.resultsVisibility, state, voted, manager)
  const showResults = seeAllowed && (voted || state === 'closed' || manager || sp.results === '1')
  const tallies = showResults ? (() => null)() : null
  const votes = showResults ? await getVotes(poll.id) : []
  const results = showResults ? (poll.questions ?? []).map((q: any) => tally(q, votes)) : tallies
  const org = typeof poll.organisation === 'object' && poll.organisation ? poll.organisation : null
  const host = (() => {
    try {
      return new URL(SITE).host
    } catch {
      return 'kaskazini'
    }
  })()

  return (
    <article className="mx-auto max-w-3xl py-10">
      <nav className="kicker mb-4 text-neutral-500">
        <Link href="/polls" className="hover:underline">
          Polls
        </Link>
        {poll.topic ? ` › ${poll.topic}` : ''}
      </nav>
      <FlashNotice msg={sp.msg} />
      {state === 'hidden' && (
        <p className="kicker mb-3 border-l-4 border-accent bg-neutral-50 p-3">
          Preview: this poll is {poll.status} and not public yet.
        </p>
      )}
      <p className="kicker text-neutral-500">
        {org ? `${org.name} · ` : ''}
        {state === 'open'
          ? poll.closesAt
            ? `Closes ${when(poll.closesAt)}`
            : 'Open'
          : state === 'upcoming'
            ? `Opens ${when(poll.opensAt)}`
            : 'Closed'}{' '}
        · {poll.ballots ?? 0} voter{(poll.ballots ?? 0) === 1 ? '' : 's'}
      </p>
      {typeof quiz.heroImage === 'object' && quiz.heroImage?.url && (
        <img src={quiz.heroImage.url} alt="" className="mb-5 w-full" />
      )}
      <h1 className="headline mb-3 text-5xl md:text-6xl">{poll.title}</h1>
      {poll.description && <p className="mb-6 text-lg text-neutral-700">{poll.description}</p>}

      {state === 'upcoming' && <p className="kicker mb-6">This poll has not opened yet.</p>}
      {voted && state === 'open' && (
        <p className="kicker mb-6 border-l-4 border-accent bg-neutral-50 p-3">
          You have voted.{' '}
          {seeAllowed ? 'Results are below.' : 'Results will show when the poll closes.'}
        </p>
      )}

      {state === 'open' && !voted && !allowed && (
        <p className="mb-6 border border-ink p-4">
          {user ? (
            'Please verify your email to vote.'
          ) : (
            <>
              Please{' '}
              <Link href="/login" className="underline">
                log in
              </Link>{' '}
              or{' '}
              <Link href="/signup" className="underline">
                create an account
              </Link>{' '}
              to vote.
            </>
          )}
        </p>
      )}

      {showForm && <PollVoteForm poll={poll} anonymous={!loginNeeded && !user} />}
      {state === 'open' && !voted && !showResults && seeAllowed && (
        <p className="kicker mt-4">
          <Link href={`/polls/${poll.slug}?results=1`} className="underline">
            See results without voting
          </Link>
        </p>
      )}
      {state === 'open' && !voted && !seeAllowed && (
        <p className="kicker mt-4 text-neutral-500">
          {poll.resultsVisibility === 'after-close'
            ? 'Results will show when the poll closes.'
            : 'Results show after you vote.'}
        </p>
      )}

      {showResults && results && (
        <section className="mt-8">
          <h2 className="kicker mb-4 inline-block bg-ink px-2 py-1 text-white">Results</h2>
          <PollResults poll={poll} tallies={results} host={host} />
        </section>
      )}

      <ShareButtons url={`${SITE}/polls/${poll.slug}`} title={poll.title} />
      {manager && (
        <p className="kicker mt-4">
          <Link href="/polls/manage" className="underline">
            Manage my polls
          </Link>
        </p>
      )}
    </article>
  )
}
