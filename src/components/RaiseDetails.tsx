/**
 * RaiseDetails.tsx
 * The details box for one raise: startup, round, amount, date, country, website, each
 * investor with the amount they put in (lead investor marked), any undisclosed remainder,
 * notes, and the source with a link. Opens when a reader clicks a point on a niche chart,
 * or expands a startup in the explorer.
 */
import { roundOf, usd, type RaiseRow } from '@/lib/raises'
import Link from 'next/link'

const when = (t: number) =>
  new Date(t).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

export function RaiseDetails({ row }: { row: RaiseRow }) {
  const r = roundOf(row.round)
  const disclosed = row.investors.reduce((a, i) => a + (i.amount ?? 0), 0)
  const rest = row.amount - disclosed

  return (
    <div
      className="border border-ink p-4"
      role="region"
      aria-label={`${row.startup} raise details`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="headline text-2xl">
          {row.slug ? (
            <Link href={`/startups/${row.slug}`} className="transition-colors hover:text-accent hover:underline">
              {row.startup}
            </Link>
          ) : (
            row.startup
          )}
        </h4>
        <span className="kicker px-2 py-1 text-white" style={{ background: r.color }}>
          {r.label}
        </span>
      </div>
      <p className="headline mt-1 text-3xl">{usd(row.amount)}</p>
      <p className="kicker mt-1 text-neutral-500">
        {when(row.t)} · {row.niche}
        {row.country ? ` · ${row.country}` : ''}
      </p>

      <h5 className="kicker mt-4 border-b border-rule pb-1">Investors</h5>
      {row.investors.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-500">Investors were not disclosed.</p>
      ) : (
        <ul className="mt-2 text-sm">
          {row.investors.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 border-b border-rule py-1">
              <span>
                {i.name}
                {i.lead && <span className="kicker ml-2 text-accent">Lead</span>}
              </span>
              <strong>{i.amount != null ? usd(i.amount) : 'Undisclosed'}</strong>
            </li>
          ))}
          {disclosed > 0 && rest > 0 && (
            <li className="flex justify-between gap-3 py-1 text-neutral-500">
              <span>Other or undisclosed</span>
              <span>{usd(rest)}</span>
            </li>
          )}
        </ul>
      )}

      {row.notes && <p className="mt-3 text-sm text-neutral-700">{row.notes}</p>}

      <p className="kicker mt-3 text-neutral-500">
        Source:{' '}
        {row.sourceUrl ? (
          <a
            href={row.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="underline"
          >
            {row.source || 'Link'}
          </a>
        ) : (
          row.source || 'not listed'
        )}
        {row.website && (
          <>
            {' · '}
            <a
              href={row.website}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline"
            >
              Website
            </a>
          </>
        )}
      </p>
    </div>
  )
}
