/**
 * privacy/page.tsx
 * Plain-language privacy notice. Every statement here is taken from what the code does (tracker,
 * /hit, ticket clicks, polls, forms). Update it when any of those change.
 */
import Link from 'next/link'

export const metadata = {
  title: 'Privacy',
  description: 'What Kaskazini Intel collects when you read, vote, subscribe or write to us, and why.',
}

const H = 'headline mb-2 mt-8 text-2xl leading-tight text-balance'

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <p className="kicker text-neutral-600 dark:text-neutral-300">Last updated 11 November 2026</p>
      <h1 className="headline mb-4 text-5xl leading-[0.95] text-balance">Privacy</h1>
      <p className="mb-4">
        Kaskazini Intel collects as little as it can. This page lists what is stored, why, and how to
        ask for it to be removed.
      </p>

      <h2 className={H}>Reading the site</h2>
      <p className="mb-3">
        Our own tracker records which pages are viewed, how far a reader scrolls and how long a tab
        stays open. It uses an anonymous random ID kept in your browser session storage, which
        disappears when you close the tab, so it sets no cookies. It respects Do Not Track and Global
        Privacy Control. Your IP address is used to limit abuse but is never stored. Page-view records
        are deleted after a set number of days.
      </p>

      <h2 className={H}>Cookies</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Ticket clicks.</strong> When you press a Buy ticket button, a cookie lasting 30
          minutes stops the same click being counted twice. We record the match, competition, ticket
          platform and where the button was. We do not store your IP address or identity.
        </li>
        <li>
          <strong>Polls.</strong> If you vote without logging in, a cookie called mk_voter, lasting
          one year, stops the same browser voting twice.
        </li>
        <li>
          <strong>Login.</strong> Logging in sets the cookie needed to keep you signed in.
        </li>
      </ul>

      <h2 className={H}>When you give us details</h2>
      <ul className="mb-3 list-disc space-y-2 pl-6">
        <li>
          <strong>Newsletter and notifications:</strong> your email address and how often you want
          mail.
        </li>
        <li>
          <strong>Accounts:</strong> your name, email address and a password, which is stored hashed.
          Creating an account also adds your email to the weekly newsletter.
        </li>
        <li>
          <strong>Contact form:</strong> your name, email, phone number and message. Editors read it,
          and it may be emailed to us.
        </li>
        <li>
          <strong>List your startup:</strong> the profile you submit, plus a contact email that only
          staff can see.
        </li>
      </ul>

      <h2 className={H}>Spam protection</h2>
      <p className="mb-3">
        Forms use Cloudflare Turnstile to tell people from bots. Cloudflare receives the usual browser
        details for that check under its own privacy policy.
      </p>

      <h2 className={H}>Your choices</h2>
      <p className="mb-3">
        You can ask to see, correct or delete the details we hold about you, or unsubscribe at any
        time. Use the{' '}
        <Link href="/contact" className="text-accent transition-colors hover:underline">
          contact form
        </Link>{' '}
        and we will reply by email.
      </p>
    </div>
  )
}