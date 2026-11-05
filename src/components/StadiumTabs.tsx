/**
 * StadiumTabs.tsx
 * The sub tab bar shared by every stadium page. Pass the key of the page you are on.
 */
import Link from 'next/link'

const TABS: [string, string, string][] = [
  ['overview', 'Overview', '/sports/stadiums'],
  ['pata', 'Pata Grao', '/sports/pata-grao'],
  ['usage', 'Usage patterns', '/sports/stadiums/analysis?view=usage'],
  ['fill', 'Fill and capacity', '/sports/stadiums/analysis?view=fill'],
  ['ownership', 'Ownership mix', '/sports/stadiums/analysis?view=ownership'],
  ['insights', 'Schools and constituencies', '/sports/stadiums/insights'],
  ['spend', 'Venue spend', '/sports/venue-spend'],
]

export function StadiumTabs({ current }: { current: string }) {
  return (
    <nav className="mb-5 flex gap-1 overflow-x-auto" aria-label="Stadium pages">
      {TABS.map(([k, label, href]) => (
        <Link
          key={k}
          href={href}
          aria-current={current === k ? 'page' : undefined}
          className={`kicker whitespace-nowrap border-b-4 px-3 py-3 ${current === k ? 'border-accent font-bold' : 'border-transparent hover:border-rule'}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
