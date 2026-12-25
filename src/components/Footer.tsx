/**
 * Footer.tsx
 * Pacer Dark Theme footer.
 */
import Link from 'next/link'
import { SITE_NAME, TAGLINE } from '@/lib/site'
import { NewsletterForm } from './NewsletterForm'
import { CookieSettingsButton } from './ThirdPartyAnalytics'
import { Wordmark } from './Wordmark'
import {
  DEFAULT_SITE_CONTROLS,
  isPathEnabled,
  isSectionEnabled,
  type SiteControlsState,
} from '@/lib/siteControls'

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

export function Footer({ controls }: { controls?: SiteControlsState } = {}) {
  const c = controls ?? DEFAULT_SITE_CONTROLS
  const socials = SOCIALS.filter((s) => s.href.startsWith('https://'))
  const visibleColumns = COLUMNS.map((col) => ({
    ...col,
    links: col.links.filter((l) => isPathEnabled(c, l.href)),
  })).filter((col) => col.links.length > 0)

  return (
    <>
      {isSectionEnabled(c, 'footerNewsletter') && (
        <section
          id="newsletter"
          className="mt-12 border-t border-dotted border-white/15 bg-[#101a14]"
        >
          <div className="mx-auto max-w-[1400px] px-4 py-10 md:px-8">
            <h3 className="font-display text-[26px] sm:text-[32px] text-white">Get the {SITE_NAME} digest</h3>
            <p className="mb-4 font-sans text-[14px] text-white/60">
              Sports, tech and people stories, straight to your inbox.
            </p>
            <NewsletterForm />
          </div>
        </section>
      )}

      <footer className="bg-[#101a14] text-white">
        <div className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
          <p className="text-center">
            <Link
              href="/"
              aria-label={`${SITE_NAME} home`}
              className="inline-block hover:opacity-80"
            >
              <Wordmark className="text-[26px] sm:text-[32px] text-white" tone="light" tagline={false} />
            </Link>
          </p>
          <p className="font-mono text-[11px] uppercase tracking-widest mb-6 mt-4 text-center text-white/40">
            {TAGLINE}
          </p>
          <p className="mx-auto max-w-2xl text-center font-sans text-[14px] leading-relaxed text-white/60">
            {SITE_NAME} follows sports, tech and the people behind the stories: live scores, gate
            collections, startup funding and the data that explains them, reported close to home.
          </p>

          <div className="mt-10 grid gap-8 border-t border-dotted border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-5">
            {visibleColumns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h4 className="font-mono text-[11px] uppercase tracking-widest text-[#83c68e] mb-4">
                  {col.title}
                </h4>
                <ul className="space-y-3">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="font-sans text-[14px] text-white/50 hover:text-white transition-colors"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-dotted border-white/15 pt-6 sm:flex-row">
            <p className="font-mono text-[10px] uppercase tracking-widest flex flex-wrap items-center gap-4 text-white/30">
              <span>
                © {new Date().getFullYear()} {SITE_NAME}
              </span>
              <CookieSettingsButton />
            </p>
            {socials.length > 0 && (
              <ul className="flex flex-wrap justify-center gap-2">
                {socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer me"
                      aria-label={s.label}
                      className="font-mono text-[11px] uppercase flex h-9 min-w-9 items-center justify-center border border-dotted border-white/20 px-2 text-white/60 transition-colors hover:border-[#83c68e] hover:text-[#83c68e]"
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
