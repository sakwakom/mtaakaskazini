/**
 * ChartGrid.tsx
 * Puts related ChartCards side by side on desktop: two columns from large screens, three from extra
 * large with cols={3}. Cards drop their bottom margin inside it. Wrap charts with similar insights
 * together (scoring, discipline, money). Server component.
 */
import type { ReactNode } from 'react'

export function ChartGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`mb-4 grid gap-4 lg:grid-cols-2 ${cols === 3 ? 'xl:grid-cols-3' : ''} [&>section]:mb-0`}>{children}</div>
}