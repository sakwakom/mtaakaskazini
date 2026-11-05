/**
 * SubTabs.tsx
 * A sub tab bar for a page, plus the tab lists for the coach and referee pages. Pass the tabs as
 * [key, label, href] and the key of the current page.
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
    <nav className="mb-5 flex gap-1 overflow-x-auto" aria-label={label}>
      {tabs.map(([k, text, href]) => (
        <Link
          key={k}
          href={href}
          aria-current={current === k ? 'page' : undefined}
          className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${current === k ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}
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
]
