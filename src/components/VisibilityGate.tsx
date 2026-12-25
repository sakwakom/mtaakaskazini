import React from 'react'
import { getSiteControls } from '@/lib/siteControlsServer'
import { isSectionEnabled, type SectionControlKey, type SiteControlsState } from '@/lib/siteControls'

export async function VisibilityGate({
  sectionKey,
  controls,
  children,
}: {
  sectionKey: SectionControlKey
  controls?: SiteControlsState
  children: React.ReactNode
}) {
  const effective = controls ?? (await getSiteControls())
  if (!isSectionEnabled(effective, sectionKey)) return null
  return <>{children}</>
}
