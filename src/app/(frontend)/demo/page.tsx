import type { Metadata } from 'next'
import { PitchCollectorDemo } from '@/components/dataEngine/PitchCollectorDemo'

export const metadata: Metadata = {
  title: 'Football Pitch Collector Demo',
  description:
    'Self-playing walkthrough showcasing Football Attacking Build-Up & Goal, Defensive Stand & Save, and Set-Piece & Discipline on the tactical Pitch Map.',
}

export default function DemoPage() {
  return <PitchCollectorDemo sport="football" viewMode="pitch" />
}
