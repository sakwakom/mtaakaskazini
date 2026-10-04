/**
 * Footer.tsx
 * The site footer: newsletter sign-up, section links, Data stories, Livescores, Gate
 * tracker, the newsletter archive, and a "Cookie settings" button so readers can change
 * their analytics and advertising choice.
 */
import Link from 'next/link'
import { NewsletterForm } from './NewsletterForm'
import { CookieSettingsButton } from './ThirdPartyAnalytics'

export function Footer() {
  return (
    <footer className="mt-16 border-t-4 border-ink bg-neutral-50">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 md:grid-cols-2 md:px-8">
        <section id="newsletter">
          <h3 className="headline text-3xl">Get the MtaaKaskazini digest</h3>
          <p className="mb-4 text-neutral-700">
            Sports, tech and people stories, straight to your inbox.
          </p>
          <NewsletterForm />
        </section>
        <nav className="kicker flex flex-wrap content-start gap-4 md:justify-end">
          <Link href="/section/features">Features</Link>
          <Link href="/section/our-people">Our People</Link>
          <Link href="/data">Data stories</Link>
          <Link href="/section/press-releases">Press</Link>
          <Link href="/section/sponsored">Sponsored</Link>
          <Link href="/livescores">Livescores</Link>
          <Link href="/gate-tracker">Gate tracker</Link>
          <Link href="/newsletter">Newsletter archive</Link>
        </nav>
      </div>
      <p className="kicker flex flex-wrap items-center justify-center gap-4 pb-6 text-neutral-500">
        <span>© {new Date().getFullYear()} MtaaKaskazini</span>
        <CookieSettingsButton />
      </p>
    </footer>
  )
}
