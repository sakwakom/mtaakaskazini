/**
 * RaiseDetails.tsx
 * The details box for one raise: startup, round, instrument, amount or "Amount undisclosed" badge,
 * date, country, website, investors, notes, use of funds, and source link.
 */
import Link from 'next/link'
import { instrumentOf, roundOf, usd, type RaiseRow } from '@/lib/raises'

const when = (t: number) =>
  new Date(t).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })

export function RaiseDetails({ row }: { row: RaiseRow }) {
  const r = roundOf(row.round)
  const inst = instrumentOf(row.instrument)
  const numericAmount = row.hideAmount ? 0 : Number(row.amount) || 0
  const disclosed = row.hideAmount ? 0 : row.investors.reduce((a, i) => a + (i.amount ?? 0), 0)
  const rest = row.hideAmount ? 0 : numericAmount - disclosed

  return (
    <div
      className="rounded-[8px] border border-ink p-4 shadow-card"
      role="region"
      aria-label={`${row.startup} raise details`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="headline text-2xl">
          {row.slug ? (
            <Link
              href={`/startups/${row.slug}`}
              className="transition-colors hover:text-accent hover:underline"
            >
              {row.startup}
            </Link>
          ) : (
            row.startup
          )}
        </h4>
        <span className="kicker rounded-[4px] px-2 py-1 text-white" style={{ background: r.color }}>
          {r.label}
        </span>
        <span
          className="kicker rounded-[4px] border px-2 py-1"
          style={{ borderColor: inst.color, color: inst.color }}
        >
          {inst.label}
        </span>
        {row.hideAmount && (
          <span className="kicker rounded-[4px] border border-amber-400/70 bg-amber-500/15 px-2 py-1 text-amber-300">
            Amount undisclosed
          </span>
        )}
      </div>

      {row.hideAmount ? (
        <p className="mt-2 font-mono text-lg font-bold text-amber-300">
          Amount undisclosed ($0 in totals)
        </p>
      ) : (
        <p className="headline mt-1 text-3xl">{usd(numericAmount)}</p>
      )}

      <p className="kicker mt-1 text-neutral-500">
        {when(row.t)} · {row.niche}
        {row.country ? ` · ${row.country}` : ''}
        {row.dealStructure ? ` · ${row.dealStructure}` : ''}
        {row.fxProtected ? ' · FX-protected' : ''}
      </p>

      <h5 className="kicker mt-4 border-b border-rule pb-1">Investors &amp; Parties</h5>
      {row.investors.length === 0 ? (
        <p className="mt-2 text-sm text-neutral-500">Investors were not disclosed.</p>
      ) : (
        <ul className="mt-2 text-sm">
          {row.investors.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 border-b border-rule py-1">
              <span>
                {i.name}
                {i.role && i.role !== 'investor' && (
                  <span className="kicker ml-2 text-neutral-400">{i.role}</span>
                )}
                {i.lead && <span className="kicker ml-2 text-accent">Lead</span>}
              </span>
              <strong>{row.hideAmount || i.amount == null ? 'Undisclosed' : usd(i.amount)}</strong>
            </li>
          ))}
          {!row.hideAmount && disclosed > 0 && rest > 0 && (
            <li className="flex justify-between gap-3 py-1 text-neutral-500">
              <span>Other or undisclosed</span>
              <span>{usd(rest)}</span>
            </li>
          )}
        </ul>
      )}

      {row.useOfFunds && <p className="mt-3 text-sm text-neutral-700">{row.useOfFunds}</p>}
      {row.notes && <p className="mt-2 text-sm text-neutral-700">{row.notes}</p>}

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
