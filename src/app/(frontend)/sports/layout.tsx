/**
 * sports/layout.tsx
 * Two-column layout for everything under /sports: the feed or page on the left, and the
 * live score widget (the existing Livescore component) in a sticky right sidebar. On phones
 * the live score sits below the feed.
 */
import React from 'react'
import { Livescore } from '@/components/Livescore'

export default function SportsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0">{children}</div>
      <aside
        className="lg:sticky lg:top-4 lg:self-start lg:border-l lg:border-rule lg:pl-6"
        aria-label="Live scores"
      >
        <Livescore scroll />
      </aside>
    </div>
  )
}
