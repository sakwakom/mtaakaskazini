/**
 * privacy/page.tsx
 * Plain-language privacy notice covering analytics, cookies, forms, quizzes, geo-hints,
 * Live Trivia Night, minor safeguarding, and observability error logs.
 */
import Link from 'next/link'

export const metadata = {
  title: 'Privacy',
  description:
    'What Kaskazini Intel collects when you read, play quizzes, vote, subscribe, or write to us, and why.',
}

const H = 'headline mb-2 mt-8 text-2xl leading-tight text-balance'

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl py-8">
      <p className="kicker text-neutral-600 dark:text-neutral-300">Last updated 25 December 2026</p>
      <h1 className="headline mb-4 text-5xl leading-[0.95] text-balance">Privacy</h1>
      <p className="mb-4">
        Kaskazini Intel collects as little as it can. This page lists what is stored, why, and how
        to ask for it to be corrected or removed.
      </p>

      <h2 className={H}>Reading the site</h2>
      <p className="mb-3">
        Our own tracker records which pages are viewed, how far a reader scrolls and how long a tab
        stays open. It uses an anonymous random ID kept in your browser session storage, which
        disappears when you close the tab, so it sets no cookies. It respects Do Not Track and
        Global Privacy Control. Your IP address is used briefly for rate limiting and abuse
        protection but is not stored as raw profile data.
      </p>

      <h2 className={H}>Quizzes, location hints, and Safe Play</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Guest &amp; Under-13 Safe Play:</strong> Players under 13 use Safe Play mode
          without creating a database profile, storing an email/phone number, or appearing on public
          leaderboards. Session scores remain strictly inside the browser.
        </li>
        <li>
          <strong>Teen (13–17) safeguarding:</strong> Accounts created by players aged 13–17 default
          to private (`publicLeaderboardOptIn: false`) and stay off public leaderboards and Elo
          standings until verified by a parent, guardian, or club.
        </li>
        <li>
          <strong>Quiz profiles &amp; phone numbers:</strong> Registered quiz accounts store your
          name, public username, and a private phone number used strictly to contact prize winners
          (or a guardian where applicable). Phone numbers are never shown publicly.
        </li>
        <li>
          <strong>Country &amp; Kenya county hints:</strong> To suggest your country or county for
          optional leaderboards and 1v1 country match banners, we read coarse CDN/edge headers
          without storing raw IP addresses. Nothing is saved to your profile until you explicitly
          confirm it. The public County Leaderboard displays only aggregate county totals and
          opted-in group totals—never individual player profiles.
        </li>
        <li>
          <strong>Live Trivia Night:</strong> Team/room names and quiz round scores entered during
          hosted trivia events are displayed on that event&apos;s scoreboard.
        </li>
      </ul>

      <h2 className={H}>Cookies</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Ticket clicks:</strong> A 30-minute cookie prevents duplicate click counts when
          you press Buy ticket. No identity or IP address is stored.
        </li>
        <li>
          <strong>Polls:</strong> Voting without logging in sets a cookie (<code>mk_voter</code>)
          for one year to limit repeat voting from the same browser.
        </li>
        <li>
          <strong>Login:</strong> Signing in sets the session cookie required to keep you logged in.
        </li>
      </ul>

      <h2 className={H}>Forms, accounts, and reliability logs</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Newsletter, contact &amp; startup submissions:</strong> Emails, messages, and
          submission profiles are used solely to deliver requested updates or editorial review.
        </li>
        <li>
          <strong>Error &amp; audit logs:</strong> We record server/client crash diagnostics and
          administrative audit events (such as route, error message, and request ID) to maintain
          service reliability. Passwords, secrets, and raw payment details are excluded.
        </li>
        <li>
          <strong>Spam protection:</strong> Public forms use Cloudflare Turnstile under
          Cloudflare&apos;s own privacy policy.
        </li>
      </ul>

      <h2 className={H}>Your choices &amp; data rights</h2>
      <p className="mb-3">
        You may request access to, correction of, or deletion of your personal data, or unsubscribe
        from communications at any time via the{' '}
        <Link href="/contact" className="text-accent transition-colors hover:underline">
          contact form
        </Link>
        . See also our{' '}
        <Link href="/terms" className="text-accent hover:underline">
          Terms
        </Link>
        ,{' '}
        <Link href="/dmca" className="text-accent hover:underline">
          DMCA &amp; Takedown Notice
        </Link>
        , and{' '}
        <Link href="/accessibility" className="text-accent hover:underline">
          Accessibility Statement
        </Link>
        .
      </p>
    </div>
  )
}