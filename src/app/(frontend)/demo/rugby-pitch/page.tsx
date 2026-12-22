import type { Metadata } from 'next'
import { PitchCollectorDemo } from '@/components/dataEngine/PitchCollectorDemo'

export const metadata: Metadata = {
  title: 'Rugby 15s Pitch Collector Demo',
  description:
    'Self-playing walkthrough showcasing Rugby 15s Try Attacking Sequence, Defensive Stand, Lineout & Maul, and Scrum & Discipline on the tactical Pitch Map.',
}

export default function RugbyPitchDemoPage() {
  return <PitchCollectorDemo sport="rugby" viewMode="pitch" />
}
