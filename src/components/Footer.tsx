/**
 * Footer.tsx
 * Wired-style footer. A newsletter band, then a brand-green (#002D04) footer with the wordmark,
 * the tagline, a short description and link columns: Sports, Tech, People, Opportunities and
 * More. Below that: the copyright line, a "Cookie settings" button and social icons. To show
 * your own social accounts, fill in SOCIALS below.
 */
import Link from 'next/link'
import { SITE_NAME, TAGLINE } from '@/lib/site'
import { NewsletterForm } from './NewsletterForm'
import { CookieSettingsButton } from './ThirdPartyAnalytics'
import { Wordmark } from './Wordmark'

// Fill in your accounts. Entries with an empty address are hidden.
const SOCIALS = [
  { label: 'X', short: 'X', href: 'https://x.com/KaskaziniIntel' },
  { label: 'Facebook', short: 'f', href: 'https://www.facebook.com/kaskaziniIntel' },
  { label: 'Instagram', short: 'ig', href: '' },
  { label: 'YouTube', short: 'yt', href: '' },
  { label: 'TikTok', short: 'tt', href: '' },
  { label: 'LinkedIn', short: 'in', href: 'https://www.linkedin.com/company/kaskazini-intel/' },
]

const COLUMNS = [
  {
    title: 'Sports',
    links: [
      { href: '/livescores', label: 'Livescore' },
      { href: '/gate-tracker', label: 'Club gate collection tracker' },
      { href: '/quiz', label: 'Quiz' },
      { label: 'Pata Grao', href: '/sports/pata-grao' },
      { label: 'Stadiums', href: '/sports/stadiums' },
      { label: 'Teams', href: '/sports/teams' },
      { label: 'Jerseys', href: '/sports/jerseys' },
      { label: 'Players', href: '/sports/players' },
      { label: 'Referees', href: '/sports/referees' },
      { label: 'Coaches', href: '/sports/coaches' },
      { label: 'Coach licences', href: '/sports/coach-licences' },
      { label: 'Venue spend', href: '/sports/venue-spend' },
      { label: 'Ticket offers', href: '/sports/ticket-offers' },
      { label: 'Ticket platforms', href: '/sports/ticket-platforms' },
    ],
  },
  {
    title: 'Tech',
    links: [
      { href: '/startups', label: 'Startup raises' },
      { href: '/data-trove', label: 'Data Trove' },
      { href: '/data', label: 'Data stories' },
    ],
  },
  {
    title: 'People',
    links: [
      { href: '/our-stories', label: 'Our Stories' },
      { href: '/features', label: 'Features' },
      { href: '/polls', label: 'Polls' },
    ],
  },
  {
    title: 'Opportunities',
    links: [
      { href: '/jobs', label: 'Jobs in tech and sports' },
      { href: '/jobs/analysis', label: 'Jobs analysis' },
      { href: '/jobs/post', label: 'Post a job' },
      { href: '/events', label: 'Events' },
      { href: '/events/submit', label: 'Add your event' },
    ],
  },
  {
    title: `More from ${SITE_NAME}`,
    links: [
      { href: '/newsletter', label: 'Newsletter and archive' },
      { href: '/section/press-releases', label: 'Press releases' },
      { href: '/section/sponsored', label: 'Sponsored' },
      { href: '/subscribe', label: 'Subscribe' },
      { href: '/account/notifications', label: 'Notifications' },
      { href: '/login', label: 'Log in' },
      { href: '/feed.xml', label: 'RSS feed' },
      { href: '/contact', label: 'Contact us' },
      { href: '/privacy', label: 'Privacy' },
    ],
  },
]

export function Footer() {
  const socials = SOCIALS.filter((s) => s.href.startsWith('https://'))

  return (
    <>
      <section id="newsletter" className="mt-10 border-t-4 border-ink bg-neutral-50">
        <div className="mx-auto max-w-[1400px] px-4 py-8 md:px-8">
          <h3 className="headline text-3xl">Get the {SITE_NAME} digest</h3>
          <p className="mb-4 text-neutral-700">
            Sports, tech and people stories, straight to your inbox.
          </p>
          <NewsletterForm />
        </div>
      </section>

      <footer className="bg-brand text-white">
        <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8">
          <p className="text-center">
            <Link
              href="/"
              aria-label={`${SITE_NAME} home`}
              className="inline-block hover:opacity-80"
            >
              <Wordmark className="text-3xl" tone="light" tagline={false} />
            </Link>
          </p>
          <p className="kicker mb-4 mt-1 text-center text-white/80">{TAGLINE}</p>
          <p className="mx-auto max-w-2xl text-center text-sm leading-relaxed text-white/80">
            {SITE_NAME} follows sports, tech and the people behind the stories: live scores, gate
            collections, startup funding and the data that explains them, reported close to home.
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
              <span>
                © {new Date().getFullYear()} {SITE_NAME}
              </span>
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
                      className="kicker flex h-9 min-w-9 items-center justify-center rounded-sm border border-white/60 px-2 text-white! transition-colors hover:border-accent hover:bg-accent hover:text-white!"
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

