/**
 * PollCard.tsx
 * Pacer Dark Theme.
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
    <article
      className={`border-b border-dotted border-white/15 py-6 ${featured ? 'bg-white/5 px-4 border border-dotted' : ''}`}
    >
      {featured && (
        <p className="font-mono text-[10px] uppercase tracking-widest text-[#83c68e] mb-2">
          Featured
        </p>
      )}
      <p className="font-mono text-[11px] uppercase tracking-widest text-white/40 mb-2">
        {[org, poll.topic].filter(Boolean).join(' · ') || 'Poll'}
      </p>
      <Link href={`/polls/${poll.slug}`}>
        <h2 className="font-display text-[24px] uppercase leading-tight text-white hover:underline">
          {poll.title}
        </h2>
      </Link>
      <p className="font-mono text-[11px] uppercase tracking-widest mt-3 text-white/40">
        {(poll.questions ?? []).length} question{(poll.questions ?? []).length === 1 ? '' : 's'} ·{' '}
        {poll.ballots ?? 0} voter{(poll.ballots ?? 0) === 1 ? '' : 's'}
        {poll.closesAt ? ` · ${closed ? 'closed' : 'closes'} ${when(poll.closesAt)}` : ''}
      </p>
      <Link
        href={`/polls/${poll.slug}`}
        className="mt-4 inline-block font-mono text-[11px] uppercase tracking-widest border border-dotted border-white/30 px-4 py-2 text-white hover:border-white/60 transition-colors"
      >
        {closed ? 'See results' : 'Vote'}
      </Link>
    </article>
  )
}
