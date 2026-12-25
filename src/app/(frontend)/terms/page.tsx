/**
 * terms/page.tsx
 * Original Terms of Use covering articles, interactive quizzes, embeds, and commercial scouting tools.
 */
import Link from 'next/link'

export const metadata = {
  title: 'Terms of Use',
  description: 'Rules for using Kaskazini Intel articles, quizzes, embeds, and scouting tools.',
}

const H = 'headline mb-2 mt-8 text-2xl leading-tight text-balance'

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <p className="kicker text-neutral-600 dark:text-neutral-300">Last updated 25 December 2026</p>
      <h1 className="headline mb-4 text-5xl leading-[0.95] text-balance">Terms of Use</h1>
      <p className="mb-4">
        By accessing Kaskazini Intel, you agree to use our reporting, match centres, funding
        trackers, quizzes, and scouting studios responsibly and in line with these terms.
      </p>

      <h2 className={H}>Editorial &amp; data accuracy</h2>
      <p className="mb-3">
        We work carefully to verify sports results, startup raises, and quiz questions, but live
        feeds and third-party disclosures can change. Informational trackers are provided as-is and
        do not constitute financial, legal, or wagering advice.
      </p>

      <h2 className={H}>Quizzes, competitions &amp; fair play</h2>
      <p className="mb-3">
        Automated bots, answer scraping, or tampering with quiz timing or scoring are prohibited
        and may result in disqualification from leaderboards or prizes. Players under 13 use Safe
        Play mode without public profiles.
      </p>

      <h2 className={H}>Embeds &amp; third-party links</h2>
      <p className="mb-3">
        Kaskazini Intel provides embeddable quiz widgets (<code>/quiz/embed/</code>) for partner
        sites. External websites embedding our widgets are responsible for their own content,
        advertising, and privacy practices. Outbound links and embedded charts belong to their
        respective providers; Kaskazini Intel disclaims responsibility for off-site content.
      </p>

      <h2 className={H}>Scouting Lab &amp; co-branding</h2>
      <p className="mb-3">
        Commercial Player Scout and Player Agent accounts may export visual cards according to
        their assigned tier permissions. Mandatory Kaskazini Intel attribution must remain intact
        on exported graphics, and paid tiers never override youth athlete safeguarding controls.
      </p>

      <h2 className={H}>Questions</h2>
      <p className="mb-3">
        Questions about these terms or commercial licensing can be sent through our{' '}
        <Link href="/contact" className="text-accent hover:underline">
          contact page
        </Link>
        .
      </p>
    </div>
  )
}
