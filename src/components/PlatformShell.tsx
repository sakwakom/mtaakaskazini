/**
 * PlatformShell.tsx
 * The frame every ticket platform page shares, so the five pages look and work the same: a title,
 * a short "How to use this page" for basic users, the five tabs (Overview, By competition, By
 * team, Trends and prices, Free and gate-only) that keep the filters you chose, one filter form
 * (season, organiser, competition, men's or women's competitions, all matches or played only,
 * plus any page-specific selects passed as `extra`), and a strip of headline numbers. Server
 * component: the filters are a plain form that reloads the page.
 */
import Link from 'next/link'
import type { ReactNode } from 'react'
import { qs, type Filters } from '@/lib/ticketPlatformStats'

const sel = 'w-full border border-ink p-2 text-sm'
export const PLATFORM_TABS: [string, string][] = [
  ['/sports/ticket-platforms', 'Overview'],
  ['/sports/ticket-platforms/competitions', 'By competition'],
  ['/sports/ticket-platforms/teams', 'By team'],
  ['/sports/ticket-platforms/trends', 'Trends and prices'],
  ['/sports/ticket-platforms/free-and-gate', 'Free and gate-only'],
]

export function PlatformShell({
  path,
  title,
  intro,
  filters,
  seasons,
  organisers,
  comps,
  extra,
  summary,
  children,
}: {
  path: string
  title: string
  intro: string
  filters: Filters
  seasons: string[]
  organisers: string[]
  comps: { id: number; name: string }[]
  extra?: ReactNode
  summary?: { label: string; value: string | number }[]
  children: ReactNode
}) {
  const filtered = Boolean(
    filters.season ||
      filters.organiser ||
      filters.competition ||
      filters.gender ||
      filters.scope === 'played',
  )
  return (
    <div className="py-8">
      <h1 className="headline mb-3 border-b border-ink pb-4 text-5xl md:text-6xl">{title}</h1>
      <p className="mb-2 max-w-2xl text-neutral-700">{intro}</p>
      <p className="mb-4 max-w-2xl text-sm text-neutral-500">
        <strong>How to use this page:</strong> pick a season, organiser or competition in the
        filters and press Filter. Under every chart, read the <em>Quick read</em> line for the
        answer in one sentence, and <em>How to read it</em> if you want to know what the bars mean.
      </p>

      <nav className="mb-5 flex gap-1 overflow-x-auto" aria-label="Ticket platform pages">
        {PLATFORM_TABS.map(([href, label]) => (
          <Link
            key={href}
            href={qs(href, filters)}
            aria-current={href === path ? 'page' : undefined}
            className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${href === path ? 'border-[#0a7cff] font-bold' : 'border-transparent hover:border-rule'}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form action={path} className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <select
          name="season"
          defaultValue={filters.season ?? ''}
          className={sel}
          aria-label="Season"
        >
          <option value="">All seasons</option>
          {seasons.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          name="organiser"
          defaultValue={filters.organiser ?? ''}
          className={sel}
          aria-label="Organiser"
        >
          <option value="">All organisers</option>
          {organisers.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <select
          name="competition"
          defaultValue={filters.competition ?? ''}
          className={sel}
          aria-label="Competition"
        >
          <option value="">All competitions</option>
          {comps.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          name="gender"
          defaultValue={filters.gender ?? ''}
          className={sel}
          aria-label="Men or women"
        >
          <option value="">Men's, women's and mixed</option>
          <option value="men">Men's competitions</option>
          <option value="women">Women's competitions</option>
          <option value="mixed">Mixed competitions</option>
        </select>
        <select
          name="scope"
          defaultValue={filters.scope}
          className={sel}
          aria-label="Which matches"
        >
          <option value="all">All matches (played and upcoming)</option>
          <option value="played">Played matches only</option>
        </select>
        {extra}
        <div className="flex items-center gap-4">
          <button className="kicker bg-ink px-4 py-3 text-[#1a7f2e] hover:bg-accent">Filter</button>
          {filtered && (
            <Link href={path} className="kicker underline">
              Clear
            </Link>
          )}
        </div>
      </form>

      {summary && summary.length > 0 && (
        <dl className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {summary.map((s) => (
            <div key={s.label} className="border border-rule p-3">
              <dt className="kicker text-neutral-500">{s.label}</dt>
              <dd className="headline text-3xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {children}

      <p className="kicker mt-6 text-neutral-500">
        A match counts as using a platform when it is not free entry, is not gate-only and has a
        ticket platform recorded. Upcoming matches count, because the platform is chosen before the
        match. The home team is the team that uses the platform; a neutral-venue match counts for
        the platform and the competition but is not credited to either team. Averages need at least
        3 matches and describe groups of matches: they do not show that a platform caused anything.
      </p>
    </div>
  )
}
