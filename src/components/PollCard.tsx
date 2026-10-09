/**
 * PollCard.tsx
 * One poll in the /polls list: title (links to the poll), the organisation, topic, number of
 * questions and voters, when it closes, and a "Featured" mark for paid pinned polls.
 */
import Link from 'next/link'

const when = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Nairobi',
  })

export function PollCard({
  poll,
  closed,
  featured,
}: {
  poll: any
  closed: boolean
  featured?: boolean
}) {
  const org =
    typeof poll.organisation === 'object' && poll.organisation ? poll.organisation.name : null
  return (
    <article className={`border-b border-rule py-5 ${featured ? 'bg-neutral-50 px-3' : ''}`}>
      {featured && <p className="kicker text-accent">Featured</p>}
      <p className="kicker text-neutral-500">
        {[org, poll.topic].filter(Boolean).join(' · ') || 'Poll'}
      </p>
      <Link href={`/polls/${poll.slug}`}>
        <h2 className="headline text-2xl hover:underline md:text-3xl">{poll.title}</h2>
      </Link>
      <p className="kicker mt-2 text-neutral-500">
        {(poll.questions ?? []).length} question{(poll.questions ?? []).length === 1 ? '' : 's'} ·{' '}
        {poll.ballots ?? 0} voter{(poll.ballots ?? 0) === 1 ? '' : 's'}
        {poll.closesAt ? ` · ${closed ? 'closed' : 'closes'} ${when(poll.closesAt)}` : ''}
      </p>
      <Link
        href={`/polls/${poll.slug}`}
        className="kicker mt-3 inline-block border border-ink px-3 py-2 hover:bg-ink hover:text-white"
      >
        {closed ? 'See results' : 'Vote'}
      </Link>
    </article>
  )
}
