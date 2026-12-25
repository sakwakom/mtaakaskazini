/**
 * QuizNav.tsx
 * The small menu at the top of every quiz page, and the message box that shows the ?msg=
 * text sent back by the form actions.
 */
import Link from 'next/link'

const LINKS: [string, string][] = [
  ['/quiz', 'Quizzes'],
  ['/quiz/leaderboard', 'Leaderboard'],
  ['/quiz/counties', 'Counties'],
  ['/quiz/quests', 'Quests'],
  ['/quiz/tournaments', 'Leagues & 1v1'],
  ['/quiz/trivia-night', 'Trivia Night'],
  ['/quiz/create', 'Create'],
  ['/quiz/groups', 'My groups'],
  ['/quiz/profile', 'Profile and payouts'],
  ['/quiz/manage', 'Manage'],
]

export function QuizNav() {
  return (
    <nav className="kicker mb-6 flex flex-wrap gap-2 border-b border-rule pb-3" aria-label="Quiz">
      {LINKS.map(([h, l]) => (
        <Link
          key={h}
          href={h}
          className="border border-ink px-3 py-2 hover:bg-ink hover:text-white"
        >
          {l}
        </Link>
      ))}
    </nav>
  )
}

export function QuizNotice({ msg }: { msg?: string }) {
  if (!msg) return null
  return (
    <p role="status" className="kicker mb-4 border-l-4 border-accent bg-neutral-50 p-3">
      {msg.slice(0, 300)}
    </p>
  )
}
