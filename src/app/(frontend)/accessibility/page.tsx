/**
 * accessibility/page.tsx
 * Accessibility commitment and feedback instructions.
 */
import Link from 'next/link'

export const metadata = {
  title: 'Accessibility',
  description: 'Kaskazini Intel accessibility standards, keyboard support, and feedback channel.',
}

const H = 'headline mb-2 mt-8 text-2xl leading-tight text-balance'

export default function AccessibilityPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <p className="kicker text-neutral-600 dark:text-neutral-300">Last updated 25 December 2026</p>
      <h1 className="headline mb-4 text-5xl leading-[0.95] text-balance">Accessibility</h1>
      <p className="mb-4">
        Kaskazini Intel aims to make East African journalism, sports data, funding trackers, and
        quizzes usable by everyone, including readers relying on keyboards, zoom, or screen
        readers.
      </p>

      <h2 className={H}>What we prioritise</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>Readable contrast across light and dark reading themes.</li>
        <li>Logical heading hierarchy, semantic tables, and descriptive link labels.</li>
        <li>Keyboard-navigable menus, quiz controls, and forms.</li>
        <li>Respect for reduced-motion preferences and browser text scaling.</li>
      </ul>

      <h2 className={H}>Report an issue</h2>
      <p className="mb-3">
        If you encounter a barrier anywhere on the site—including an embedded quiz, chart, or live
        score view—please let us know via the{' '}
        <Link href="/contact" className="text-accent hover:underline">
          contact form
        </Link>{' '}
        with the page URL and a short description of what happened.
      </p>
    </div>
  )
}
