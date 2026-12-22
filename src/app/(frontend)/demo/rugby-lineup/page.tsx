import type { Metadata } from 'next'
import { PitchCollectorDemo } from '@/components/dataEngine/PitchCollectorDemo'

export const metadata: Metadata = {
  title: 'Rugby 15s Lineup Collector Demo',
  description:
    'Self-playing walkthrough showcasing Rugby 15s Try Attacking Sequence, Defensive Stand, Lineout & Maul, and Scrum & Discipline using the position-grouped Lineup Grid.',
}

export default function RugbyLineupDemoPage() {
  return <PitchCollectorDemo sport="rugby" viewMode="lineup" />
}
