import type { Metadata } from 'next'
import { PitchCollectorDemo } from '@/components/dataEngine/PitchCollectorDemo'

export const metadata: Metadata = {
  title: 'Football Lineup Collector Demo',
  description:
    'Self-playing walkthrough showcasing Football Attacking, Defensive, and Set-Piece tagging using the position-grouped Lineup Grid instead of Pitch Map.',
}

export default function FootballLineupDemoPage() {
  return <PitchCollectorDemo sport="football" viewMode="lineup" />
}
