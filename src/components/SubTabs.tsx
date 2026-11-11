/**
 * SubTabs.tsx
 * A sub tab bar for a page. Active tabs use the accent blue.
 */
import Link from 'next/link'

export function SubTabs({
  tabs,
  current,
  label = 'Pages',
}: {
  tabs: [string, string, string][]
  current: string
  label?: string
}) {
  return (
    <nav className="mb-6 flex gap-2 overflow-x-auto border-b border-rule pb-px" aria-label={label}>
      {tabs.map(([k, text, href]) => (
        <Link
          key={k}
          href={href}
          aria-current={current === k ? 'page' : undefined}
          className={`kicker whitespace-nowrap border-b-2 px-4 py-3 transition-colors ${
            current === k
              ? 'border-accent font-bold text-text'
              : 'border-transparent text-neutral-500 hover:border-ink hover:text-text dark:hover:border-emerald-600'
          }`}
        >
          {text}
        </Link>
      ))}
    </nav>
  )
}

export const COACH_TABS: [string, string, string][] = [
  ['overview', 'Overview', '/sports/coaches'],
  ['licences', 'Licences', '/sports/coach-licences'],
  ['analysis', 'Tenure and retention', '/sports/coaches/analysis'],
  ['records', 'Records by tenure', '/sports/coaches/records'],
]

export const REF_TABS: [string, string, string][] = [
  ['overview', 'Overview', '/sports/referees'],
  ['analysis', 'Analysis', '/sports/referees/analysis'],
]

export const STARTUP_TABS: [string, string, string][] = [
  ['overview', 'Raises by niche', '/startups'],
  ['funding', 'Funding trend', '/startups/analysis?view=funding'],
  ['stages', 'Stages and sectors', '/startups/analysis?view=stages'],
  ['investors', 'Investors', '/startups/analysis?view=investors'],
  ['explorer', 'Explorer', '/startups/analysis?view=explorer'],
  ['directory', 'Directory', '/startups/directory'],
  ['list', 'List your startup', '/startups/list-yours'],
]
