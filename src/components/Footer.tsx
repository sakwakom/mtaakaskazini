/**
 * Footer.tsx
 * Wired-style footer. A newsletter band, then a brand-green (#002D04) footer with a short
 * description and link columns: Sports (Livescore, Gate collection tracker, Quiz), Tech
 * (Startup raises, Data stories), People (Our People, Features), Opportunities (Jobs, Post a
 * job, Events, Add an event) and More. Below that: the copyright line, a "Cookie settings"
 * button and social icons. To show your own social accounts, fill in SOCIALS below.
 */
import Link from 'next/link'
import { NewsletterForm } from './NewsletterForm'
import { CookieSettingsButton } from './ThirdPartyAnalytics'

// Fill in your accounts. Entries with an empty address are hidden.
const SOCIALS = [
  { label: 'X', short: 'X', href: '' },
  { label: 'Facebook', short: 'f', href: '' },
  { label: 'Instagram', short: 'ig', href: '' },
  { label: 'YouTube', short: 'yt', href: '' },
  { label: 'TikTok', short: 'tt', href: '' },
  { label: 'LinkedIn', short: 'in', href: '' },
]

const COLUMNS = [
  {
    title: 'Mtaa Data Trove',
    links: [
      { href: '/gate-tracker', label: 'Football Clubs Gate Collection Tracker' },
      { href: '/startups', label: 'Startup Raises' },
      { href: '/data', label: 'Data Stories' },
      { href: '/data-trove', label: 'Data Trove' },
    ],
  },
  {
    title: 'Livescores, Quizzes & Polls',
    links: [
      { href: '/livescores', label: 'Livescore' },
      { href: '/quiz', label: 'Quiz' },
      { href: '/polls', label: 'Polls', desktop: true },
    ],
  },
  {
    title: 'Kaskazini Long Reads',
    links: [
      { href: '/features', label: 'Features' },
      { href: '/our-stories', label: 'Our Stories' },
    ],
  },
  {
    title: 'Jobs & Events',
    links: [
      { href: '/jobs', label: 'Jobs in tech and sports' },
      { href: '/events', label: 'Events' },
    ],
  },
  {
    title: 'More from MtaaKaskazini',
    links: [
      { href: '/newsletter', label: 'Newsletter and archive' },
      { href: '/section/press-releases', label: 'Press releases' },
      { href: '/section/sponsored', label: 'Sponsored' },
      { href: '/subscribe', label: 'Subscribe' },
      { href: '/login', label: 'Log in' },
    ],
  },
]

export function Footer() {
  const socials = SOCIALS.filter((s) => s.href.startsWith('https://'))

  return (
    <>
      <section id="newsletter" className="mt-10 border-t-4 border-ink bg-neutral-50">
        <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
          <h3 className="headline text-3xl">Get the MtaaKaskazini digest</h3>
          <p className="mb-4 text-neutral-700">
            Sports, tech and people stories, straight to your inbox.
          </p>
          <NewsletterForm />
        </div>
      </section>

      <footer className="bg-brand text-white">
        <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8">
          <p className="headline mb-4 text-center text-3xl">
            MTAA<span className="text-accent">KASKAZINI</span>
          </p>
          <p className="mx-auto max-w-2xl text-center text-sm leading-relaxed text-white/80">
            Mtaa Kaskazini covers sports, technology and the people shaping the stories. Data troves
            from Sports, Startups, History, and data-driven insights that are for tailored for
            everyone. <strong> We are the truth North.</strong>
          </p>

          <div className="mt-8 grid gap-8 border-t border-white/20 pt-8 sm:grid-cols-2 lg:grid-cols-5">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h4 className="kicker mb-3 text-white">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="text-sm text-white/70 hover:text-white hover:underline"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/20 pt-6 sm:flex-row">
            <p className="kicker flex flex-wrap items-center gap-4 text-white/60">
              <span>© {new Date().getFullYear()} MtaaKaskazini</span>
              <CookieSettingsButton />
            </p>
            {socials.length > 0 && (
              <ul className="flex gap-2">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      aria-label={s.label}
                      className="kicker flex h-9 min-w-9 items-center justify-center border border-white/40 px-2 hover:bg-white hover:text-brand"
                    >
                      {s.short}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </footer>
    </>
  )
}
